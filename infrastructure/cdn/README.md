# CDN deployment configuration

The app is built as a Next.js standalone service and a FastAPI API. In production put a CDN/reverse proxy in front of `apps/web` static assets and object storage for media. Recommended rules:

- cache immutable `/_next/static/*` assets for 1 year;
- never publicly cache authenticated API responses;
- serve uploaded media from private object storage through signed URLs;
- enable Brotli/Gzip and HTTP/2/3 at the edge;
- route `/api/*` to the regional API origin.

This repository cannot provision a real CDN account or DNS zone without the owner's cloud credentials; the deployment contract is documented rather than pretending a live CDN exists.
