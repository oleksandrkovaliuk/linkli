import { index, layout, rootRoute, route } from '@tanstack/virtual-file-routes'

export default rootRoute('shell/routes/root.tsx', [
  route('/sign-in/$', 'auth/routes/sign-in.tsx'),
  route('/sso-callback', 'auth/routes/sso-callback.tsx'),
  layout('_app', 'shell/routes/app.tsx', [
    index('updates/route.tsx'),
    route('/later', 'saves/route.tsx'),
    route('/collections', 'collections/route.tsx'),
    route('/collections/$collectionId', 'collections/detail-route.tsx'),
    route('/sources', 'sources/route.tsx'),
  ]),
])
