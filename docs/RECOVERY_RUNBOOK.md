# Lyceum recovery runbook

1. Freeze deployments and record the incident window.
2. Confirm API health and database connectivity.
3. If the primary database is unavailable, fail over using the managed DB
   provider's documented HA mechanism.
4. If data corruption is suspected, restore the latest known-good PITR point
   into an isolated database and run the full regression suite before cutover.
5. Restore object-storage data from versioned backups if required.
6. Rotate compromised secrets through the provider secret manager.
7. Re-enable traffic gradually and watch 5xx, latency, queue depth and DB health.
8. Record the incident, recovery point objective (RPO) and recovery time
   objective (RTO), then update the runbook.

Never test restoration directly against the production primary.
