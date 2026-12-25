import { createHash, createHmac } from 'node:crypto'
import type { H3Event } from 'h3'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { dirname, join, normalize } from 'node:path'

interface R2ObjectLike {
  body: ReadableStream | null
  arrayBuffer(): Promise<ArrayBuffer>
  httpMetadata?: { contentType?: string }
  size?: number
}

interface R2BucketLike {
  put(
    key: string,
    value: Uint8Array | ArrayBuffer,
    options?: { httpMetadata?: { contentType?: string } },
  ): Promise<unknown>
  get(key: string): Promise<R2ObjectLike | null>
  delete(key: string): Promise<void>
}

interface R2S3Config {
  accountId: string
  accessKeyId: string
  secretAccessKey: string
  bucketName: string
  endpoint: string
}

function getR2Binding(event: H3Event): R2BucketLike | null {
  const ctx = event.context as { cloudflare?: { env?: { R2?: R2BucketLike } } }
  return ctx.cloudflare?.env?.R2 || null
}

function getR2S3Config(): R2S3Config | null {
  const accountId = (process.env.R2_ACCOUNT_ID || process.env.NUXT_R2_ACCOUNT_ID || '').trim()
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || process.env.NUXT_R2_ACCESS_KEY_ID || '').trim()
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || process.env.NUXT_R2_SECRET_ACCESS_KEY || '').trim()
  const bucketName = (process.env.R2_BUCKET_NAME || process.env.NUXT_R2_BUCKET_NAME || 'tjmk').trim()
  const customEndpoint = (process.env.R2_ENDPOINT || process.env.NUXT_R2_ENDPOINT || '').trim()

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    return null
  }

  const endpoint = customEndpoint
    ? customEndpoint.replace(/\/+$/, '')
    : `https://${accountId}.r2.cloudflarestorage.com`

  return { accountId, accessKeyId, secretAccessKey, bucketName, endpoint }
}

function sanitizeStorageKey(raw: string): string {
  const normalized = raw.replace(/\\/g, '/').replace(/^\/+/, '')
  if (!normalized || normalized.includes('..') || !normalized.startsWith('proofs/')) {
    throw createError({ statusCode: 400, message: 'Path file tidak valid.' })
  }
  return normalized
}

function localFilePath(key: string): string {
  const safe = sanitizeStorageKey(key)
  return normalize(join(process.cwd(), '.data', 'proof-uploads', safe))
}

/* ---------------- AWS SigV4 minimal untuk Cloudflare R2 (tanpa dependency) ---------------- */
function sha256Hex(data: string | Uint8Array): string {
  return createHash('sha256').update(data).digest('hex')
}

function hmac(key: string | Buffer, data: string): Buffer {
  return createHmac('sha256', key).update(data).digest()
}

function encodeRfc3986(segment: string): string {
  return encodeURIComponent(segment).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
}

async function r2S3Fetch(
  cfg: R2S3Config,
  method: 'PUT' | 'GET' | 'DELETE',
  key: string,
  options: { body?: Uint8Array; contentType?: string } = {},
): Promise<Response> {
  const region = 'auto'
  const service = 's3'
  const now = new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const dateStamp = amzDate.slice(0, 8)

  const encodedPath = `/${encodeRfc3986(cfg.bucketName)}/${key.split('/').map(encodeRfc3986).join('/')}`
  const url = `${cfg.endpoint}${encodedPath}`
  const host = new URL(url).host

  const payloadHash = sha256Hex(options.body ?? '')
  const headersToSign: Record<string, string> = {
    host,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  }
  if (options.contentType) {
    headersToSign['content-type'] = options.contentType
  }

  const sortedKeys = Object.keys(headersToSign).sort()
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${headersToSign[k]}\n`).join('')
  const signedHeaders = sortedKeys.join(';')

  const canonicalRequest = [
    method,
    encodedPath,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n')

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n')

  const kDate = hmac(`AWS4${cfg.secretAccessKey}`, dateStamp)
  const kRegion = hmac(kDate, region)
  const kService = hmac(kRegion, service)
  const kSigning = hmac(kService, 'aws4_request')
  const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex')

  const authorization = `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`

  const requestHeaders: Record<string, string> = {
    Authorization: authorization,
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
  }
  if (options.contentType) {
    requestHeaders['Content-Type'] = options.contentType
  }

  return fetch(url, {
    method,
    headers: requestHeaders,
    body: options.body ? (options.body as unknown as BodyInit) : undefined,
  })
}

/**
 * Simpan file foto ke:
 * 1) Cloudflare R2 Binding (bila deploy di Cloudflare Workers)
 * 2) Cloudflare R2 S3 API (bila deploy di Vercel dengan env R2_*)
 * 3) Disk lokal `.data/proof-uploads` (saat dev lokal tanpa R2)
 */
export async function storeProofObject(
  event: H3Event,
  key: string,
  data: Uint8Array,
  contentType: string,
): Promise<void> {
  const safeKey = sanitizeStorageKey(key)

  const bucket = getR2Binding(event)
  if (bucket) {
    await bucket.put(safeKey, data, { httpMetadata: { contentType } })
    return
  }

  const s3 = getR2S3Config()
  if (s3) {
    const res = await r2S3Fetch(s3, 'PUT', safeKey, { body: data, contentType })
    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      console.error('R2 S3 PUT gagal:', res.status, detail)
      throw createError({
        statusCode: 502,
        message: 'Gagal mengunggah foto ke Cloudflare R2. Periksa kredensial R2 di Vercel.',
      })
    }
    return
  }

  if (import.meta.dev) {
    const filePath = localFilePath(safeKey)
    await mkdir(dirname(filePath), { recursive: true })
    await writeFile(filePath, data)
    return
  }

  throw createError({
    statusCode: 503,
    message: 'Cloudflare R2 belum dikonfigurasi. Isi R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, dan R2_BUCKET_NAME di Environment Variables Vercel.',
  })
}

/** Ambil file foto dari R2 Binding, R2 S3 API, atau disk lokal dev. */
export async function getProofObject(
  event: H3Event,
  key: string,
): Promise<{ data: Uint8Array; contentType: string } | null> {
  const safeKey = sanitizeStorageKey(key)

  const bucket = getR2Binding(event)
  if (bucket) {
    const obj = await bucket.get(safeKey)
    if (!obj) return null
    const buf = await obj.arrayBuffer()
    return {
      data: new Uint8Array(buf),
      contentType: obj.httpMetadata?.contentType || 'image/jpeg',
    }
  }

  const s3 = getR2S3Config()
  if (s3) {
    const res = await r2S3Fetch(s3, 'GET', safeKey)
    if (res.status === 404) return null
    if (!res.ok) return null
    const buf = await res.arrayBuffer()
    return {
      data: new Uint8Array(buf),
      contentType: res.headers.get('content-type') || 'image/jpeg',
    }
  }

  if (import.meta.dev) {
    try {
      const filePath = localFilePath(safeKey)
      const buf = await readFile(filePath)
      const ext = safeKey.split('.').pop()?.toLowerCase()
      const contentType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg'
      return { data: new Uint8Array(buf), contentType }
    } catch {
      return null
    }
  }

  return null
}

/** Hapus file foto dari R2 Binding, R2 S3 API, atau disk lokal dev. */
export async function deleteProofObject(event: H3Event, key: string): Promise<void> {
  const safeKey = sanitizeStorageKey(key)

  const bucket = getR2Binding(event)
  if (bucket) {
    await bucket.delete(safeKey).catch(() => {})
    return
  }

  const s3 = getR2S3Config()
  if (s3) {
    await r2S3Fetch(s3, 'DELETE', safeKey).catch(() => {})
    return
  }

  if (import.meta.dev) {
    await unlink(localFilePath(safeKey)).catch(() => {})
  }
}

/** Bangun URL publik foto yang melewati endpoint proxy server (aman untuk bucket R2 privat). */
export function buildProofPhotoUrl(storageKey: string): string {
  const safe = storageKey.replace(/^\/+/, '')
  return `/api/proofs/photo/${safe}`
}
