# Resources and operations

## Historical resource map

| Resource | Why it was used | Operational considerations |
| --- | --- | --- |
| GitHub Actions, AWS CDK, CloudFormation, IAM and OIDC | CI, reproducible AWS deployments and short-lived service roles | Review the trust subject and execution role permissions. CDK bootstrap buckets, repositories and roles can be shared within an account and Region. |
| Amazon CloudFront and origin access control | HTTPS edge, private origin access and separate web and API behaviors | Review caching for authenticated content and streaming. Shut public traffic off before deleting state. |
| Amazon S3 | Static web assets, founder documents, opted-in recordings, access and flow logs, and CDK assets | Keep buckets private. Configure expiration and incomplete-upload cleanup. Retained buckets can hold billable data after deleting stacks. |
| AWS Lambda | API, migration and background processing, plus CDK resource helpers | Bound concurrency and invocation duration. Verify URL permissions, triggers and log retention. |
| Amazon Aurora Serverless v2 and RDS Data API | Persistent PostgreSQL store with private networking, row isolation, full-text search and vectors | The original primary deployment used isolated subnets without a NAT gateway. Auto-pause reduces compute usage while storage and backups remain billable. |
| AWS Secrets Manager | Database credentials and server-side media vendor keys | Rotate or revoke credentials when ownership or operations end. Each retained secret can add cost. |
| Amazon SQS and dead-letter queues | Decouple retries and long-running processing from the request path | Check backlog and redrive behavior. |
| Amazon Bedrock | Coach replies, classification, embeddings and some evaluation | The checked-in production setup used Claude Haiku for replies, Nova Lite for fallback and background work, and Titan Text Embeddings for vectors. Model IDs and availability change by account and Region. |
| Amazon Transcribe and Amazon Polly | Streaming transcription and speech fallback | Bound call minutes and validate text before synthesis. |
| ElevenLabs and HeyGen LiveAvatar | Optional voice and avatar providers | These are separate vendors. Review renewals independently of the AWS account. |
| Amazon CloudWatch and Amazon SNS | Logs, metrics, alarms and notifications | Set retention and verify alarm ownership. Exclude secrets and sensitive request bodies from logs. |
| Cost Explorer and AWS Budgets | Historical spend reporting and alerts | Review inference, database storage and backups, edge traffic, logs and vendor subscriptions. Cost Explorer data is delayed. |

## Recoverable operations

- Bind health and deployment checks to the release version. A health check should not need a model call or database resume.
- Prefer short-lived credentials and least privilege. Keep the deployment role, migration role, application role and worker role distinct.
- Rate-limit admissions, quota paid calls before sending them, and track model usage by operation. Alerts supplement admission controls.
- Keep migrations backward compatible through the rollback window. Restore from a tested snapshot when a schema change cannot be reversed.
- Re-evaluate with clean synthetic cases after changing a model, prompt, retrieval ranking, privacy rule or coaching rubric.

## Retirement

1. Freeze releases and scheduled jobs so automation cannot recreate resources. Confirm the owners, data-retention decision and affected account and Regions.
2. Inventory the deployment and check account-level costs. Capture exact resource IDs privately and associate each resource with the project. Inspect the three application stacks and any shared bootstrap state.
3. Shut off traffic and jobs. Remove compute and queues through their owning infrastructure. Remove the database and backups only according to the retention decision.
4. Check for resources outside stack ownership and for resources that a deletion policy retains. Empty S3 objects, versions and delete markers if applicable before deleting a project bucket. Check snapshots, log groups, secrets, subscriptions, DNS, and retained deployment assets. Leave shared infrastructure to its owner.
5. Verify that the endpoint is offline and the project resources are absent. Recheck billing after AWS has processed usage. Close or downgrade any project-specific external vendor subscriptions separately.

[CloudFormation deletion policies](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-attribute-deletionpolicy.html) · [CDK bootstrapping resources](https://docs.aws.amazon.com/cdk/v2/guide/bootstrapping-env.html) · [Cost Explorer refresh](https://docs.aws.amazon.com/cost-management/latest/userguide/ce-what-is.html)
