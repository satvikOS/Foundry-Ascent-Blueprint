# Rebuild and deploy

## Rebuild the starter on your machine

1. Start the [offline demo](../README.md). Run the HTTP integration tests.
2. Choose a fresh database for your installation and create a founder. The command prompts for a password without echoing it.

       python3 app.py --db .data/workspace.sqlite --add-founder founder@example.org

3. Start the app with the same database.

       python3 app.py --db .data/workspace.sqlite

4. Sign in and verify that an evidence note, a saved turn and an action survive a restart. Create a second founder and check that the second workspace cannot read or update the first founder's records.

### Optional local model

Install [Ollama](https://ollama.com/download). Pull a model suitable for your hardware, quit or stop any running Ollama instance, and start the service with cloud features disabled. Downloading model weights requires network access and disk space. Inference runs on your hardware.

    ollama pull qwen3.5:4b-q4_K_M
    OLLAMA_NO_CLOUD=1 ollama serve

In a second terminal, use the account and database created above.

    python3 app.py --db .data/workspace.sqlite --ollama-model qwen3.5:4b-q4_K_M

Sign in and tell the coach you no longer plan to rent a space for a trial. Ask for an alternative using pickup. Check that it works with your new constraints, offers a practical next action, and only saves the action when you add it. Try a second question with **Off the record** enabled and confirm that it disappears after reload. Treat replies as AI-generated guidance. [Ollama chat API](https://docs.ollama.com/api/chat) · [Ollama local-only mode](https://docs.ollama.com/faq#how-do-i-disable-ollamas-cloud-features)

### Share a starter instance

Run one Python process on a dedicated machine with a persistent disk, protected service directory, and supervised restart. Keep the listener on loopback. Put a TLS reverse proxy ahead of it and pass the canonical origin.

    python3 app.py --db /var/lib/foundry/workspace.sqlite \
      --origin https://coach.example.org

For Caddy, the host stanza can proxy to the Python process.

    coach.example.org {
        reverse_proxy 127.0.0.1:8000
    }

Provision accounts through the CLI under the service identity. Protect the database directory and its WAL files. Use SQLite's backup API for consistent backups, and verify restoration before depending on it. Add reverse-proxy rate limiting and operational monitoring for a shared installation. The sample server is suitable for a controlled evaluation. Use a production HTTP runtime and managed database if you need multiple instances, availability guarantees, or real participant data.

## Rebuild the AWS architecture

Each stage should pass before starting the next.

| Stage | Build | Acceptance check |
| --- | --- | --- |
| 1. Foundation | Choose account and Region. Bootstrap CDK with a restricted execution role. Set GitHub OIDC trust to the intended repo, branch or environment. Configure budget alerts and deployment approvals needed by the institution. | CI can deploy a test stack with short-lived credentials. A principal outside the trust cannot deploy. |
| 2. Database | Provision private Aurora PostgreSQL Serverless v2 with Data API support. Use managed encryption and Secrets Manager. Create tables, request roles, RLS and ordered migrations. Cap capacity. | API uses the restricted role. Cross-venture access fails in service and database tests. Restore a synthetic backup. |
| 3. Web and API | Deploy the UI build to private S3 and a Lambda Function URL with IAM authentication. Use CloudFront OAC for both origins, route API traffic to Lambda, and support streaming with compatible timeout settings. | Direct origin access is restricted. The browser can sign in and save a coaching turn. The health endpoint does not wake the database. |
| 4. Evidence and jobs | Add the private document bucket, SQS work and failure queues, and a scoped worker. Use short-lived upload URLs, content limits, extraction and an embedding adapter. | Upload and retrieve a synthetic file. Retry a duplicate event. Verify source deletion and isolation from another venture. |
| 5. Model and governance | Add Bedrock inference, grounded retrieval, validators, per-founder quotas, privacy flags and an approved human referral workflow. | Simulate exhaustion, provider failure, unsupported claims and founder pivots before enabling general use. |
| 6. Speech and video | Add Transcribe, validated text-to-speech, Polly fallback and optional avatar. Put them behind flags and meter usage. Configure retention and consent. | Simulate interruption and vendor failure. Confirm the typed fallback and private recording access. |
| 7. Operations | Add alarms, SNS notifications, redacted audit events, a spend ledger, backup ownership and smoke tests. Deploy with bounded roles. | Exercise a failed deploy, a rollback, a restore and the shutdown runbook. |

See [the resource map](resources.md) for the role of each dependency. Use a fresh naming namespace and create new provider credentials. The historical endpoint and credential material are unnecessary for a rebuild.
