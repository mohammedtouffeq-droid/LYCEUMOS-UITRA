# AWS Global Accelerator blueprint

Create one Global Accelerator with regional endpoint groups for `ap-south-1`, `ap-northeast-1`, `ap-southeast-1`, `eu-west-2`, `eu-central-1`, `us-east-1`, `ca-central-1`, and `sa-east-1`. Route to healthy ALB/EKS ingress endpoints. Keep API sessions stateless and use region-resident data services behind each endpoint group.

This repository intentionally does not create a real AWS account or provision billable resources.
