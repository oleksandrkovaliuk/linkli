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
      name: 'Linkli',
      description:
        'Close the endless tabs. Save them to Linkli, and Stick tells you when the sites you follow have something new.',
      permissions: ['tabs', 'storage', 'cookies', 'scripting', 'activeTab'],
      host_permissions: [...new Set([`${webUrl}/*`, `${syncHost}/*`])],
      // No popup: the toolbar button and the shortcut open the in-page overlay.
      action: { default_title: 'Save to Linkli' },
      commands: {
        // ⌘L is the address bar and ⌘S is Save page; ⌘⇧S is free in Chrome.
        'open-linkly': {
          suggested_key: { default: 'Alt+Shift+S', mac: 'Alt+Shift+S' },
          description: 'Open Linkli on this page. Press again to save',
        },
      },
      web_accessible_resources: [
        { resources: ['content-scripts/overlay.css'], matches: ['<all_urls>'] },
      ],
    }
  },
})
