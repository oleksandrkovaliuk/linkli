import { defineConfig } from 'vite-plus'

export default defineConfig({
  staged: { '*': 'vp check --fix' },
  fmt: {
    singleQuote: true,
    semi: false,
    printWidth: 100,
    ignorePatterns: ['**/_generated/**', '**/routeTree.gen.ts'],
  },
  lint: {
    options: { typeAware: true, typeCheck: true },
    ignorePatterns: [
      '**/_generated/**',
      '**/routeTree.gen.ts',
      '**/.output/**',
      '**/.wxt/**',
      'packages/backend/convex-old/**',
    ],
  },
})
