/** Takes away the frame painted before JavaScript, once the app has drawn underneath it. */
export function removeBootShell() {
  const boot = document.getElementById('boot')
  if (!boot) return
  // Skullet hides what its bars cover by where it is on the page, which would then hit the app.
  for (const skeleton of boot.querySelectorAll('[skullet-loading]'))
    (skeleton as unknown as Record<symbol, (() => void) | undefined>)[
      Symbol.for('skullet.uncover')
    ]?.()
  // React found Skullet's styles in here and didn't add its own.
  document.head.append(...boot.querySelectorAll('style'))
  boot.remove()
}
