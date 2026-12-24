import { getRequestHost, getRequestProtocol } from 'h3'

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const requestOrigin = `${getRequestProtocol(event)}://${getRequestHost(event, { xForwardedHost: true })}`
  const origin = (config.public.siteUrl || requestOrigin).replace(/\/$/, '')
  setResponseHeader(event, 'content-type', 'application/xml; charset=utf-8')
  const lastmod = new Date().toISOString()
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${origin}/tim</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>
`
})
