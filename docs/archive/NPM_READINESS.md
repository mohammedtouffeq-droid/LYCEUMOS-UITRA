# NPM readiness

The web app pins Node 22.16.x, npm 10.9.x, Next 15.4.6, React 19.1.1, and TypeScript 5.7.3.
The web `.npmrc` now explicitly pins the official npm registry and configures retries/timeouts.

This does not vendor `node_modules`: doing so without the real package artifacts would be unsafe and could create a false build.

Run from `apps/web` when registry access is available:

    npm install
    npm run typecheck
    npm run build

The repository also contains `scripts/npm_diagnose.mjs` to distinguish npm configuration problems from DNS/network availability.
