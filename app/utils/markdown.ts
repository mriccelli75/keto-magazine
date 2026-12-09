import MarkdownIt from 'markdown-it'

/**
 * Renders our own articles. Raw HTML is off, so any HTML in the text is escaped,
 * and markdown-it's link validation drops javascript:, vbscript: and data: URLs.
 */
const md = new MarkdownIt({ html: false, linkify: true, typographer: true })

export function renderMarkdown(source: string): string {
  return md.render(source)
}
