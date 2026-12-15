# Foundry Ascent handoff for Ain

This package contains a public, simplified source repository and a navigable interface reference for the Foundry Ascent virtual EIR platform. The reference uses synthetic sample data. It presents the original landing, sign-in and workspace structure, including founder, EIR, program and admin navigation. It approximates the production interface and its controls are illustrative. The [screenshot gallery](docs/interface.html) captures the original interface using synthetic test data.

## Start here

1. Open `preview/index.html` in a browser. Select Sign in, enter any text and select Sign in. Use the workspace selector to explore the available roles. The preview does not authenticate or save data.
2. To run the separate local starter, install Python 3.11 or later, open a terminal in this directory and run `python3 app.py --demo`. Visit http://127.0.0.1:8000 and choose Use local demo. The starter saves demo data locally in `.data/demo.sqlite` and uses a deterministic offline coach.
3. The public source repository is https://github.com/satvikOS/Foundry-Ascent-Blueprint. The original repository is https://github.com/satvikOS/Foundry-Ascent and requires access from its owner.

## What works and what needs rebuilding

The starter supports founder login, venture profile, goal, notes, actions, saved chat, private turns, and optional local model inference. It is a teaching starter, not the production system. The preview demonstrates the shell and feature locations. Voice, video, staff administration, document ingestion, search, escalations and the complete original API require implementation and service integration. The retired deployment cannot be assumed available.

The original API inventory is in [docs/api-routes.md](docs/api-routes.md), with machine-readable entries in [docs/api-routes.json](docs/api-routes.json). Each path is relative to `/api/v1`; session and idempotency columns document the original registration. The starter uses its own `/api` routes and does not claim compatibility with those production endpoints. The [original browser route inventory](docs/browser-routes.md) includes `/:tenant/app/v/:ventureId` for venture workspaces, `/:tenant/app/v/:ventureId/c/:sessionId` for conversations, and `/:tenant/app/eir`, `/:tenant/app/program`, and `/:tenant/app/admin` for staff workspaces.

## Configuration and API keys

The demo requires no API key, cloud account or external provider. See [docs/rebuild.md](docs/rebuild.md) for the local model and shared installation instructions. The original system used external services for model inference, speech, video and infrastructure. Obtain provider credentials in Ain-controlled accounts when rebuilding, configure them as deployment secrets or environment variables, and never commit them to the repository or place them in browser code. This package contains no production keys or access codes. Provider usage and cloud deployment can incur charges. The original service settings and integration choices should be reviewed in the private source by an authorized maintainer.

## Architecture and maintenance

Read [docs/architecture.md](docs/architecture.md) for the system boundaries and diagrams, [docs/resources.md](docs/resources.md) for the original AWS resources and operational considerations, and [docs/rebuild.md](docs/rebuild.md) for deployment steps. The local starter consists of `app.py` for HTTP and sessions, `store.py` for SQLite persistence, `coach.py` for the offline or local model, and `web/` for the browser application. Keep Python updated, run `python3 -m unittest discover -s tests -v` after changes, back up the SQLite database securely when it contains data, and restore-test backups. The starter needs further security, access-control and operational work before use with real entrepreneurs or on the public internet.

## End-user guide

Founders can explore New chat, Voice, Video, Search, Your path, Knowledge, Documents, Recordings, Human help and Venture in the reference. EIR staff can find personas, knowledge, reviews and inbox items in EIR studio. Program staff can find portfolio, ventures, assignments, resources and escalations. Administrators can find access, settings, usage and audit pages. In the working local starter, sign in with the displayed demo option, enter venture details, add notes or actions and ask the offline coach a question. Changes remain on the local machine. Private turns are not saved to the conversation history.

The included interface is a reference, so its simulated chat and controls should not be used for actual coaching or to store sensitive information.
