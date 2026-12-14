// Crawlers may read the magazine. Plumbing and the admin area stay out.
// /theme isn't listed: crawlers must fetch it to see its noindex.
export default defineEventHandler((event) => {
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=3600, s-maxage=86400')
  return [
    'User-agent: *',
    'Disallow: /api/',
    'Disallow: /admin',
    'Disallow: /login',
    'Disallow: /confirm',
    '',
    `Sitemap: ${siteUrl(event)}/sitemap.xml`,
    '',
  ].join('\n')
})
