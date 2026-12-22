#!/bin/sh
# With a Convex deploy key, Vercel deploys the backend and builds the site against it.
# Without one it builds only the site, against the backend named in .env.production or .env.preview.
set -e
build="pnpm --filter @linkly/web build --mode $VERCEL_ENV"
if [ -n "$CONVEX_DEPLOY_KEY" ]; then
  cd ../../packages/backend
  exec pnpm convex deploy --cmd-url-env-var-name VITE_CONVEX_URL --cmd "$build"
fi
exec $build
