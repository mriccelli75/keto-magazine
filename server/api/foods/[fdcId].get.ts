/**
 * GET /api/foods/2261420 -> Food (nutrients per 100 g and household measures).
 * Food data rarely changes, so it's cached for 30 days.
 */
export default defineCachedEventHandler(async (event) => {
  const id = parseId(getRouterParam(event, 'fdcId'))
  setHeader(event, 'Cache-Control', 'public, max-age=86400, s-maxage=2592000')
  return getFood(id)
}, {
  maxAge: 2_592_000,
  name: 'fdc-food',
  getKey: event => String(parseId(getRouterParam(event, 'fdcId'))),
})

function parseId(raw: string | undefined): number {
  if (!raw || !/^\d{1,9}$/.test(raw) || Number(raw) === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Not a food id' })
  }
  return Number(raw)
}
