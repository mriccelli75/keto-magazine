/** 40 -> "40 min", 110 -> "1 hr 50 min", 120 -> "2 hr". Null or 0 -> null. */
export function formatMinutes(total: number | null): string | null {
  if (!total) return null
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  if (hours === 0) return `${minutes} min`
  return minutes === 0 ? `${hours} hr` : `${hours} hr ${minutes} min`
}

/** 2184680 -> "2.2M views" */
export function formatViews(views: number | null): string | null {
  if (views === null) return null
  return `${new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(views)} views`
}

/** ISO date -> "9 December 2026" */
export function formatDate(iso: string | null): string | null {
  if (!iso) return null
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso))
}

/** Only http(s) links leave the site. Anything else from scraped data is dropped. */
export function safeExternalUrl(url: string | null): string | null {
  if (!url) return null
  try {
    const u = new URL(url)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null
  }
  catch {
    return null
  }
}
