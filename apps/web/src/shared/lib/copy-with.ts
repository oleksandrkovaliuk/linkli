import { toast } from '@linkly/ui/web/toast'

/** Says whether it was copied: a browser can refuse, or the text may fail to load. */
export async function copyWith(copy: () => Promise<void>, done: string) {
  try {
    await copy()
    toast.success(done)
  } catch {
    toast.error("Couldn't copy it")
  }
}
