export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn } = useUserSession()
  if (!loggedIn.value) {
    return navigateTo({
      path: '/admin/login',
      query: to.fullPath && to.fullPath !== '/admin' ? { redirect: to.fullPath } : undefined,
    })
  }
})
