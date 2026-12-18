/** The main sections, shared by the desktop nav and the mobile menu. */
export const MAIN_LINKS = [
  { to: '/recipes', label: 'Recipes', section: ['/recipes'] },
  { to: '/takeout', label: 'Takeout', section: ['/takeout', '/cuisine'] },
  { to: '/videos', label: 'Videos', section: ['/videos'] },
  { to: '/articles', label: 'Articles', section: ['/articles'] },
  { to: '/calculator', label: 'Calculator', section: ['/calculator'] },
  { to: '/about', label: 'About', section: ['/about'] },
] as const

/** True when `path` is one of the section's pages, not only its landing page. */
export function inSection(path: string, prefixes: readonly string[]) {
  return prefixes.some(p => path === p || path.startsWith(`${p}/`))
}
