/**
 * A small robots.txt reader: groups by user-agent, Allow/Disallow with `*` and `$`, longest match
 * wins and Allow wins a tie (RFC 9309).
 *
 * We read the rules for Firecrawl's crawler and for `*`. A group naming one of our agents
 * replaces the `*` group, as the RFC says.
 */

export interface Rule {
  allow: boolean
  pattern: string
}

export type RobotsGroups = Map<string, Rule[]>

export const AGENTS = ['firecrawlagent', 'firecrawl', 'keto-mag']

export function parseRobots(text: string): RobotsGroups {
  const groups: RobotsGroups = new Map()
  let agents: string[] = []
  let lastWasAgent = false

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*/, '').trim()
    const colon = line.indexOf(':')
    if (colon < 0) continue
    const key = line.slice(0, colon).trim().toLowerCase()
    const value = line.slice(colon + 1).trim()

    if (key === 'user-agent') {
      if (!lastWasAgent) agents = []
      agents.push(value.toLowerCase())
      for (const a of agents) if (!groups.has(a)) groups.set(a, [])
      lastWasAgent = true
      continue
    }
    lastWasAgent = false
    if ((key === 'allow' || key === 'disallow') && agents.length) {
      if (key === 'disallow' && value === '') continue // "Disallow:" allows everything
      for (const a of agents) groups.get(a)!.push({ allow: key === 'allow', pattern: value })
    }
  }
  return groups
}

function matches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith('$')
  const body = anchored ? pattern.slice(0, -1) : pattern
  const re = body.split('*').map(p => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')
  return new RegExp(`^${re}${anchored ? '$' : ''}`).test(path)
}

export function isAllowed(groups: RobotsGroups, url: string, agents: string[] = AGENTS): boolean {
  const u = new URL(url)
  let path: string
  try {
    path = decodeURIComponent(u.pathname) + u.search
  } catch {
    path = u.pathname + u.search
  }

  const named = agents.flatMap(a => groups.get(a) ?? [])
  const usesNamed = agents.some(a => groups.has(a))
  const rules = usesNamed ? named : (groups.get('*') ?? [])

  let best: Rule | null = null
  for (const rule of rules) {
    if (!matches(rule.pattern, path)) continue
    if (!best || rule.pattern.length > best.pattern.length
      || (rule.pattern.length === best.pattern.length && rule.allow)) best = rule
  }
  return best ? best.allow : true
}
