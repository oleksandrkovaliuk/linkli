import path from 'node:path'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { createServer, defineConfig, type Plugin } from 'vite-plus'

const alias = { '@': path.resolve(import.meta.dirname, './src') }

async function renderShells(): Promise<{ app: string; signIn: string }> {
  const server = await createServer({
    configFile: false,
    root: import.meta.dirname,
    cacheDir: 'node_modules/.vite-static-shell',
    resolve: { alias },
    plugins: [react()],
    appType: 'custom',
    logLevel: 'silent',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  try {
    const { renderAppShell, renderSignInShell } =
      await server.ssrLoadModule('/src/static-shell.tsx')
    return { app: renderAppShell(), signIn: renderSignInShell() }
  } finally {
    await server.close()
  }
}

/** Writes the app frame and the sign-in page into index.html, so they show before JavaScript. */
function staticShell(): Plugin {
  let shells: ReturnType<typeof renderShells> | undefined
  return {
    name: 'linkly-static-shell',
    handleHotUpdate({ file }) {
      if (/\/(apps\/web\/src\/(shell|auth|stick)|packages\/ui\/src)\//.test(file))
        shells = undefined
    },
    async transformIndexHtml(html, ctx) {
      if (!html.includes('<!--app-shell-->')) return html
      shells ??= renderShells()
      const { app, signIn } = await shells
      const page = html
        .replace('<!--app-shell-->', () => app)
        .replace('<!--sign-in-shell-->', () => signIn)
      // In development the styles come with JavaScript, which is too late for the frame.
      return ctx.server
        ? page.replace('</head>', '<link rel="stylesheet" href="/src/index.css" /></head>')
        : page
    },
  }
}

/** /privacy and /terms are plain pages outside the app. Vercel does the same with a rewrite. */
function legalPages(): Plugin {
  return {
    name: 'linkly-legal-pages',
    configureServer({ middlewares }) {
      middlewares.use((req, _res, next) => {
        req.url = req.url?.replace(/^\/(privacy|terms)(?=$|\?)/, '/$1.html')
        next()
      })
    },
    // Their styles are small, so they go into the page instead of holding it up.
    transformIndexHtml: {
      order: 'post',
      handler: (html, { path: page, bundle }) => {
        if (!/^\/(privacy|terms)\.html$/.test(page)) return html
        return html.replace(
          /<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/g,
          (link, file: string) => {
            const css = bundle?.[file]
            return css?.type === 'asset' ? `<style>${String(css.source)}</style>` : link
          },
        )
      },
    },
  }
}

/**
 * Shared folders are pages the backend writes, and it can't know the names this build gives its files.
 * So /app.js and /app.css always lead to them.
 */
function fixedNames(): Plugin {
  return {
    name: 'linkly-fixed-names',
    generateBundle(_options, bundle) {
      const entry = Object.values(bundle).find(
        (file) =>
          file.type === 'chunk' && file.isEntry && file.facadeModuleId?.endsWith('/web/index.html'),
      )
      if (entry?.type !== 'chunk') throw new Error('No entry for /app.js')
      const styles = [...(entry.viteMetadata?.importedCss ?? [])]
      this.emitFile({
        type: 'asset',
        fileName: 'app.js',
        source: `import '/${entry.fileName}'\n`,
      })
      this.emitFile({
        type: 'asset',
        fileName: 'app.css',
        source: styles.map((file) => `@import '/${file}';\n`).join(''),
      })
    },
  }
}

export default defineConfig({
  plugins: [
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      routesDirectory: './src',
      virtualRouteConfig: './src/route-tree.ts',
      generatedRouteTree: './src/routeTree.gen.ts',
      quoteStyle: 'single',
      semicolons: false,
    }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    staticShell(),
    legalPages(),
    fixedNames(),
  ],
  build: { rolldownOptions: { input: ['index.html', 'privacy.html', 'terms.html'] } },
  resolve: { alias },
  server: { port: 5173 },
})
