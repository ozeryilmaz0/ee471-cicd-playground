# OpenClaw Gateway image for the EE471 Week 12 agent.
# Based on the official image; adds the tools the agent needs to work on
# ee471-cicd-playground as a junior developer (git, gh, Python + Django deps,
# ruff, pre-commit, pytest).
FROM ghcr.io/openclaw/openclaw:latest

USER root

# GitHub CLI from the official apt repository + Python venv support + tzdata.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl gnupg git python3-venv python3-pip tzdata \
 && install -d -m 0755 /etc/apt/keyrings \
 && curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /etc/apt/keyrings/githubcli-archive-keyring.gpg \
 && chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg \
 && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" > /etc/apt/sources.list.d/github-cli.list \
 && apt-get update \
 && apt-get install -y --no-install-recommends gh \
 && rm -rf /var/lib/apt/lists/*

# Project Python environment (Django requirements + dev tools), owned by node.
COPY repo/requirements.txt /tmp/requirements.txt
RUN python3 -m venv /opt/venv \
 && /opt/venv/bin/pip install --no-cache-dir --upgrade pip \
 && /opt/venv/bin/pip install --no-cache-dir -r /tmp/requirements.txt ruff pre-commit pytest pytest-django \
 && chown -R node:node /opt/venv \
 && printf 'export PATH="/opt/venv/bin:$PATH"\n' > /etc/profile.d/10-venv.sh
# Agent exec runs commands in a login shell (sh -lc); /etc/profile resets PATH, so the
# venv is added back through /etc/profile.d.

ENV PATH="/opt/venv/bin:${PATH}" \
    TZ=Europe/Istanbul \
    PRE_COMMIT_HOME=/home/node/.cache/pre-commit

USER node

# Git identity for agent commits; gh provides git credentials from GH_TOKEN (env_file).
RUN git config --global user.name "ee471-junior-agent" \
 && git config --global user.email "ee471-junior-agent@users.noreply.github.com" \
 && git config --global init.defaultBranch main \
 && git config --global --add safe.directory /workspace/ee471-cicd-playground \
 && git config --global credential.https://github.com.helper "" \
 && git config --global --add credential.https://github.com.helper "!/usr/bin/gh auth git-credential"

# Pre-install the pre-commit hook environments (ruff) so the first run is fast.
COPY --chown=node:node repo/.pre-commit-config.yaml /tmp/pc/.pre-commit-config.yaml
RUN cd /tmp/pc && git init -q && pre-commit install-hooks && rm -rf /tmp/pc/.git
