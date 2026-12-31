/** How Skullet draws every skeleton: in the app, and on the pages painted before it has loaded. */
const colors = {
  base: 'var(--secondary)',
  // Skullet tells dark by the system, but someone may have picked the other theme in the settings.
  highlight: 'light-dark(rgb(255 255 255 / 0.6), rgb(255 255 255 / 0.04))',
}

export const skeletonTheme = {
  light: colors,
  dark: colors,
  radius: '999px',
  text: { top: 'x-height', bottom: 'baseline' },
} as const
