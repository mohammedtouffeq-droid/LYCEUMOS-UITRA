# Start Here — Real npm setup

The source code in this release is preserved. `node_modules` is intentionally **not** bundled because it is generated from the package manifest on the target machine and depends on the target OS/CPU.

## Windows
Double-click:

`SETUP_WEB_WINDOWS.bat`

The launcher checks Node/npm, checks access to the npm registry, runs a real `npm install`, then runs:

`npm run typecheck`

`npm run build`

It stops on the first real failure and never prints a fake PASS.

## Linux / macOS
Run:

`./setup_web.sh`

## Required runtime
The web app declares Node `>=22.16.0 <23` and npm `>=10.9.0 <11`.

## Important
A machine with no Internet/DNS access to `registry.npmjs.org` cannot download the missing npm dependency tree. This ZIP does not fake or invent `node_modules` to hide that condition.
