#!/usr/bin/env python3
"""吴泽涛AI戏剧图书馆 · 条数 manifest 生成器（纯标准库，零网络）。

口径正本 = 2026-12-12 frame/site_common.py + fix_counts.py 的解析器，
此处自包含复制（仓里没有那两个文件），改口径必须三处同改：
- 卡片页 = 真实 <article> 实卡（HTMLParser，脚本字符串不计，与浏览器
  querySelectorAll("article") 一致）；无 article 的页（美国 11 领域页）
  按 li[data-search]；america-people 因此认 article 卡，不认页内 li。
- day-of-ai/ 是 SPA 壳，条数认 collection/t0.html。
- collection/search.html 条数 = 搜索索引实际长度：优先
  collection/search-index.json（C 路生成索引，接口见 read_search_index），
  没有才读页内 const D / const E。索引文件在但读不懂 -> 直接失败，
  绝不静默退回旧内嵌数据冒充新数。
- 退役页 0；目录页（collection/index.html、catalogue/index.html）只报
  本页实际连到的计数栏目数（各页有重叠，相加必假，不编全馆总数）；
  根首页不报数。
- 范围：index.html、collection/**、ai-theatre/index.html、
  day-of-ai/index.html、catalogue/index.html。仓里其他目录（大师站等）
  有各自计数与壳结构，本生成器不猜、不数、不报错——它们在现页上也没有
  条数徽标要更新；哪天要纳入，先定口径再扩 SCOPED。

输出确定性：不写时间戳、不写 commit sha，内容条数没变则文件逐字节
不变，Actions 就不会产生空提交。

用法: python3 tools/build_counts_manifest.py [--root .] [--out counts-manifest.json]
"""
import argparse
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

ALIAS = {"day-of-ai/index.html": "collection/t0.html"}
DIRECTORIES = ("collection/index.html", "catalogue/index.html")
REQUIRED = ("index.html", "collection/index.html",
            "collection/search.html", "collection/t0.html")


def scoped(rel):
    return (rel in ("index.html", "ai-theatre/index.html",
                    "day-of-ai/index.html", "catalogue/index.html")
            or rel.startswith("collection/"))


class Page(HTMLParser):
    """与 fix_counts.py 同一解析口径，只取数卡与链接所需。"""

    def __init__(self, src):
        super().__init__(convert_charrefs=False)
        self.articles = self.lis = 0
        self.hrefs, self.title, self._title = [], "", False
        self.feed(src)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "article":
            self.articles += 1
        elif tag == "li" and "data-search" in a:
            self.lis += 1
        elif tag == "title":
            self._title = True
        elif tag == "a" and a.get("href"):
            self.hrefs.append(a["href"])

    def handle_endtag(self, tag):
        if tag == "title":
            self._title = False

    def handle_data(self, d):
        if self._title:
            self.title += d


def resolve(page_rel, href):
    """href -> 站内相对路径，或 None（外部/锚点/带查询或片段）。同 fix_counts。"""
    if not href or href.startswith(("#", "mailto:", "tel:", "javascript:", "data:")):
        return None
    u = urlsplit(href)
    if u.scheme or u.netloc or u.query or u.fragment:
        return None
    p = unquote(urljoin("/" + page_rel, u.path)).lstrip("/")
    if p == "" or p.endswith("/"):
        p += "index.html"
    return p


def _breakdown(items, entities):
    """let/am 按条目指向的页认（同 search.html 页内 JS：x[9] 前缀）。"""
    def where(x):
        if isinstance(x, list) and len(x) > 9:
            return str(x[9])
        if isinstance(x, dict):
            return str(x.get("url") or x.get("page") or x.get("href") or "")
        return ""
    let = sum("stanislavski-letters" in where(x) for x in items)
    am = sum("america-people" in where(x) for x in items)
    return {"total": len(items), "col": len(items) - let - am,
            "let": let, "am": am, "e": len(entities)}


def read_search_index(path):
    """C 路接口 collection/search-index.json，认以下形状（优先序即此序）：

    1. {"counts": {"total":N,"col":N,"let":N,"am":N,"e":N}, ...}  明示五数
    2. {"items": [...], "entities": [...]}   （也认 "D"/"E"、"entries"）
    3. [...]                                   只有条目，e=0
    条目为数组时第 10 项（x[9]）或为对象时 url/page/href 指出处页，
    据此分 let/am/col。读不懂就抛错，不退回旧数。
    """
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, dict) and isinstance((data.get("meta") or {}).get("totals"), dict):
        entries=data.get("entries")
        if entries is None:
            entries=[]
            for name in data.get("entryFiles") or []:
                entries.extend(json.loads((path.parent/name).read_text(encoding="utf-8")))
        b=_breakdown(entries, data.get("entities") or [])
        b["total"]=int(data["meta"]["totals"]["searchable"]); return b
    if isinstance(data, dict) and isinstance(data.get("counts"), dict):
        c = data["counts"]
        return {k: int(c[k]) for k in ("total", "col", "let", "am", "e")}
    if isinstance(data, list):
        return _breakdown(data, [])
    if isinstance(data, dict):
        items = next((data[k] for k in ("items", "entries", "D")
                      if isinstance(data.get(k), list)), None)
        if items is not None:
            ents = next((data[k] for k in ("entities", "E")
                         if isinstance(data.get(k), list)), [])
            return _breakdown(items, ents)
    raise ValueError(f"{path}: 形状不在约定接口内（见 build_counts_manifest.py "
                     "read_search_index），拒绝退回旧内嵌索引")


def search_counts(root, search_src):
    idx = root / "collection" / "search-index.json"
    if idx.is_file():
        return read_search_index(idx), "collection/search-index.json"
    out = {}
    for name in ("D", "E"):
        i = search_src.find(f"const {name}=")
        if i < 0:
            raise ValueError(f"collection/search.html: 找不到 const {name}，"
                             "也没有 search-index.json")
        out[name], _ = json.JSONDecoder().raw_decode(
            search_src[i + len(f"const {name}="):])
    return _breakdown(out["D"], out["E"]), "collection/search.html const D/E"


def build(root):
    root = Path(root)
    pages = {}
    for p in sorted(root.rglob("*.html")):
        rel = p.relative_to(root).as_posix()
        if not scoped(rel) or ".github/" in rel:
            continue
        src = p.read_text(encoding="utf-8", errors="ignore")
        if "<html" not in src[:2000].lower():
            raise ValueError(f"{rel}: 不是 HTML（占位/残件？），拒绝出 manifest")
        pages[rel] = {"src": src, "p": Page(src)}
    for need in REQUIRED:
        if need not in pages:
            raise ValueError(f"缺必需页 {need}")

    search, search_from = search_counts(root, pages["collection/search.html"]["src"])
    for rel, d in pages.items():
        p, src = d["p"], d["src"]
        retired = bool(re.search(r'http-equiv=["\']?refresh', src, re.I)) or (
            p.articles == 0 and p.lis == 0 and (
                "已退役" in p.title or "location.replace" in src
                or re.search(r"location\.hash.*location\.", src, re.S)))
        if rel == "index.html":
            d["kind"], d["count"] = "home", None
        elif rel in DIRECTORIES:
            d["kind"], d["count"] = "directory", None
        elif rel == "day-of-ai/index.html":
            d["kind"], d["count"] = "spa", None
        elif rel == "collection/search.html":
            d["kind"], d["count"] = "search", search["total"]
        elif retired:
            d["kind"], d["count"] = "retired", 0
        elif p.articles:
            d["kind"], d["sel"], d["count"] = "counted", "article", p.articles
        elif p.lis:
            d["kind"], d["sel"], d["count"] = "counted", "li[data-search]", p.lis
        else:
            d["kind"], d["count"] = "tool0", 0

    if "day-of-ai/index.html" in pages:
        pages["day-of-ai/index.html"]["count"] = pages["collection/t0.html"]["count"]
    counted = {r for r, d in pages.items() if d["kind"] == "counted"}
    for rel, d in pages.items():
        if d["kind"] == "directory":
            targets = set()
            for href in d["p"].hrefs:
                t = resolve(rel, href)
                t = ALIAS.get(t, t)
                if t in counted:
                    targets.add(t)
            d["count"] = len(targets)

    return {
        "version": 1,
        "note": "自动生成，勿手改：tools/build_counts_manifest.py（口径见其 docstring）",
        "aliases": ALIAS,
        "search": search,
        "search_from": search_from,
        "pages": {rel: {k: d[k] for k in ("kind", "count", "sel") if k in d}
                  for rel, d in sorted(pages.items())},
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    ap.add_argument("--out", default="counts-manifest.json")
    args = ap.parse_args()
    m = build(args.root)
    Path(args.out).write_text(
        json.dumps(m, ensure_ascii=False, indent=1, sort_keys=False) + "\n",
        encoding="utf-8")
    n = sum(d["kind"] == "counted" for d in m["pages"].values())
    print(f"{args.out}: {len(m['pages'])} 页（计数页 {n}），"
          f"搜索可查 {m['search']['total']:,}（{m['search_from']}），"
          f"Day/t0 {m['pages']['collection/t0.html']['count']:,}，"
          f"目录栏目 {m['pages']['collection/index.html']['count']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
