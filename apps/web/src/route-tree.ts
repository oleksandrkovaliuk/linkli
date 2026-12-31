import { index, layout, rootRoute, route } from '@tanstack/virtual-file-routes'

export default rootRoute('shell/routes/root.tsx', [
  route('/sign-in/$', 'auth/routes/sign-in.tsx'),
  route('/sso-callback', 'auth/routes/sso-callback.tsx'),
  route('/s/$token', 'shared/route.tsx'),
  layout('_app', 'shell/routes/app.tsx', [
    index('updates/route.tsx'),
    route('/later', 'saves/route.tsx'),
    route('/folders', 'collections/route.tsx'),
    route('/folders/$collectionId', 'collections/detail-route.tsx'),
    route('/following', 'sources/route.tsx'),
    route('/following/$token', 'shared/followed-route.tsx'),
  ]),
])
