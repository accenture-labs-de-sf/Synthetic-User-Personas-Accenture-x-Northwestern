# Experiment Studio

A single-page interface for running matched synthetic interview studies and
judging them. It follows the *Interface plan for synthetic interview studies*
and has four workspaces:

- **Design study.** Build a matched comparison by dragging blocks into five
  sockets, in Adolfo's order: product and decision, audience, behavioral
  journey, journey delivery, and what carries forward. The twin-rail timeline
  shows what the baseline and grounded interviews each receive at any turn.
  The "What changes in this test?" panel shows what both arms share, flags when
  a new baseline is needed, and launches the run.
- **Interviews.** Recreates tab 4 of the v3 dashboard ("Exact Prompt Sent for
  Each Question") for every interview, saved or launched here. Drag an
  interview into the viewer, then step through its seven questions. Each one
  shows what changed since the previous question, the exact prompt split into
  the five blocks (A persona and rules card, B live state, C bounded memory,
  D question and screen, E reminder), the raw message, and the answer with its
  private thought and state hand-off. The blocks are rebuilt with the same
  logic as `conversation_loop.py` and checked against the recorded message.
  All saved answers match exactly.
- **Evaluate.** Opens on "Continue my reviews". A persona switch chooses whose
  queue is being scored. Your assignments appear as a
  grid, with questions down the side and interviews across the top, one cell
  per response showing its review status and totals per row and column.
  Interviews carry neutral numbers shuffled for each reviewer, so the grid
  never reveals which one is the baseline. Work in random order (the default),
  question by question, or interview by interview. A list view groups
  responses by question. Responses are anonymized. Reviewers score five common criteria from 0 to 3, with zero,
  unscored and not applicable shown as different states. To attach evidence,
  select words in the answer and drag the chip onto a criterion. Common scores
  are locked for audit before the journey cue is revealed for the
  implementation checks. An LLM judge can score the same queue in its own lane.
- **Compare results.** Drag a grounded configuration onto the right slot and
  its matched baseline fills the left. Both verbatim answers to Q1 show
  straight away, baseline on the left and grounded on the right. Pick another
  question from the Q1 to Q7 row or from the chart. Select a criterion to see
  how many questions scored higher, the same or lower, and the score
  distributions. The chart stays empty until responses are scored in Evaluate
  or by the LLM judge, but the answers never depend on scores. Observations can be filtered by "Appears in both", "Baseline
  only", "Selected configuration only" and "No material difference". The
  evaluator table shows missing judgments, disagreements and scale
  differences. Journey implementation has its own section at the end, and
  **Inspect the run** opens the persona, product pack, source journey, exact
  turn inputs and configuration.

## Run it locally

### 1. Get the final submission branch

You need access to the GitHub repository, Git, Python 3, and a web browser.
The dashboard uses only Python's standard library: no `pip install`, Node.js,
or notebook setup is required. An Azure key is needed only to generate new
interviews or use the LLM judge. Saved interviews and manual reviews work
without one.

For a first checkout, open Terminal (macOS/Linux) or PowerShell (Windows):

```sh
git clone --branch journey-selection-and-design https://github.com/accenture-labs-de-sf/Synthetic-User-Personas-Accenture-x-Northwestern.git
cd Synthetic-User-Personas-Accenture-x-Northwestern
```

If you already have a checkout with `origin` pointing to this Accenture repository, run these commands from its root instead.
Save or commit any work in progress before switching branches.

```sh
git fetch origin
git switch journey-selection-and-design
git pull --ff-only origin journey-selection-and-design
```

Keep the full repository checkout. The launcher reads the saved v3 dashboard
and imports its local helper from the parent folder.

### 2. Start the dashboard

On macOS/Linux, run from the repository root:

```sh
cd v3_conversation_loop_evaluation/experiment_studio
python3 run_studio.py
```

On Windows, run from the repository root:

```powershell
cd v3_conversation_loop_evaluation/experiment_studio
py -3 run_studio.py
```

On macOS, you can also open the `experiment_studio` folder in Finder and
double-click **Start Experiment Studio.command**.

The launcher rebuilds the page from source, serves it at
`http://127.0.0.1:8766/experiment_studio/experiment-studio.html` (or the next
free port if 8766 is taken), and opens it in your default browser. If no browser
opens, copy the exact URL printed in the terminal into your browser. Keep the
terminal window open while you work; press Ctrl+C to stop the server.

The top bar should show **Local helper**. This confirms the browser can reach
the local server; it does not confirm that Azure credentials work. Open
**Interviews** to browse the saved runs without making a model call.

### 2b. Open the simplified client demo UI

The same build now includes a one-screen, non-technical demo experience:

- local URL: `http://127.0.0.1:8766/experiment_studio/persona-demo.html`
- deployed URL: `/demo` (for example `https://capstone-experimentstudio.vercel.app/demo`)

This route focuses only on choosing a combination and generating interviews.

### 3. Enable live interviews and the LLM judge (optional)

From the `experiment_studio` folder, create your local settings file once:

```sh
# macOS/Linux
cp .env.example .env
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

Open `.env` in a text editor and enter the team's Azure OpenAI key after
`AZURE_OPENAI_API_KEY=`. Confirm the endpoint, deployment name, and API version
with the teammate who manages the Azure resource; the example file contains
project defaults. Keep the filename exactly `.env`, not `.env.txt`.
Do not overwrite an existing `.env` when repeating setup.

Get the key from the team's shared password vault. `.env` is git-ignored and
must stay on your computer. The launcher reads the key into the local Python
process; the browser receives the endpoint, deployment, and an indication
that a key is available, without receiving the file's key. Shell environment
variables take precedence over the file, and a repo-root `.env` also works.

Stop and restart the launcher after changing `.env`, then reload the page.
Click **Local helper** to open **Model connection**. If the dialog says the
helper already has the key, leave its API key field empty. Check the endpoint
and deployment, then select **Save connection**. Settings previously saved in
this dialog override the endpoint and deployment supplied by `.env`.

To run a study, open **Design study**, complete the configuration, and select
**Launch comparison** (or **Run another replicate** for an existing
configuration). Answers appear as each turn finishes. Live interviews and the
LLM judge send requests to the configured Azure resource and use its quota.

You can also enter the key directly in **Model connection** without creating
`.env`; that key is kept in browser session storage for the current tab.

### 4. Save and share your work

By default, reviews, observations, and new runs are saved in that browser's
local storage. Use **Data → Export everything (JSON)** to back up or share your
work manually, and **Export scores (CSV)** for a score table.

For team-wide live syncing, configure **Team sync (Firebase)** from the top bar
or from **Data**, then enable it. Once enabled, all reviewers in the same
workspace id see each other's updates in near real time, and work persists
after refresh or closing the tab.

When running local-only mode, continue using the same browser profile and local
URL, including its port. A different browser, port, or direct-file URL has
separate storage.

### 5. Publish for shared team evaluation (Vercel + Firebase)

1. **Create Firestore** in a Firebase project (Native mode).
2. **Apply rules** from `firebase/firestore.rules` after replacing
   `REPLACE_WITH_TEAM_PASSCODE`.
3. **Deploy Studio to Vercel** with root directory
   `v3_conversation_loop_evaluation/experiment_studio`.
4. In Vercel project environment variables, set:
   - `STUDIO_FIREBASE_ENABLED=true`
   - `STUDIO_FIREBASE_WORKSPACE_ID=<team workspace id>`
   - `STUDIO_SHARED_PASSCODE=<same passcode used in rules>`
   - `STUDIO_FIREBASE_API_KEY`, `STUDIO_FIREBASE_AUTH_DOMAIN`,
     `STUDIO_FIREBASE_PROJECT_ID`, `STUDIO_FIREBASE_APP_ID`,
     `STUDIO_FIREBASE_STORAGE_BUCKET`, `STUDIO_FIREBASE_MESSAGING_SENDER_ID`
5. Redeploy. The build injects these values into `experiment-studio.html`, so
   reviewers only need the URL.

The first reviewer can use **Upload local data now** in Team sync settings to
seed Firestore from existing local browser data.

### If something does not open

| Symptom | What to do |
|--------|------------|
| `python3` or `py` is not found | Install Python 3, reopen your terminal, and retry. If Windows has `python` instead of `py`, use `python run_studio.py` after confirming `python --version` reports Python 3. |
| Git reports that the repository cannot be found or access is denied | Sign in to GitHub with an account that has access to the repository and retry the clone or fetch. |
| The macOS double-click launcher does not run | Use the terminal command in step 2. |
| The browser cannot reach the page | Check that the launcher is still running and use the exact URL printed in its terminal. |
| The top bar says **Not connected** or **Direct** | Start `run_studio.py` and open its printed URL, then reload the page. |
| Live calls fail or no API key is found | Check `.env`, restart the launcher, and check **Model connection** for saved settings that override the file. Use the error shown by the dashboard when asking the Azure resource owner for help. |
| Reviews seem to be missing | Return to the original browser profile and port, or import your JSON backup. |

For a quick look without Python, open `experiment-studio.html` directly in
your browser. It includes the saved interviews and supports manual review;
use the launcher above for live model calls and a consistent local URL.

## Rebuild after editing

The source is `studio_template.html`, `studio.css` and the files in `js/`.
`build_studio.py` inlines them with the saved interviews, journeys, product
packs and screens it reads from `../conversation-loop-evaluation-dashboard.html`.
If Firebase env variables are set, it also embeds the default Team sync
configuration in the built page. The v3 files are only read, never changed.

```
python3 build_studio.py
```

| File | Purpose |
|------|---------|
| `Start Experiment Studio.command` | Double-click launcher for macOS |
| `run_studio.py` | Local server: rebuilds, serves, opens the browser, relays model calls, reads `.env` |
| `.env.example` | Template for the local Azure settings; copy to `.env` |
| `vercel.json` | Vercel static-host config (routes `/` to `experiment-studio.html`, `/demo` to `persona-demo.html`) |
| `demo_template.html`, `demo.css`, `demo.js` | Source for the simplified one-screen client demo UI |
| `firebase/firestore.rules` | Firestore rules template for no-login team syncing |
| `firebase/schema.md` | Firestore document schema used by Team sync |
| `js/core.js` | Data model, storage, drag-and-drop engine, twin rail, and a port of `build_card`, `build_messages` and `update_session_state` from `src/personas/conversation_loop.py`. Also the live runner and LLM judge. |
| `js/design.js` | Design study workspace |
| `js/interviews.js` | Interviews workspace: prompt blocks A–E and answers per question |
| `js/evaluate.js` | Evaluate workspace |
| `js/compare.js` | Compare results workspace |
| `analysis/` | Published read-only grounding analysis and its supporting pages |
| `js/app.js` | Shell, routing, event delegation |

## How the saved v3 runs map onto the new settings

| v3 arm | Cue detail | Cue timing |
|--------|------------|------------|
| `text_only` | Baseline, no journey | – |
| `coarse` | Brief (coarse rules) | Opening turn only (the persona then carries its own `<state>`) |
| `fine` | Detailed (fine rules) | Every turn, plus the full 7-stage trajectory in the card |

All saved runs used two verbatim turns of history and stated the profile once
in the system card. The model settings for the original 20 runs were not
recorded, so the run inspector says so. New runs save the deployment,
temperature, token limit and input versions.

## Expanded saved runs

The original v3 dashboard covers 20 interviews on two products. The
`../expanded_runs/` folder now contains:

- 88 matrix-completion sessions for Filomena from earlier work;
- 432 sessions for the 4 added personas (108 each).

Studio now serves the full canonical matrix: 5 personas × 108 sessions each =
540 interviews (3,780 answers). The full matrix design is:

- 4 products;
- 3 persona variants;
- for each product and persona, a baseline plus 4 cycles × brief and detailed
  cues.

So every product now has a matched baseline for every persona and biography
variant.

- `expanded_runs/run_missing_sessions.py` builds the same Block A cards and
  prompts as `src/personas/conversation_loop.py`. Its settings are temperature
  0.7, `top_p` 0.9, 360 tokens and two verbatim turns. It skips any
  configuration already in the v3 dashboard or in `expanded_runs.json`, so it
  can be stopped and resumed.
- It supports `--person` (`filomena`, `steven`, `victoria`, `amelia`,
  `carolina`, or `new`) and `--dry-run` to print pending sessions without
  model calls.
- It reads the Cash Flow Planner and Common Ground packs from
  `expanded_runs/inputs/`. This folder is git-ignored. Unzip
  `product_interview_inputs.zip` from the team Drive (Product → Product specs
  and prototypes) into it, so it contains `product_supplier.py` and
  `product_inputs/`.
- It writes `expanded_runs.json` (read by `build_studio.py`) and
  `expanded_runs.csv` (same columns as `conversation_loop_evaluation_runs.csv`).
- `build_studio.py` merges `expanded_runs.json` into the page when the file
  exists. Sessions from the v3 dashboard win on any id clash.

New session ids follow the existing pattern. Filomena Nguyen keeps the original
ids. Each additional person prefixes that id with a slug, for example
`steven_C3_sexual_fine_short_behavioral`.

- `B_<product>_text_only_<persona>` for baselines, for example
  `B_cashflow_text_only_full`;
- `C<n>_<product>_<arm>_<persona>` for grounded runs, for example
  `C3_sexual_fine_short_behavioral`.

`persona_library.json` holds the five active adult personas from
`persona_standard_dataset_v3.csv` on the team Drive. The dashboard lists them
in Design, Interviews, Evaluate, and Compare.

```
cd v3_conversation_loop_evaluation/expanded_runs
python3 run_missing_sessions.py --dry-run
python3 run_missing_sessions.py --person new
```

The Azure key comes from `AZURE_OPENAI_API_KEY`, `experiment_studio/.env`, or
the team Drive notebook the original runs used. It is kept in memory only.

## Where data lives

Reviews, observations and launched runs are always saved locally in the
browser. When Team sync is enabled, the same data is also merged into Firestore
(`studioWorkspaces/<workspaceId>`) and streamed back to all connected
reviewers. The **Data** menu still exports everything as JSON (which can be
imported elsewhere) or exports scores as CSV, for example into `results/`.
Automated judge lanes are intentionally excluded from browser `localStorage`
to avoid quota exhaustion; those heavy results are read from Firestore shards.

## LLM judges (rubric document)

Two judges score every answer the team has evaluated using
`../LLM-judge-rubric-and-instructions.docx`, version `llm-judge-rubric-2026-11-19`:
Claude (`claude-opus-5-5-fast`) and GPT-6.1 (`gpt-6.1-sol`), both on the
team's Azure resource through the backend proxy, which holds the key.

- **Two passes, as the rubric requires.** A blinded common pass scores persona,
  conversation, specificity, consequence, insight, likeness and context. It
  sees the profile, earlier and current questions and answers, and the
  screens shown up to that turn, with neutral IDs and no condition or journey
  details. A separate journey pass scores cue_fit, substance and trajectory
  for grounded interviews, using the exact behavior rules, state lines,
  timing and transition. Baseline journey checks are `not_applicable`.
- **Checked before saving.** Every criterion must be returned once with a valid
  status, and every quote must appear in the cited source. Q1 conversation
  and trajectory must be `not_applicable`. Scored trajectories and
  conversation deductions must quote the earlier answer. Invalid replies are
  retried with the problems listed. Nothing partial is stored.
- **Earlier scores are kept.** The previous Claude run stays in
  `llm:claude-opus-5-5-fast`. New scores go to `llm:claude-opus-5-5-fast:rubric2`
  and `llm:gpt-6.1-sol:rubric2`, stored in per-product shard documents. Filomena
  keeps the original product shard IDs, and each added persona uses a persona
  code in the shard ID (for example `-st-`, `-vi-`, `-am-`, `-ca-`) so all judge
  docs stay under Firestore's 1 MiB document limit.
- **Latest status.** The four new personas are fully judged in both new-rubric
  lanes (3,024 answers per lane). The old Claude lane remains unchanged.

Open any response in **Evaluate** to compare Human, Claude (previous), Claude
(new), GPT-6.1 (new) and Jev side by side; hover a score for its rationale.
**Data → Export all evaluators side by side (CSV)** and **Export new-rubric
rationales (CSV)** download the results. From a terminal:

```
python3 tools/extract_rubric.py && python3 build_studio.py   # after editing the .docx
node tools/run_rubric_judges.cjs                             # score any pending answers
node tools/run_rubric_judges.cjs --products cash-flow-planning,sexual-health   # every answer of these products
node tools/run_rubric_judges.cjs --people steven,victoria,amelia,carolina --judges claude2,gpt2
node tools/export_scores.cjs                                 # write the CSVs to exports/
node --test tests/*.cjs
```

## How comparisons stay matched

A launch always gives both sides the same number of interviews. An existing
baseline is reused only when it shares the persona, memory policy and the
exact recorded model settings (deployment, temperature, token limit). The
saved v3 runs never recorded their model settings, so new launches generate
their own baselines rather than pairing with them. Compare results warns
about any pair whose two sides used different or unrecorded settings, or
have different numbers of interviews.

## Security notes

- The local helper only accepts model calls from the Experiment Studio page
  it served. Each run of `run_studio.py` creates a fresh session token that
  the page must send back, and requests from other websites or unexpected
  hosts are refused. This keeps other sites you visit from using your key.
- Imported JSON files are checked field by field. Anything malformed or
  unrecognized is skipped and counted in the import message.

## Known gaps

- NVIDIA persona-library retrieval is not connected. A plain-language brief can
  be added to a saved persona as labeled supplied facts.
- The 0–3 anchors and the implementation checks are working drafts for the
  team to agree on.
- "Load illustrative scores" in Compare fills clearly flagged placeholder
  scores so the view can be explored before real reviews exist. Remove them
  before reading any result.


### Research analysis workspace

Open **Analysis** in the sidebar, or add `#analysis` to the Studio URL. Its
entry point is `analysis/index.html`, restored from the November 30 checkpoint
`b130ba6`. It includes **Prototype Tests**, **Actionable Feedback**, and
**Lost Detail**, alongside both judges' detailed charts, question and journey
filters, and full answer pairs. **Open poster** links to the separate viewer.

Update `analysis/index.html` only for an intentional Analysis release. The
Studio shell build uses `python3 build_studio.py` and leaves this page in place.

### Poster workspace

Open **Poster** in the sidebar, or add `#poster` to the Studio URL. Use **−**,
**+**, and **Fit page** to inspect the approved poster, then scroll to pan.
The viewer also offers the print PDF for download.

For a poster update, open the standalone `dist/print-poster.html` from the
poster source project's `python3 build.py` command, then save it as a one-page
48 × 36 inch PDF. From the Experiment Studio folder, run the poster publisher
with Poppler's `pdfinfo` and `pdftocairo` available:

```sh
python3 publish_poster.py /absolute/path/to/approved-poster.pdf
git add -- analysis/Behavioral-Grounding.pdf analysis/poster.svg
```

The publisher prepares the PDF and SVG together. Those are the two files to
commit for a poster-only release.
