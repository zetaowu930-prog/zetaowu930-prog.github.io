#!/usr/bin/env bash
set -euo pipefail
BRANCH="${1:-main}"
GEN=(counts-manifest.json collection/search-index.json collection/search.html collection/search.js collection/people-enhance.js)
GEN_GLOB="collection/search-entries-*.json"
out() { [ -n "${GITHUB_OUTPUT:-}" ] && echo "changed=$1" >> "$GITHUB_OUTPUT" || true; }
for attempt in 1 2 3 4 5; do
  git fetch --quiet origin "$BRANCH"
  git reset --hard --quiet "origin/$BRANCH"
  python3 tools/build_search_index.py --site . --out collection --stats-dir "${RUNNER_TEMP:-/tmp}/wu-search-stats"
  python3 tools/build_counts_manifest.py --root . --out counts-manifest.json
  git add -A -- "${GEN[@]}" "$GEN_GLOB"
  if git diff --cached --quiet; then echo "生成文件未变，不提交。"; out false; exit 0; fi
  while IFS= read -r f; do case " ${GEN[*]} " in *" $f "*) ;; *) case "$f" in collection/search-entries-*.json) ;; *) echo "FAIL staged $f" >&2; exit 1;; esac;; esac; done < <(git diff --cached --name-only)
  git commit --quiet -m "搜索索引与条数自动重算（实卡）"
  if git push --quiet origin "HEAD:$BRANCH"; then echo "第 $attempt 轮推送成功"; out true; exit 0; fi
  echo "第 $attempt 轮被拒，拉最新重算。"
done
echo "FAIL 5轮被拒" >&2; exit 1
