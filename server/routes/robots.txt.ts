// Crawlers may read the magazine. Plumbing, the admin area and the dev page stay out.
export default defineEventHandler((event) => {
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=3600, s-maxage=86400')
  return [
    'User-agent: *',
    'Disallow: /api/',
    'Disallow: /admin',
    'Disallow: /login',
    'Disallow: /confirm',
    'Disallow: /dev/',
    '',
    `Sitemap: ${siteUrl(event)}/sitemap.xml`,
    '',
  ].join('\n')
})
