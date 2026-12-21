type Navigate = (params: {
  session: { currentTask?: unknown } | null
  decorateUrl: (url: string) => string
}) => void | Promise<unknown>

export const goHome: Navigate = ({ decorateUrl }) => {
  window.location.href = decorateUrl('/')
}
