import type { H3Event } from 'h3'
import type { ZodTypeAny, z } from 'zod'

/** Baca body request lalu validasi dengan skema zod; lempar 400 bila tidak valid. */
export async function parseRequestBody<T extends ZodTypeAny>(
  event: H3Event,
  schema: T,
): Promise<z.infer<T>> {
  const body = await readBody(event).catch(() => null)
  const result = schema.safeParse(body ?? {})
  if (!result.success) {
    const first = result.error.issues[0]
    throw createError({
      statusCode: 400,
      message: first?.message || 'Data yang dikirim tidak valid',
      data: {
        issues: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    })
  }
  return result.data
}

/** Ambil parameter `[id]` dari route dan pastikan berupa bilangan bulat positif. */
export function parseIdParam(event: H3Event): number {
  const raw = getRouterParam(event, 'id')
  const id = Number(raw)
  if (!raw || !Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, message: 'ID tidak valid' })
  }
  return id
}
