// Admin pages only. Signed-out visitors are sent to /login by @nuxtjs/supabase (redirectOptions);
// this checks the account is on the admins list. The server checks again on every request.
export default defineNuxtRouteMiddleware(async () => {
  try {
    await $fetch('/api/admin/me')
  }
  catch (err) {
    const status = (err as { statusCode?: number }).statusCode
    if (status === 401) return navigateTo('/login')
    return navigateTo('/login?denied=1')
  }
})
