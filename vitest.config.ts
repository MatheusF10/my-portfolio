import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Default pools crash on Node 26 ("reading 'config'"); vmThreads works everywhere.
    pool: 'vmThreads',
  },
})
