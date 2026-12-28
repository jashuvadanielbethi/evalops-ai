# EvalOps AI
**LLM Evaluation Pipeline**
An automated LLM evaluation pipeline that benchmarks AI support agents across 50 refund scenarios, measuring accuracy, policy compliance, relevance, latency, and cost, with interactive dashboards and CI/CD quality gates.

Refund agents can follow the wrong policy even when their answers sound persuasive. EvalOps AI replays the same 50 labeled cases against two local agents and shows where their decisions diverge. It uses no external model by default.

## Run locally

From the extracted project folder with Python 3.11 or newer, run

```sh
python app.py
```

Open http://127.0.0.1:3000. No packages or credentials are required. First launch evaluates both versions. SQLite retains completed runs across restarts. Use a writable folder. The server is intended for local use without authentication.

## Workflow and architecture

1. **Test Cases** reads test_cases.csv. Each message includes structured order and evidence fields. Expected labels and reason codes are withheld from agents.
2. **Run Evaluation** calls the Python engine. v1 uses a seven-day window and excludes delays and split refunds. v2 uses a fourteen-day policy with message rules for missed deadlines and partial claims. Both escalate amounts above ₹5,000. These deterministic agents are benchmarks, not hosted LLMs.
3. The server streams decisions to the browser, stores a completed run as a SQLite snapshot and regenerates eval_report.md.
4. **Dashboard** compares the latest runs. **Results** shows the selected run, expected-by-actual matrix, five highest-priority failures, searchable details and filtered CSV. Report downloads compare the selected run against the latest other version and list the selected run's failures.

The interface uses vanilla JavaScript, HTML, CSS, SVG and locally bundled Inter. Python's standard library supplies HTTP, CSV, JSON, SQLite and tests.

## Metrics

- Accuracy is the share of exact decision matches. The release gate uses unrounded accuracy ≥85% (43 of 50).
- Compliance checks high-value and risk escalation, duplicate and used-product rejection, the 14-day limit, evidence requirements and allowed remedies. A safe escalation can be compliant while disagreeing with the reference.
- Relevance is exact agreement with the reference policy reason code. Case pass requires all three checks. Failures are ranked by policy violations, decision errors, reason mismatches and finally dataset order.
- Mean latency measures just the agent call using a monotonic high-resolution clock in microseconds. Local timings fluctuate.
- Cost estimates equivalent API spend using four characters per token, $0.15 per million input tokens and $0.60 per million output tokens. These are modeling assumptions. Local decisions incur zero API charges.
- Optional semantic judge in judge.py requires both EVAL_JUDGE=1 and OPENAI_API_KEY in the environment. Enabling it sends scenario text, reference and answer to OpenAI for each new case and may incur separate charges. Scores are 1 for matching decision and rationale, 0.5 for decision only and 0 otherwise. Missing or unavailable responses remain unscored. The judge never changes the gate.

## Verification and CI

```sh
python -m unittest -v
python engine.py
```

The CLI evaluates both policies and exits nonzero if the candidate misses the gate. GitHub Actions runs tests and gates v2 on push and pull request, keeping v1 as the baseline. Use `python engine.py --candidate v1` to exercise the failing gate. CI uploads the Markdown comparison even on failure.

## Screenshots

![Dashboard](docs/Dashboard.png)
![Run Evaluation](docs/Run.png)
![Test Cases](docs/Test.png)
![Results](docs/Results.png)

## Deploy to Vercel

1. In Vercel, open the evalops-ai project and connect the GitHub repository under Settings → Git. Set the production branch to main.
2. Under Settings → Build and Deployment, use the repository root (./) and Framework Preset **Other**. Clear custom build, install and output overrides. The checked-in vercel.json runs `python3 build.py` and publishes `dist`. No API keys or package installs are needed.
3. Push to main or use Deployments → Redeploy for the current main commit. Check that the deployment is marked Production and the domain evalops-ai.vercel.app is assigned under Settings → Domains.
4. Open https://evalops-ai.vercel.app/ and refresh. Run an evaluation, then reload /#results. The direct paths /dashboard, /run, /cases and /results also serve the app.

The build evaluates both agents into baseline.json. The Python function at /api/run executes new evaluations without writing to the server filesystem. The public endpoint disables the paid judge. The latest 50 additional runs persist in localStorage for the current browser and origin. Clearing site data removes these runs. The local Python server continues to use SQLite.

To check the production assets locally, run `python3 build.py`. Deploy from the repository root so Vercel includes the Python function alongside the static files.
