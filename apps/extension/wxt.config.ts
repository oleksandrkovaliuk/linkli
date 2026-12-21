import tailwindcss from '@tailwindcss/vite'
import { loadEnv } from 'vite'
import { defineConfig } from 'wxt'

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  vite: () => ({ plugins: [tailwindcss()] }),
  manifest: ({ mode }) => {
    const env = loadEnv(mode, import.meta.dirname, 'VITE_')
    const webUrl = (env.VITE_LINKLY_WEB_URL || 'http://localhost:5173').replace(/\/$/, '')
    const syncHost = (env.VITE_CLERK_SYNC_HOST || 'http://localhost').replace(/\/$/, '')
    return {
      name: 'Linkly',
      description: 'Save tabs to Linkly.',
      permissions: ['tabs', 'storage', 'cookies', 'scripting', 'activeTab'],
      host_permissions: [...new Set([`${webUrl}/*`, `${syncHost}/*`])],
      // No popup: the toolbar button and the shortcut open the in-page overlay.
      action: { default_title: 'Save to Linkly' },
      commands: {
        // ⌘L is the address bar and ⌘S is Save page; ⌘⇧S is free in Chrome.
        'open-linkly': {
          suggested_key: { default: 'Ctrl+Shift+S', mac: 'Command+Shift+S' },
          description: 'Open Linkly on this page. Press again to save',
        },
      },
      web_accessible_resources: [
        { resources: ['content-scripts/overlay.css', 'assets/*'], matches: ['<all_urls>'] },
      ],
    }
  },
})
