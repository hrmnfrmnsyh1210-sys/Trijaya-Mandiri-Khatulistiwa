import { getRequestHost, getRequestProtocol } from 'h3'

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const requestOrigin = `${getRequestProtocol(event)}://${getRequestHost(event, { xForwardedHost: true })}`
  const origin = (config.public.siteUrl || requestOrigin).replace(/\/$/, '')
  setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8')
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n')
})
