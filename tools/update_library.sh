#!/usr/bin/env bash
set -euo pipefail
BRANCH="${1:-main}"
GEN=(counts-manifest.json collection/search-index.json collection/search.html collection/search.js collection/people-enhance.js)
GEN_GLOB="collection/search-entries-*.json"
out() { [ -n "${GITHUB_OUTPUT:-}" ] && echo "changed=$1" >> "$GITHUB_OUTPUT" || true; }
# 并行推送高峰（间隔 2-15s）短于一轮重算耗时时，固定 5 轮会被连续拒推
# 而误报失败（2026-12-12 13:38 PST，据提交时序推断，Actions 日志未逐字核）。改为：先等 main 安静
# （连续两次 fetch 间隔 8s 指向同一 commit）再重算；被拒则回到等待，
# 直到 12 分钟期限（workflow timeout 20 分钟内留出 Pages 构建步）。
# 生成脚本真错误仍由 set -e 立即失败，不被重试掩盖。
deadline=$(( $(date +%s) + 720 ))
attempt=0
while [ "$(date +%s)" -lt "$deadline" ]; do
  attempt=$((attempt + 1))
  git fetch --quiet origin "$BRANCH"
  before="$(git rev-parse "origin/$BRANCH")"
  sleep 8
  git fetch --quiet origin "$BRANCH"
  if [ "$before" != "$(git rev-parse "origin/$BRANCH")" ]; then
    echo "第 $attempt 轮：main 仍在被并行推送，等待安静。"
    continue
  fi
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
echo "FAIL 12分钟内 main 未安静或持续被拒" >&2; exit 1
