import { toast } from '@linkly/ui/web/toast'
import { copyForAgents, copyLink, copyMarkdown } from './links'

/** Says whether it was copied: a browser can refuse, or the text may fail to load. */
async function copyAndToast(copy: () => Promise<void>, done: string) {
  try {
    await copy()
    toast.success(done)
  } catch {
    toast.error("Couldn't copy it")
  }
}

export const copyLinkAndToast = (token: string) =>
  copyAndToast(() => copyLink(token), 'Link copied')

export const copyPromptAndToast = (token: string) =>
  copyAndToast(() => copyForAgents(token), 'Copied. Paste it to your agent and ask away')

export const copyMarkdownAndToast = (token: string, pages: number) =>
  copyAndToast(() => copyMarkdown(token, pages), 'All links copied')
