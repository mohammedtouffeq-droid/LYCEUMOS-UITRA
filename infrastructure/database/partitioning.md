# Partitioning and scaling boundary
Partition only after measured growth. Candidate keys: region, tenant/institution, and time for append-heavy events.
Never shard by user input directly. Cross-shard transactions require a dedicated design.
