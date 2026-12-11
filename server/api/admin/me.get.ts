// Who is signed in, for the admin layout. 401/403 tell the client to send you elsewhere.
export default defineEventHandler(async (event) => {
  const { email } = await requireAdmin(event)
  return { email }
})
