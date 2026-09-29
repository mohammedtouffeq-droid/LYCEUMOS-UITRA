# Regional PostgreSQL strategy

Each region receives a managed PostgreSQL primary plus same-region replicas. A global control plane stores tenant residency policy. Writes are pinned to the user's data region; reads may use same-region replicas. Cross-region replication is encrypted and limited to data classes allowed by policy.

Use `REGION_DATABASE_URLS_JSON` to publish region-specific service endpoints. The application defaults safely to its primary deployment when no regional URLs are configured.
