# End-to-end architecture

Foundry Ascent was a coaching workspace for founders and university venture programs. Founders could ask for practical help, save evidence, and return to an ongoing venture. Human entrepreneurs-in-residence and program leads governed AI personas and owned consequential decisions. AI assistance was disclosed in typed and spoken surfaces.

![Production architecture with AWS service icons](diagrams/production.svg)

The diagram documents the original AWS layout. The [starter](../README.md) implements the text-first founder workflow on a single process and SQLite. It reuses the original calendar and document-chunking logic. When enabled, local Ollama inference serves the model over loopback. The original system used Amazon Bedrock.

## Identity and boundaries

1. A person signs in with a provisioned credential. The server hashes the credential, issues an opaque session cookie and checks expiration on subsequent requests. The browser never receives an AWS key.
2. Each API request resolves the principal and the venture membership before loading messages, notes, documents or progress. An administrator's ability to manage a program is distinct from access to the content of a venture.
3. The original implementation added PostgreSQL row-level security under a request role without bypass privileges. Set the authenticated scope inside the transaction, and apply the scope before full-text or vector ranking. Add tests for both direct object reads and indirect retrieval.
4. The starter keeps one workspace per founder. Its server-side SQL predicates are the authorization boundary. Its browser uses one origin, HttpOnly cookies, same-origin write checks and text-only rendering of untrusted content.

## A coaching turn

```mermaid
sequenceDiagram
  participant Browser
  participant API as Coaching API
  participant Ledger as Workspace and usage ledger
  participant Model as Model adapter
  Browser->>API: Submit message and privacy choice
  API->>Ledger: Resolve session and reserve a turn
  opt Saved conversation
    API->>Ledger: Read venture-scoped context
  end
  API->>Model: Send bounded context and current question
  Model-->>API: Return proposed answer
  API->>API: Apply response checks
  opt Saved conversation
    API->>Ledger: Persist the turn in order
  end
  API-->>Browser: Return reply
```

The larger application classified risk, selected a suitable coaching approach, retrieved evidence and generated through a Bedrock model gateway. It validated replies and emitted permitted output through server-sent events. It handled retry, interruption and later annotation as separate states. Hold incomplete or unsafe output before displaying or voicing it. A qualified human can receive an escalation packet after founder consent.

A practical coaching path separates what needs proving from one way to prove it. If a founder drops a venue booking and chooses an at-home pickup trial, keep the evidence question open. Record the declined tactic, offer a small paid test suited to the new arrangement, and treat a booking, a deposit and a completed paid order as different signals.

The starter reserves a quota unit before invoking the adapter and serializes active turns per founder. It saves the founder's message and the answer together after a successful standard turn. Explicit notes are authored by the founder. No generated recommendation becomes a saved fact or assigned action automatically.

## Data and retrieval

| Record | What it does |
| --- | --- |
| Principal and membership | Connects a verified identity to a permitted tenant and venture role |
| Conversation, turn, and mode | Keeps ordered messages, provider results and privacy choice |
| Evidence, source, and document | Keeps the content, provenance, visibility, and deletion lineage needed for grounded claims |
| Milestone, criterion, and action | Tracks proof, work a founder chooses, and the status of optional tactics |
| Persona and release | Versions disclosure, coaching instructions, provider settings and human approvals |
| Usage ledger, audit events, and jobs | Enforces quotas, explains privileged actions, and tracks work that can be retried |

For document intake, the API verifies access and signs a narrow upload. The browser writes to the private S3 object key. A queue worker extracts supported content, chunks it, stores source metadata, and embeds chunks using the configured embedding model. Combine PostgreSQL full-text search and pgvector after filtering by workspace and permitted scope. User-owned records and shared program material need separate permissions and provenance. Remove indexed chunks, cached summaries, and downstream copies when the source is deleted.

For durable memory, preserve a fact the founder supplied or explicitly confirmed, with a source reference. View, edit, forget, and export paths should all operate on the same retention rules. Keep inference and recommendation separate from evidence. An off-the-record interaction should not feed future retrieval, summaries, or progress.

## Calls and background work

- A signed, short-lived credential lets the browser connect to Amazon Transcribe for speech recognition. Keep captions and typed input available.
- A transcript enters the same coaching pipeline as text. Admit only validated reply units to speech playback. Use ElevenLabs for the configured stock voice, Amazon Polly as the fallback, and HeyGen LiveAvatar for optional lip sync. Label synthetic media and align provider retention with consent.
- When call recordings are enabled, scope S3 keys to the verified owner and sign uploads and playback separately. Link retention and deletion to the underlying conversation.
- SQS carries document ingestion, embeddings, summarization, and housekeeping to a worker Lambda. Acknowledge only completed jobs, protect idempotency with an event or document key, and use a dead-letter queue for repeated failures.
- Keep vendor APIs behind adapters. Credential rotation, timeouts, session limits, cancellation and cost accounting belong on the server. Public clients never send audio or content to a vendor when the owner has disabled that surface.

## Delivery and validation

GitHub Actions used short-lived OIDC credentials and CDK to deploy Foundation, Data and App CloudFormation stacks. A migration Lambda brought the schema forward before the API and site were exposed. CI tested typed contracts, data isolation, acquisition and expiry of sessions, coaching behavior, browser journeys and deployment smoke. Live model evaluation exercised ambiguous prompts, backtracking, unsupported numbers, refusal quality, continuity and response latency. Record the model profile, prompt release, and rubric with any published result.

AWS service icons are from the [official AWS Architecture Icons package](https://aws.amazon.com/architecture/icons/).
