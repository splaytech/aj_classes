#!/usr/bin/env bash
# Runs the public website suite inside the same Linux image CI uses, so screenshots match CI.
#   e2e/public/support/linux.sh                              check
#   e2e/public/support/linux.sh --update-snapshots=changed   rewrite changed baselines
# The first run downloads the image (about 1 GB). The checkout is copied in, without
# node_modules or local env files; only the baselines are copied back.
set -euo pipefail

root="$(cd "$(dirname "$0")/../../.." && pwd)"
# Keep the version in step with @playwright/test in e2e/package.json and with ci.yml.
image="mcr.microsoft.com/playwright:v1.64.0-noble"

docker run --rm --init --ipc=host --platform linux/amd64 \
  -v "$root":/repo:ro -v "$root/e2e/public":/baselines \
  -e CI=true "$image" bash -c '
    set -euo pipefail
    mkdir /work
    tar -C /repo --exclude=node_modules --exclude=.git --exclude=build \
      --exclude=.env.local --exclude=".env.*.local" --exclude=.env -cf - . | tar -C /work -xf -
    cd /work
    npm install -g --silent pnpm@11.1.2
    pnpm install --frozen-lockfile --reporter=silent
    status=0
    pnpm --filter aj-classes-e2e exec playwright test -c playwright.public.config.ts "$@" || status=$?
    for folder in __screenshots__ __snapshots__; do
      if [ -d "e2e/public/$folder" ]; then cp -R "e2e/public/$folder" /baselines/; fi
    done
    exit $status
  ' linux "$@"
