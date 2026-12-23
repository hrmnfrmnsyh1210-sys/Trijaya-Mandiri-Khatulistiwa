/**
 * Semua endpoint /api/admin/* wajib memiliki sesi admin yang valid.
 */
export default defineEventHandler(async (event) => {
  const path = (event.path || '').split('?')[0]
  if (!path || !path.startsWith('/api/admin')) return

  const session = await requireUserSession(event)
  event.context.adminUser = session.user
})
