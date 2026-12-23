interface ApiErrorShape {
  statusCode?: number
  statusMessage?: string
  message?: string
  data?: {
    message?: string
    statusMessage?: string
    issues?: { message?: string }[]
    data?: {
      issues?: { message?: string }[]
    }
  }
}

export function isUnauthorizedError(error: unknown): boolean {
  const err = error as { statusCode?: number; status?: number; data?: { statusCode?: number } } | null
  return err?.statusCode === 401 || err?.status === 401 || err?.data?.statusCode === 401
}

/** Ambil pesan error yang ramah pengguna dari error $fetch / API. */
export function getApiErrorMessage(
  error: unknown,
  fallback = 'Terjadi kesalahan. Silakan coba lagi.',
): string {
  const err = error as ApiErrorShape | null
  const issue = err?.data?.data?.issues?.[0]?.message || err?.data?.issues?.[0]?.message
  if (issue) return issue

  const message = err?.data?.message || err?.message || err?.data?.statusMessage
  if (
    message &&
    !/^(Unauthorized|Bad Request|Internal Server Error|Not Found|Method Not Allowed)$/i.test(message)
  ) {
    return message
  }
  return fallback
}
