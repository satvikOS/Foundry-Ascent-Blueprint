# Original API route inventory

All paths are relative to `/api/v1`. This inventory describes the original service; the simplified local starter implements its own `/api` endpoints. A session designation means the original service required an authenticated session. Development-only object routes require the original local storage configuration.

| Method | Path | Authentication | Idempotency |
| --- | --- | --- | --- |
| GET | `/health` | public | none |
| GET | `/admin/health` | session | none |
| POST | `/auth/sign-in` | public | none |
| POST | `/auth/sign-out` | public | none |
| GET | `/me` | session | none |
| POST | `/me/veir-welcome/acknowledge` | session | standard |
| POST | `/wake` | public | none |
| GET | `/ventures` | session | none |
| GET | `/ventures/:id` | session | none |
| PATCH | `/ventures/:id` | session | standard |
| GET | `/ventures/:id/overview` | session | none |
| GET | `/ventures/:id/student-profile` | session | none |
| PATCH | `/ventures/:id/student-profile` | session | standard |
| DELETE | `/ventures/:id/student-profile` | session | standard |
| GET | `/ventures/:id/learning-log` | session | none |
| POST | `/ventures/:id/learning-log` | session | standard |
| DELETE | `/ventures/:id/learning-log/:reflectionId` | session | standard |
| GET | `/ventures/:id/path` | session | none |
| GET | `/ventures/:id/path/arc` | session | none |
| PUT | `/ventures/:id/path/intake` | session | standard |
| PATCH | `/ventures/:id/path/steps/:stepId` | session | standard |
| GET | `/ventures/:id/memory` | session | none |
| GET | `/memory/:id` | session | none |
| POST | `/ventures/:id/memory` | session | standard |
| PATCH | `/memory/:id` | session | standard |
| POST | `/ventures/:id/memory/batch` | session | standard |
| GET | `/memory/:id/history` | session | none |
| GET | `/ventures/:id/escalations` | session | none |
| POST | `/ventures/:id/escalations` | session | standard |
| PATCH | `/escalations/:id` | session | standard |
| GET | `/inbox/escalations` | session | none |
| GET | `/ventures/:id/team` | session | none |
| POST | `/ventures/:id/team/invitations` | session | secret |
| POST | `/ventures/:id/sessions` | session | standard |
| GET | `/ventures/:id/opener` | session | none |
| POST | `/ventures/:id/opener` | session | standard |
| GET | `/ventures/:id/sessions` | session | none |
| GET | `/sessions` | session | none |
| GET | `/sessions/:id` | session | none |
| PATCH | `/sessions/:id` | session | standard |
| DELETE | `/sessions/:id` | session | standard |
| DELETE | `/sessions/:id/digest` | session | standard |
| POST | `/sessions/:id/turns` | session | turn |
| POST | `/sessions/:id/end` | session | standard |
| POST | `/turns/:id/feedback` | session | standard |
| GET | `/turns/:id/evidence` | session | none |
| POST | `/ventures/:id/documents` | session | standard |
| POST | `/documents/:id/complete` | session | standard |
| POST | `/documents/:id/upload` | session | standard |
| POST | `/documents/:id/abandon` | session | standard |
| GET | `/ventures/:id/documents` | session | none |
| DELETE | `/documents/:id` | session | standard |
| GET | `/documents/:id/file` | session | none |
| GET | `/ventures/:id/sources/:sourceId/text` | session | none |
| GET | `/personas` | session | none |
| GET | `/personas/:id` | session | none |
| POST | `/personas/:id/releases` | session | standard |
| GET | `/persona-releases/:id` | session | none |
| POST | `/persona-releases/:id/approve` | session | standard |
| POST | `/persona-releases/:id/withdraw` | session | standard |
| POST | `/personas/:id/suspend` | session | standard |
| POST | `/personas/:id/resume` | session | standard |
| GET | `/eir/reviews` | session | none |
| POST | `/eir/reviews/:turnId` | session | standard |
| GET | `/eir/profiles` | session | none |
| GET | `/eir/candidates` | session | none |
| POST | `/eir/profiles` | session | standard |
| PATCH | `/eir/profiles/:id` | session | standard |
| POST | `/personas/:id/test-turns` | session | none |
| POST | `/personas` | session | standard |
| GET | `/personas/:id/consents` | session | none |
| POST | `/personas/:id/consents` | session | standard |
| POST | `/consents/:id/revoke` | session | standard |
| POST | `/consents/:id/withdraw-scope` | session | standard |
| GET | `/personas/:id/twin` | session | none |
| PATCH | `/personas/:id/twin/:kind` | session | standard |
| GET | `/personas/:id/embodiment` | session | none |
| PATCH | `/personas/:id/embodiment` | session | standard |
| POST | `/ventures/:id/assignment` | session | standard |
| GET | `/personas/:id/knowledge` | session | none |
| POST | `/personas/:id/knowledge` | session | standard |
| POST | `/personas/:id/knowledge/uploads` | session | standard |
| POST | `/personas/:id/knowledge/:sourceId/complete` | session | standard |
| PATCH | `/personas/:id/knowledge/:sourceId` | session | standard |
| DELETE | `/personas/:id/knowledge/:sourceId` | session | standard |
| GET | `/personas/:id/lessons` | session | none |
| POST | `/personas/:id/lessons` | session | standard |
| GET | `/lessons` | session | none |
| POST | `/lessons/:id/actions` | session | standard |
| GET | `/program/portfolio` | session | none |
| GET | `/program/ventures` | session | none |
| POST | `/program/ventures` | session | standard |
| PATCH | `/program/ventures/:id` | session | standard |
| GET | `/program/resources` | session | none |
| POST | `/program/resources` | session | standard |
| PATCH | `/program/resources/:id` | session | standard |
| GET | `/program/escalations` | session | none |
| GET | `/program/assignees` | session | none |
| POST | `/program/escalations/:id/route` | session | standard |
| GET | `/admin/principals` | session | none |
| POST | `/admin/principals` | session | standard |
| PATCH | `/admin/principals/:id` | session | standard |
| POST | `/admin/principals/:id/access-codes` | session | secret |
| DELETE | `/admin/access-codes/:id` | session | standard |
| GET | `/admin/settings` | session | none |
| PATCH | `/admin/settings` | session | standard |
| GET | `/admin/audit` | session | none |
| GET | `/admin/usage` | session | none |
| GET | `/admin/insights` | session | none |
| GET | `/ventures/:id/notebook` | session | none |
| PATCH | `/ventures/:id/notebook` | session | standard |
| GET | `/ventures/:id/veir` | session | none |
| GET | `/ventures/:id/call-config` | session | none |
| POST | `/calls/avatar-session` | session | none |
| POST | `/speech` | session | none |
| POST | `/calls/:id/face/speak` | session | none |
| POST | `/calls/:id/face/say` | session | none |
| POST | `/calls/:id/face/interrupt` | session | none |
| POST | `/calls/:id/face/end` | session | none |
| POST | `/sessions/:id/calls` | session | none |
| GET | `/calls/:id` | session | none |
| POST | `/calls/:id/stt-grant` | session | none |
| POST | `/calls/:id/heartbeat` | session | none |
| POST | `/calls/:id/end` | session | standard |
| POST | `/calls/notice/acknowledge` | session | standard |
| POST | `/turns/:id/interrupt` | session | standard |
| POST | `/calls/:id/recordings` | session | none |
| POST | `/recordings/:id/complete` | session | standard |
| GET | `/recordings` | session | none |
| GET | `/recordings/:id/playback` | session | none |
| GET | `/recordings/:id/download` | session | none |
| DELETE | `/recordings/:id` | session | standard |
| PUT | `/_local/uploads/:token` | public | none |
| GET | `/_local/objects/:token` | public | none |
| PUT | `/_local/recordings/:token` | public | none |
| GET | `/_local/recordings/:token` | public | none |

## First integration paths

| Task | Original request sequence | What the maintainer should preserve |
| --- | --- | --- |
| Sign in and choose a workspace | `POST /auth/sign-in`, `GET /me`, `GET /ventures` | Sign-in accepts an `accessCode` string. Use the session cookie and enforce membership server side. |
| Start and resume a conversation | `POST /ventures/:id/sessions`, `POST /sessions/:id/turns`, `GET /sessions/:id` | Preserve saved and ephemeral modes and the API's server-sent event stream for coaching turns. |
| Review context and progress | `GET /ventures/:id/memory`, `GET /ventures/:id/notebook`, `GET /ventures/:id/path`, `PATCH /ventures/:id/path/steps/:stepId` | Keep view, correction and deletion tied to the same authenticated venture scope. |
| Upload a document | `POST /ventures/:id/documents`, upload to the issued URL, `POST /documents/:id/complete` | Verify ownership before issuing the upload URL and before indexing or serving results. |
| Ask for human help | `POST /ventures/:id/escalations`, `GET /inbox/escalations`, `PATCH /escalations/:id` | Record founder consent and expose the request to the assigned staff only. |
| Start and end a call | `GET /ventures/:id/call-config`, `POST /sessions/:id/calls`, `POST /calls/:id/end` | Verify identity and enabled media before issuing any short-lived call credentials. |

For full request and response schemas, authorized maintainers can open `packages/contracts/src/api.ts` and the corresponding handlers under `apps/api/src/routes/` in the original private repository. The route inventory covers the registered HTTP methods and names. It does not include full payload schemas or provider callbacks outside this service.
