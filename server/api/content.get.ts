export default defineEventHandler(async () => {
  const { content } = await fetchSiteContent()
  return content
})
