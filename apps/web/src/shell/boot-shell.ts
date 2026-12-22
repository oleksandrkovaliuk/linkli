/** Takes away the frame index.html paints before JavaScript, once the app has drawn underneath it. */
export function removeBootShell() {
  document.getElementById('boot')?.remove()
}
