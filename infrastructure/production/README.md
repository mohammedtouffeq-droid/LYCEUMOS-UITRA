# Lyceum production topology

This repository now contains deployable production building blocks, but cloud
account resources cannot be provisioned from source code alone.

Recommended topology:

CDN/WAF -> regional ingress -> stateless FastAPI replicas -> Redis/queue
                              -> managed PostgreSQL (HA + PITR)
                              -> private object storage

Use the Kubernetes manifests for API autoscaling/rolling updates and the
backup script for PostgreSQL dumps. Put all secrets in the cloud secret manager;
never commit provider keys.

For multi-region, keep API workers stateless, use region-local caches/queues,
and use a managed PostgreSQL topology with a tested failover/replication model.
Do not claim multi-region availability until a real staging failover drill has
passed.
