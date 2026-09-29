# Production sandbox

The API's educational sandbox supports a hardened Docker execution mode. Set `SANDBOX_RUNTIME=docker` in production and point `SANDBOX_IMAGE` to a prebuilt image from this directory.

The container should run with: no network, read-only root filesystem, dropped capabilities, PID/memory/CPU limits, a non-root user and a short timeout. The host must never execute student code directly in production.
