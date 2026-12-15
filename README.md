# Foundry Ascent Blueprint

For the Ain handoff, open [START-HERE.html](START-HERE.html), explore the [interface reference](preview/index.html), and read the [handoff guide](HANDOFF.md). The original API routes are documented in [the route inventory](docs/api-routes.md). The preview and local starter are simplified and do not implement the full production system.

A locally runnable version of Foundry Ascent’s founder workspace. It retains the original design tokens, venture coaching flow, date rules and document chunking. The local app uses Python and SQLite with no cloud account or metered API. The architecture guides describe how the original product ran on AWS.

![Runnable starter diagram](docs/diagrams/starter.svg)

## Run it

Use Python 3.11 or later. The offline demo has no dependencies to install and makes no network calls to AI providers.

    git clone https://github.com/satvikOS/Foundry-Ascent-Blueprint.git
    cd Foundry-Ascent-Blueprint
    python3 app.py --demo

Open [127.0.0.1:8000](http://127.0.0.1:8000/) and choose **Use local demo**. Give the venture a name and a goal, add a note about something you observed, and ask for a checklist. Add an action you choose to take and mark it done. Reload to see the saved workspace.

An off-the-record turn uses no stored context and keeps no transcript in the app. With a local model enabled, the current message goes to Ollama on the same machine. Both modes count toward the daily quota.

## Read the blueprint

| Guide | What it covers |
| --- | --- |
| [End-to-end architecture](docs/architecture.md) | System boundaries, sign-in, coaching, memory, evidence, documents, calls, background jobs, and responsible handoff |
| [Rebuild and deploy](docs/rebuild.md) | Run a local language model, share a starter instance, and rebuild the original AWS architecture |
| [Resources and operations](docs/resources.md) | Service inventory, monitoring, permissions, cost controls, retirement, and verification |
| [Smoke tests](tests/test_workspace.py) | HTTP sign-in, isolation, saved and private turns, progress, quota, and provider handling |

## What ships in this repo

The browser and Python app serve one founder workspace per account. The app supports account provisioning from the command line, protected sessions, a goal, evidence notes, founder-owned actions, dated actions, a text-file excerpt preview, saved chat, and optional local inference. The SQLite file and session cookies survive process restarts.

The architecture guides cover shared teams and roles, automated document retrieval, calls and avatars, escalations, automatic memory, and serverless AWS deployment. These are rebuild stages. The starter includes synthetic demo data and a small, public-safe selection of the original modules.

| Production code retained | Where it runs |
| --- | --- |
| Path calendar math and date recognition | [Action form date suggestion and due labels](web/dates.mjs) |
| Heading-aware chunking | [Client-side text excerpt preview](web/chunker.mjs) |
| Foundry Ascent interface tokens | [Workspace light and dark colors](web/style.css) |

These browser modules run directly without a bundler. The local server and storage layer replace the original managed runtime. The demo coach is deterministic. To try adaptive generated replies, [run a downloaded model on your machine](docs/rebuild.md#optional-local-model).

    python3 -m unittest discover -s tests -v

See [rebuild and deploy](docs/rebuild.md) before using a shared installation or enabling paid inference.

The [MIT license](LICENSE) covers this repository’s code. AWS service icons are supplied under the terms of the [AWS Architecture Icons package](https://aws.amazon.com/architecture/icons/).
