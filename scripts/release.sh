#!/bin/bash
# One command per small update: check, commit, merge through a PR (deploys), tag the next minor release.
# Usage (from a work branch): scripts/release.sh "What changed"
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
msg="${1:?usage: scripts/release.sh \"what changed\"}"
branch=$(git branch --show-current)
[ "$branch" != "main" ] || { echo "Run this from a work branch, not main."; exit 1; }

npm run check
git add -A
if ! git diff --cached --quiet; then
  git commit -q -m "$msg

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
fi
git push -q -u origin "$branch"

pr=$(gh pr create --base main --head "$branch" --title "$msg" --body "$msg

🤖 Generated with [Claude Code](https://claude.com/claude-code)" | tail -1)
gh pr merge "$pr" --merge
git fetch -q origin main --tags
sha=$(git rev-parse origin/main)

last=$(git tag --list 'v1.*' --sort=-v:refname | head -1)
minor=$(echo "${last:-v1.0.0}" | cut -d. -f2)
next="v1.$((minor + 1)).0"
gh release create "$next" --target "$sha" --title "$next" --notes "$msg"

git switch -q main && git pull -q --ff-only origin main
git switch -q -c "next-$(date +%m%d-%H%M%S)"
echo "Released $next (deploying to Pages)."
