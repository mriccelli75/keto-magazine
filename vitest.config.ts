import { defineConfig } from 'vitest/config'

// Unit tests for pure TypeScript in shared/ (tests/). Components are checked in the browser.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
})
