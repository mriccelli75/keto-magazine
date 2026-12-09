/** 40 -> "40 min", 110 -> "1 hr 50 min", 120 -> "2 hr". Null or 0 -> null. */
export function formatMinutes(total: number | null): string | null {
  if (!total) return null
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  if (hours === 0) return `${minutes} min`
  return minutes === 0 ? `${hours} hr` : `${hours} hr ${minutes} min`
}
