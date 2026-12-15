This is a major (breaking change) update

This is a feature update

This is a bug fix

# ee471-cicd-playground

Playground repository for the EE471 Week 11 in-class exercise (GitHub CI/CD).
It contains the Django 6.0 polls backend from Week 10 plus a `GET /version/` endpoint.

## Run locally

```powershell
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe manage.py migrate
.venv\Scripts\python.exe manage.py runserver 8000
.venv\Scripts\python.exe manage.py test
```

| Method | URL | Result |
|--------|-----|--------|
| GET | `/version/` | `{"version": "<VERSION file>", "app": "ee471-cicd-playground"}` |
| GET | `/polls/` | Latest five published questions |
| GET | `/polls/<id>/` | Voting form |
| POST | `/polls/<id>/vote/` | Vote, redirects to results |
| GET | `/polls/<id>/results/` | Vote counts |
| GET | `/admin/` | Django admin |

## CI/CD pipeline

```
 feature branch ──PR──▶ CI Linting (ruff check, ruff format --check, pre-commit)   [ubuntu-latest]
                         │ green
                         ▼ merge (merge commit)
 main ──push──▶ CI Semantic Versioning (semantic-release)                          [ubuntu-latest]
                 │  version from commits → CHANGELOG.md + VERSION committed back ("[skip ci]")
                 │  → tag vX.Y.Z → GitHub Release
                 ▼ workflow_run: completed + success on main
               CD Localhost: stop old server → checkout main → pip install → migrate
                 → runserver 127.0.0.1:8000 in the background → health check /version/   [self-hosted]
```

### Files

| File | Purpose |
|------|---------|
| `.github/workflows/ci_linting.yaml` | **CI Linting**: on pull requests to `main` (opened / synchronize / reopened). Python 3.12, `ruff check .`, `ruff format --check .`, `pre-commit run --all-files --show-diff-on-failure`. Any violation fails the check. |
| `.github/workflows/ci_version.yaml` | **CI Semantic Versioning**: on every push to `main` (a merged PR is a push). Sets up Node.js 26 (`semantic-release@26` requires Node >= 26.13) and Python 3.12, installs `semantic-release`, `@semantic-release/changelog`, `@semantic-release/exec`, `@semantic-release/git` and `conventional-changelog-conventionalcommits`, then runs `npx semantic-release`. |
| `.github/workflows/cd_localhost.yaml` | **CD Localhost**: `workflow_run` of *CI Semantic Versioning* on `main`, only when it succeeded; runs on the self-hosted runner. |
| `release.config.js` | semantic-release configuration (branch `main`, Conventional Commits, changelog, version bump, git commit-back, GitHub Release). |
| `publish/bump_version.py` | Validates a semver string and writes it to `VERSION`. Run by `@semantic-release/exec` in the *prepare* step: `python publish/bump_version.py ${nextRelease.version}`. |
| `VERSION` | Current version (started at `0.0.0`). Read by `GET /version/`. |
| `CHANGELOG.md` | Generated release notes. |
| `.pre-commit-config.yaml` | `ruff-check --fix` and `ruff-format` hooks from `astral-sh/ruff-pre-commit`. |
| `ruff.toml` | Ruff settings: Python 3.12 target, line length 100, migrations and virtualenvs excluded. |
| `tools/test_release_rules.mjs` | Local test that feeds the exercise commit messages to `@semantic-release/commit-analyzer` and `release-notes-generator` with this config. |

### Versioning rules

| Commit header | Release |
|---------------|---------|
| `fix: ...` (also `perf`, `revert`) | patch |
| `feat: ...` | minor |
| `BREAKING CHANGE: ...`, `feat!: ...`, or a `BREAKING CHANGE:` footer | major |
| `ci:`, `chore:`, `docs:`, `Merge pull request ...` | no release |

**Why the custom header pattern?** The exercise uses the header
`BREAKING CHANGE: Readme file changed major.`. The Conventional Commits parser reads the type with
`/^(\w*)(?:\((.*)\))?!?: (.*)$/`; `\w*` cannot match `BREAKING CHANGE` (it contains a space), so
the commit would get no type and **no release at all**. `release.config.js` therefore uses

```js
headerPattern: /^(BREAKING CHANGE|\w*)(?:\((.*)\))?!?: (.*)$/
releaseRules:  [{ type: "BREAKING CHANGE", release: "major" }]
```

and the changelog preset maps the type to a `⚠ BREAKING CHANGES` section.

The release commit is `chore(release): X.Y.Z [skip ci]`, so it does not start another run.
A second `@semantic-release/exec` entry waits 15 s after the release commit is pushed, because
GitHub occasionally rejected the following tag push with `missing necessary objects`.

Test the rules locally:

```powershell
cd tools
npm install
npm test
```

### `GH_TOKEN` secret

semantic-release pushes the release commit and tag and creates the GitHub Release with the
repository secret **`GH_TOKEN`** (exposed to the step as `GITHUB_TOKEN` and `GH_TOKEN`). It was
created without printing the token:

```bash
gh auth token | gh secret set GH_TOKEN --repo <owner>/<repo>   # run in Git Bash
gh secret list --repo <owner>/<repo>
```

> Windows PowerShell 5.1 adds a byte-order mark when piping into a native program, which broke the
> first secret (`Cannot convert argument to a ByteString ... 65279`). Use Git Bash (or `cmd`).

### `main` ruleset and the release deploy key (Week 12)

The ruleset **main protection** applies to the default branch: changes need a pull request,
the `Ruff lint and format` check of **CI Linting** must pass, and force pushes and branch
deletion are blocked. Nobody can push to `main` directly - not even the repository admin or
the OpenClaw agent's token.

The only bypass actor is **deploy keys**. A write deploy key (*semantic-release (CI Semantic
Versioning)*) was generated locally, its private half stored as the secret
**`SEMANTIC_RELEASE_SSH_KEY`** and the local copy deleted. `ci_version.yaml` loads it into
`ssh-agent` and runs `npx semantic-release --repository-url git@github.com:<owner>/<repo>.git`,
so the release commit and tag are pushed over SSH with the deploy key. `GH_TOKEN` is still used
for the GitHub API (release and comments).

Fork pull requests always need approval before workflows run
(`fork-pr-contributor-approval` = `all_external_contributors`), and the self-hosted runner is
only used by `CD Localhost`, which is triggered from `main` only.

### Self-hosted runner (Windows)

```powershell
# registration token (not printed) and the latest actions-runner-win-x64 in C:\actions-runner\ee471-playground
$tok = gh api -X POST repos/<owner>/<repo>/actions/runners/registration-token --jq .token
.\config.cmd --unattended --url https://github.com/<owner>/<repo> --token $tok `
  --name "$env:COMPUTERNAME-ee471" --labels ee471 --replace
.\run.cmd    # started in a separate window titled "GitHub Actions Runner - KEEP OPEN"
```

`CD Localhost` (PowerShell steps):

1. Stops the previous server (PID in `%USERPROFILE%\ee471-cd\server.pid` and whatever listens on port 8000) before checkout.
2. Checks out `main`.
3. Installs `requirements.txt` into `%USERPROFILE%\ee471-cd\venv` (Python 3.12).
4. Runs `migrate` (database: `%USERPROFILE%\ee471-cd\db.sqlite3`, via `DJANGO_SQLITE_PATH`).
5. Starts `manage.py runserver 127.0.0.1:8000 --noreload` in the background, log in `%USERPROFILE%\ee471-cd\server.log`.
   The runner kills the processes of a job when it ends, so `RUNNER_TRACKING_ID` is cleared and the
   server is created through WMI (`Win32_Process.Create`), outside the runner's process tree.
6. Polls `http://127.0.0.1:8000/version/` until it answers and checks it equals `VERSION`.

### `GET /version/`

```powershell
curl.exe http://127.0.0.1:8000/version/
# {"version": "2.0.0", "app": "ee471-cicd-playground"}
```

The `VERSION` file is read on every request; `"unknown"` is returned if it is missing.

## Test results (Task 1, step 4)

Each PR added one line to the top of this README and was merged with a merge commit
(branches are kept).

| PR | Commit message | Version | CI Linting | CI Semantic Versioning | CD Localhost | `/version/` |
|----|----------------|---------|------------|------------------------|--------------|-------------|
| [#1](https://github.com/ozeryilmaz0/ee471-cicd-playground/pull/1) | `fix: Readme file changed fix.` | [v1.0.1](https://github.com/ozeryilmaz0/ee471-cicd-playground/releases/tag/v1.0.1) | [✅](https://github.com/ozeryilmaz0/ee471-cicd-playground/actions/runs/47811372784) | [✅](https://github.com/ozeryilmaz0/ee471-cicd-playground/actions/runs/47811453428) ¹ | [✅](https://github.com/ozeryilmaz0/ee471-cicd-playground/actions/runs/47813717428) | 1.0.1 |
| [#2](https://github.com/ozeryilmaz0/ee471-cicd-playground/pull/2) | `feat: Readme file changed feature.` | [v1.1.0](https://github.com/ozeryilmaz0/ee471-cicd-playground/releases/tag/v1.1.0) | [✅](https://github.com/ozeryilmaz0/ee471-cicd-playground/actions/runs/47813839675) | [✅](https://github.com/ozeryilmaz0/ee471-cicd-playground/actions/runs/47813906171) | [✅](https://github.com/ozeryilmaz0/ee471-cicd-playground/actions/runs/47814062836) | 1.1.0 |
| [#3](https://github.com/ozeryilmaz0/ee471-cicd-playground/pull/3) | `BREAKING CHANGE: Readme file changed major.` | [v2.0.0](https://github.com/ozeryilmaz0/ee471-cicd-playground/releases/tag/v2.0.0) | [✅](https://github.com/ozeryilmaz0/ee471-cicd-playground/actions/runs/47814190281) | [✅](https://github.com/ozeryilmaz0/ee471-cicd-playground/actions/runs/47814251839) | [✅](https://github.com/ozeryilmaz0/ee471-cicd-playground/actions/runs/47814382330) | 2.0.0 |

¹ The first attempt computed 1.0.1 and pushed the release commit, but GitHub rejected the
tag push (`missing necessary objects`). The tag and release v1.0.1 were completed on that release
commit, the 15 s pause was added to `release.config.js` (`ci:` commit, no version bump) and the
run was re-run successfully. PRs #2 and #3 released without any manual step.

Initial push: [v1.0.0](https://github.com/ozeryilmaz0/ee471-cicd-playground/releases/tag/v1.0.0) from `feat: add Django backend from week 10`.
