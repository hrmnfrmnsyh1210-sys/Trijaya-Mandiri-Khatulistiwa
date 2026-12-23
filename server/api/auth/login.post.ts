import { eq } from 'drizzle-orm'
import { adminUsers } from '../../db/schema'

export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'local'
  assertRateLimit(`login:${ip}`, 20, 10 * 60 * 1000)

  const data = await parseRequestBody(event, loginSchema)
  const email = data.email.toLowerCase()
  const db = useDb()

  const [user] = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, email))
    .limit(1)

  let valid = false
  if (user) {
    try {
      valid = await verifyPassword(user.passwordHash, data.password)
    } catch {
      valid = false
    }
  }

  if (!user || !valid) {
    throw createError({ statusCode: 401, message: 'Email atau kata sandi salah.' })
  }

  await db
    .update(adminUsers)
    .set({ lastLoginAt: new Date() })
    .where(eq(adminUsers.id, user.id))

  const sessionUser = { id: user.id, email: user.email, name: user.name }
  await setUserSession(event, {
    user: sessionUser,
    loggedInAt: new Date().toISOString(),
  })

  return { user: sessionUser }
})
