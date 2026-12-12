#!/usr/bin/env python3
"""吴泽涛AI戏剧图书馆：全馆搜索索引 + 人物互联生成器（纯标准库，离线）。

对任何一份站点快照重跑，不读旧搜索索引、不手做条目：

  python3 build_search_index.py --site <站点根> --out <输出目录> [--patch-people]

输出（部署时三件一起放进 collection/）：
  search-index.json   全部计数页实卡 + 人物/概念/机构名册 + 显式关系
  search.html         新搜索页（保留快照里已有的共同页框，只更新可查数）
  search.js / people-enhance.js
  stats.json / stats.md   实数与逐页表（供核对，可不部署）

条数口径与 frame/site_common.py 一致：有 <article> 按 article 实卡；
无 article 按 li[data-search]；退役/重定向页 0 条不进索引；目录、搜索页、
首页、Day of AI SPA 壳不计数（Day 的条目在 collection/t0.html）。
默认扫描 collection/** 与 ai-theatre/index.html——新栏目页只要落进
collection/ 就自动进来。副本里其余 html（大师站 SPA 等口径未定者）不猜、
不静默吞，逐页列进 stats 的 skipped；口径定版后用 --include 显式加入。

定位（不改并行队任何内容页）：
  1. 卡有唯一 id          -> 页#id
  2. 无 id 但卡内有指向馆内实卡的锚点链接（美国领域 li 即此型）-> 目标卡锚点
  3. 其余                  -> 浏览器原生文本片段 #:~:text=题名（不用改页、
                              不用注入 JS；老浏览器不支持时至少落到该页）
  4. 连题名都没有          -> 只到页，stats 里如实记 page-only

关系只认显式链接，绝不凭正文提及冒充：
  both   卡链到名册 且 名册列了这张卡
  card   只有卡 -> 名册      people 只有名册 -> 卡
  via    指针卡（领域 li）经它指向的人物卡连到名册
正文提及在人物视图里运行时现算、单独成节并标明「提及不等于确认关系」。
"""
import argparse
import collections
import datetime
import gzip
import html as H
import json
import re
import shutil
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, unquote, urljoin, urlsplit

HERE = Path(__file__).resolve().parent
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link",
        "meta", "param", "source", "track", "wbr"}
TYPE_ZH = {"person": "人物", "concept": "概念", "institution": "机构",
           "method": "方法", "publication": "出版物", "play": "剧本",
           "work": "作品", "production": "演出"}
DIRECTORIES = {"index.html", "collection/index.html", "catalogue/index.html"}
SPECIAL = {"collection/search.html": "搜索页本身", "day-of-ai/index.html": "SPA 壳，条目在 collection/t0.html"}


def norm(s):
    return re.sub(r"\s+", " ", s or "").strip()


class PageParser(HTMLParser):
    """DOM 口径实卡解析：script/style 里的字符串不算卡、不进正文。"""

    def __init__(self, src):
        super().__init__(convert_charrefs=True)
        self.title = ""
        self._in_title = False
        self._skip = 0
        self.stack = []
        self.articles, self.lis = [], []
        self.feed(src)
        self.close()

    def _cards(self):
        return [n["card"] for n in self.stack if n.get("card")]

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        if tag in ("script", "style"):
            self._skip += 1
        if tag == "title":
            self._in_title = True
        if tag in VOID:
            return
        node = {"tag": tag, "attrs": a, "capture": None}
        if tag == "article" or (tag == "li" and "data-search" in a):
            card = {"tag": tag, "attrs": a, "text": [], "heads": [], "links": [],
                    "tags": [], "related": [], "_last": ""}
            node["card"] = card
            (self.articles if tag == "article" else self.lis).append(card)
        cards = self._cards() + ([node["card"]] if node.get("card") else [])
        inner = cards[-1] if cards else None
        if inner is not None and not node.get("card"):
            cls = a.get("class", "")
            if tag == "a":
                node["capture"] = ("link", {"href": a.get("href", ""), "text": [],
                                            "before": inner["_last"],
                                            "relations": any(
                                                n["tag"] == "nav" and "relations" in n["attrs"].get("class", "")
                                                for n in self.stack)})
            elif tag in ("h1", "h2", "h3", "h4"):
                node["capture"] = ("head", {"tag": tag, "text": []})
            elif tag == "span" and ("tag" in cls.split() or "entry-type" in cls):
                node["capture"] = ("tag", {"text": []})
            elif tag == "p" and "related" in cls.split():
                node["capture"] = ("related", {"text": []})
            elif tag == "p" and "n" in cls.split():
                node["capture"] = ("note", {"text": []})
        self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        if tag not in VOID:
            self.handle_starttag(tag, attrs)
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if tag in ("script", "style"):
            self._skip = max(0, self._skip - 1)
        if tag == "title":
            self._in_title = False
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i]["tag"] == tag:
                nodes, self.stack = self.stack[i:], self.stack[:i]
                for n in nodes:
                    if n.get("capture"):
                        kind, cap = n["capture"]
                        cards = self._cards() or [x["card"] for x in nodes if x.get("card")]
                        if not cards:
                            continue
                        c = cards[-1]
                        txt = norm(" ".join(cap["text"]))
                        if kind == "link":
                            c["links"].append({"href": cap["href"], "text": txt,
                                               "before": cap["before"],
                                               "relations": cap["relations"]})
                        elif kind == "head" and txt:
                            c["heads"].append((cap["tag"], txt))
                        elif kind == "tag" and txt:
                            c["tags"].append(txt)
                        elif kind == "related" and txt:
                            c["related"].append(txt)
                        elif kind == "note" and txt:
                            c.setdefault("notes", []).append(txt)
                break

    def handle_data(self, d):
        if self._in_title:
            self.title += d
        if self._skip:
            return
        for n in self.stack:
            if n.get("card"):
                n["card"]["text"].append(d)
                if d.strip():
                    n["card"]["_last"] = d.strip()
            if n.get("capture"):
                n["capture"][1]["text"].append(d)


def resolve(page_rel, href):
    """馆内链接 -> (站点相对路径, 锚点)；外部/邮件/脚本链接 -> None。"""
    if not href or href.startswith(("mailto:", "tel:", "javascript:", "data:")):
        return None
    u = urlsplit(href)
    if u.scheme or u.netloc:
        return None
    path = unquote(urljoin("/" + page_rel, u.path)).lstrip("/") if u.path else page_rel
    if path == "" or path.endswith("/"):
        path += "index.html"
    return path, unquote(u.fragment)


def rel_url(frm_dir, to):
    f = [x for x in frm_dir.split("/") if x]
    t = to.split("/")
    while f and t and f[0] == t[0]:
        f, t = f[1:], t[1:]
    return "/".join([".."] * len(f) + t)


def page_name(rel, title):
    t = re.sub(r"\s*·\s*吴泽涛\s*AI\s*戏剧图书馆\s*$", "", norm(title))
    return t or rel


def card_title(card):
    for want in ("h3", "h2", "h4", "h1"):
        for tag, txt in card["heads"]:
            if tag == want:
                return txt
    for lk in card["links"]:
        if lk["text"]:
            return lk["text"]
    return norm(" ".join(card["text"]))[:80]


def relation_label(before):
    """nav.relations 里链接前的「涉及：/作者：/载于：」等。"""
    m = re.search(r"([^\s：:；;，,。]{1,8})[：:]\s*$", before or "")
    return m.group(1) if m else "涉及"


def aliases(name, entity_id):
    out = []
    def add(x):
        x = norm(x)
        if len(x) >= 2 and x.lower() not in [y.lower() for y in out]:
            out.append(x)
    add(name)
    # 「Abbie Mitchell 阿比·米切尔」拆成拉丁段与中文段；不拆姓（契诃夫会串人）
    m = re.match(r"^(.*?)\s+([\u3400-\u9fff][\u3400-\u9fff·—\-]*)$", name)
    if m and re.search(r"[A-Za-z]", m.group(1)):
        add(m.group(1)); add(m.group(2))
    add(re.sub(r"[（(].*?[）)]", "", name))
    # data-entity-id 里可读的拉丁 slug（person:michael-chekhov -> michael chekhov）
    slug = (entity_id or "").split(":")[-1]
    slug = re.sub(r"^(us|pico)-", "", slug)
    if re.fullmatch(r"[a-z][a-z]+(-[a-z]+)+", slug):
        add(slug.replace("-", " "))
    return out


def text_fragment(title):
    return "#:~:text=" + quote(title[:80], safe="")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--site", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--include", action="append", default=[],
                    help="显式加入的站点相对路径或 glob（可重复），如 chekhov/index.html")
    ap.add_argument("--patch-people", action="store_true",
                    help="把 people-enhance.js 的一行 script 幂等装进输出目录的 people.html 副本")
    ap.add_argument("--stats-dir", default=None, help="stats.json/md 落点（默认输出目录）")
    ap.add_argument("--strict", action="store_true", help="警告（断链等）也判失败")
    args = ap.parse_args()
    site, out = Path(args.site), Path(args.out)
    if not (site / "collection").is_dir():
        print(f"FAIL: {site}/collection 不存在", file=sys.stderr); return 2
    warnings, skipped = [], []

    included = set()
    for pat in args.include:
        hits = [p.relative_to(site).as_posix() for p in site.glob(pat) if p.is_file()]
        if not hits:
            warnings.append(f"--include {pat} 无命中")
        included.update(hits)

    parsed = {}
    for p in sorted(site.rglob("*.html")):
        rel = p.relative_to(site).as_posix()
        src = p.read_text(errors="ignore")
        parsed[rel] = {"src": src, "p": PageParser(src)}

    counted = {}   # rel -> {name, sel, cards}
    for rel, d in sorted(parsed.items()):
        p, src = d["p"], d["src"]
        in_scope = rel.startswith("collection/") or rel == "ai-theatre/index.html" or rel in included
        retired = bool(re.search(r'http-equiv=["\']?refresh', src, re.I)) or (
            not p.articles and not p.lis and (
                "已退役" in p.title or "location.replace" in src
                or re.search(r"location\.hash.*location\.", src, re.S)))
        if rel in DIRECTORIES:
            reason = "目录/首页，不计数"
        elif rel in SPECIAL and rel not in included:
            reason = SPECIAL[rel]
        elif not in_scope:
            reason = "默认范围外（口径未定不猜，--include 可加入）"
        elif retired:
            reason = "退役/重定向，0 条"
        elif not p.articles and not p.lis:
            reason = "0 卡工具页"
        else:
            reason = None
        if reason:
            skipped.append({"page": rel, "reason": reason,
                            "articles": len(p.articles), "lis": len(p.lis)})
            continue
        sel, cards = ("article", p.articles) if p.articles else ("li[data-search]", p.lis)
        counted[rel] = {"name": page_name(rel, p.title), "sel": sel, "cards": cards,
                        "ignored_lis": len(p.lis) if p.articles else 0}
        if counted[rel]["ignored_lis"]:
            warnings.append(f"{rel}: 按 article 计 {len(cards)}，另有 li[data-search] "
                            f"{counted[rel]['ignored_lis']} 个是页内目录、未重复计")

    # ---- 名册（people.html 的实体卡）与资料卡分开 ----
    people_rel = "collection/people.html"
    alias_file = HERE / "aliases.json"
    extra_aliases = json.loads(alias_file.read_text()) if alias_file.exists() else {}
    entities, ent_by_anchor = [], {}
    entry_cards = []          # (rel, card)
    for rel, d in counted.items():
        for c in d["cards"]:
            if rel == people_rel and c["attrs"].get("data-entity-id"):
                anchor = c["attrs"].get("id", "")
                name = card_title(c)
                ent = {"anchor": anchor, "name": name,
                       "type": c["attrs"].get("data-entity-type", ""),
                       "typeZh": TYPE_ZH.get(c["attrs"].get("data-entity-type", ""),
                                              c["attrs"].get("data-entity-type", "名称")),
                       "entityId": c["attrs"].get("data-entity-id", ""),
                       "aliases": list(dict.fromkeys(
                           aliases(name, c["attrs"].get("data-entity-id", ""))
                           + extra_aliases.get(c["attrs"].get("data-entity-id", ""), []))),
                       "_card": c}
                if anchor in ent_by_anchor:
                    warnings.append(f"people.html 实体锚点重复 {anchor}")
                ent_by_anchor[anchor] = len(entities)
                entities.append(ent)
            else:
                entry_cards.append((rel, c))

    pages = []
    page_idx = {}
    for rel, d in sorted(counted.items()):
        page_idx[rel] = len(pages)
        pages.append({"path": rel, "name": d["name"], "href": rel_url("collection", rel),
                      "sel": d["sel"], "cards": len(d["cards"])})

    # 卡键：(页, id) -> 条目序号；重复 id 记下，定位改文本片段
    id_counts = collections.Counter((rel, c["attrs"].get("id"))
                                    for rel, c in entry_cards if c["attrs"].get("id"))
    key_to_idx = {}
    for i, (rel, c) in enumerate(entry_cards):
        if c["attrs"].get("id"):
            key_to_idx.setdefault((rel, c["attrs"]["id"]), i)

    # ---- 显式关系：卡->名册、名册->卡 ----
    fwd = collections.defaultdict(dict)   # entry -> {ent: label}
    rev = collections.defaultdict(set)    # entry -> {ent}
    broken = []
    for i, (rel, c) in enumerate(entry_cards):
        for lk in c["links"]:
            x = resolve(rel, lk["href"])
            if x and x[0] == people_rel and x[1]:
                if x[1] in ent_by_anchor:
                    fwd[i][ent_by_anchor[x[1]]] = relation_label(lk["before"]) if lk["relations"] else "涉及"
                else:
                    broken.append(f"{rel} 卡 {c['attrs'].get('id','(无id)')} 链到不存在的名册锚点 {x[1]}")
    for ei, ent in enumerate(entities):
        for lk in ent["_card"]["links"]:
            x = resolve(people_rel, lk["href"])
            if x and x[1]:
                if x in key_to_idx:
                    rev[key_to_idx[x]].add(ei)
                elif x[0] in counted:
                    broken.append(f"people.html {ent['name']} 列的卡不存在 {x[0]}#{x[1]}")
    warnings += broken

    def target_entry(rel, c):
        """无 id 指针卡卡内指向馆内实卡的锚点。"""
        for lk in c["links"]:
            x = resolve(rel, lk["href"])
            if x and x[1] and x in key_to_idx:
                return key_to_idx[x], x
        return None, None

    entries = []
    for i, (rel, c) in enumerate(entry_cards):
        title = card_title(c)
        text = norm(" ".join(c["text"]))
        if title and text.startswith(title):
            text = text[len(title):].strip(" ·—-")
        cid = c["attrs"].get("id", "")
        tgt_i, tgt = (None, None)
        if cid and id_counts[(rel, cid)] == 1:
            loc, url = "anchor", f"{rel_url('collection', rel)}#{quote(cid, safe='')}"
        else:
            if cid:
                warnings.append(f"{rel} id 重复 {cid}，定位改文本片段")
            tgt_i, tgt = target_entry(rel, c) if not cid else (None, None)
            if tgt:
                loc = "target-anchor"
                url = f"{rel_url('collection', tgt[0])}#{quote(tgt[1], safe='')}"
            elif title:
                loc, url = "text-fragment", rel_url("collection", rel) + text_fragment(title)
            else:
                loc, url = "page-only", rel_url("collection", rel)
        rels = []
        for ei in sorted(set(fwd[i]) | rev[i]):
            d = "both" if ei in fwd[i] and ei in rev[i] else "card" if ei in fwd[i] else "people"
            rels.append({"e": ei, "label": fwd[i].get(ei, "名册列出"), "dir": d})
        if not rels and tgt_i is not None:
            for ei in sorted(set(fwd[tgt_i]) | rev[tgt_i]):
                rels.append({"e": ei, "label": "指向的人物卡", "dir": "via"})
        e = {"title": title, "page": page_idx[rel], "url": url, "loc": loc,
             "text": text, "rels": rels}
        if cid: e["id"] = cid
        if c["attrs"].get("data-ac-cat"): e["cat"] = c["attrs"]["data-ac-cat"]
        if c["attrs"].get("data-code"): e["code"] = c["attrs"]["data-code"]
        if c["attrs"].get("data-search"): e["kw"] = c["attrs"]["data-search"]
        if c["tags"]: e["tags"] = c["tags"]
        if c["related"]: e["relatedText"] = "；".join(c["related"])
        entries.append(e)

    # 实体：确认条目（显式任一向，含 via 另标）+ 同名专栏
    for ent in entities:
        ent["explicit"], ent["via"] = [], []
    for i, e in enumerate(entries):
        for r in e["rels"]:
            entities[r["e"]]["via" if r["dir"] == "via" else "explicit"].append(i)
    for ei, ent in enumerate(entities):
        col = [page_idx[r] for r, d in counted.items()
               if r != people_rel and d["name"] == ent["name"]]
        ent["column"] = col[0] if col else None
        # 栏目名提到他（如斯坦尼斯拉夫斯基书信索引）：只给栏目入口，不把整栏冒充关系
        ent["namedPages"] = [page_idx[r] for r, d in counted.items()
                             if r != people_rel and page_idx[r] != ent["column"]
                             and any(len(a) >= 3 and a.lower() in d["name"].lower()
                                     for a in ent["aliases"])]
        del ent["_card"]

    # ---- 实数 ----
    def bucket(e):
        dirs = {r["dir"] for r in e["rels"]}
        return ("both" if "both" in dirs else "single" if dirs & {"card", "people"}
                else "via" if "via" in dirs else "none")
    per_page = []
    for rel, d in sorted(counted.items()):
        es = [e for e in entries if pages[e["page"]]["path"] == rel]
        row = {"page": rel, "name": d["name"], "sel": d["sel"], "cards": len(d["cards"]),
               "entries": len(es),
               "entities": len(entities) if rel == people_rel else 0}
        for k in ("anchor", "target-anchor", "text-fragment", "page-only"):
            row[k] = sum(e["loc"] == k for e in es)
        for k in ("both", "single", "via", "none"):
            row[k] = sum(bucket(e) == k for e in es)
        row["relatedTextOnly"] = sum(bool(e.get("relatedText")) and bucket(e) == "none" for e in es)
        per_page.append(row)
    totals = {"countedPages": len(counted),
              "cards": sum(len(d["cards"]) for d in counted.values()),
              "entries": len(entries), "entities": len(entities),
              "searchable": len(entries) + len(entities),
              "loc": {k: sum(e["loc"] == k for e in entries)
                      for k in ("anchor", "target-anchor", "text-fragment", "page-only")},
              "links": {k: sum(bucket(e) == k for e in entries)
                        for k in ("both", "single", "via", "none")},
              "relatedTextOnly": sum(bool(e.get("relatedText")) and bucket(e) == "none"
                                     for e in entries),
              "entitiesWithExplicit": sum(bool(x["explicit"]) for x in entities),
              "brokenExplicitLinks": len(broken)}
    assert totals["cards"] == totals["searchable"], "实卡 != 进索引，拒绝出件"

    # 校验：条条可达（锚点型回源核 id 真在页里）
    errors = []
    ids_in_page = {rel: {c["attrs"].get("id") for c in d["cards"]} for rel, d in counted.items()}
    for e in entries:
        rel = pages[e["page"]]["path"]
        if e["loc"] == "anchor" and e.get("id") not in ids_in_page[rel]:
            errors.append(f"{rel} 锚点 {e.get('id')} 回源不存在")
        if e["loc"] == "target-anchor":
            frag = unquote(e["url"].split("#", 1)[1])
            if not any(frag in v for v in ids_in_page.values()):
                errors.append(f"{rel} 目标锚点 {frag} 回源不存在")
    if errors:
        print("\n".join("FAIL: " + x for x in errors[:20]), file=sys.stderr); return 2

    meta = {"generated": "",
            "urlBase": "collection/", "totals": totals,
            "note": "cards=计数页实卡总和（同一资料在多栏出现则多张卡）；关系只认显式链接"}
    out.mkdir(parents=True, exist_ok=True)
    # Entries are sharded so no generated file is too large for the
    # repository upload channel. Order is preserved exactly; search.js
    # concatenates entryFiles in manifest order.
    for stale in out.glob("search-entries-*.json"):
        stale.unlink()
    chunks, chunk, chunk_bytes = [], [], 2
    for entry in entries:
        encoded = json.dumps(entry, ensure_ascii=False, separators=(",", ":")).encode()
        if chunk and chunk_bytes + len(encoded) + 1 > 1_200_000:
            chunks.append(chunk); chunk, chunk_bytes = [], 2
        chunk.append(entry); chunk_bytes += len(encoded) + 1
    if chunk or not chunks:
        chunks.append(chunk)
    entry_files, entry_bytes = [], 0
    for i, part in enumerate(chunks, 1):
        name = f"search-entries-{i:02d}.json"
        data = json.dumps(part, ensure_ascii=False, separators=(",", ":")).encode()
        (out / name).write_bytes(data)
        entry_files.append(name); entry_bytes += len(data)
    index = {"meta": meta, "pages": pages, "entities": entities,
             "entryFiles": entry_files}
    blob = json.dumps(index, ensure_ascii=False, separators=(",", ":")).encode()
    (out / "search-index.json").write_bytes(blob)
    sizes = {"jsonBytes": len(blob) + entry_bytes,
             "manifestBytes": len(blob), "entryFiles": entry_files,
             "jsonGzipBytes": len(gzip.compress(blob, 9))}
    for js in ("search.js", "people-enhance.js"):
        shutil.copy2(HERE / js, out / js)
        sizes[js] = (out / js).stat().st_size

    # ---- search.html：保留快照共同页框，只更新可查数 ----
    frame = ""
    old = parsed.get("collection/search.html", {}).get("src", "")
    m = re.search(r"<!-- wu-frame:start -->.*?<!-- wu-frame:end -->", old, re.S)
    if m:
        frame = m.group(0)
        n = totals["searchable"]
        frame = re.sub(r'data-wu-frame-count="\d+"', f'data-wu-frame-count="{n}"', frame)
        frame = re.sub(r'(<span data-scount="total" data-wu-count-value>)[\d,]+(</span>)',
                       rf"\g<1>{n:,}\g<2>", frame)
    else:
        warnings.append("快照 search.html 无共同页框，新页用简易导航（页框队重装时须认 data-wu-search-total）")
        frame = '<p><a href="index.html">← 返回本馆目录</a></p>'
    tpl = (HERE / "search_template.html").read_text()
    page = (tpl.replace("{{FRAME}}", frame)
               .replace("{{TOTAL}}", f"{totals['searchable']:,}")
               .replace("{{TOTAL_RAW}}", str(totals["searchable"]))
               .replace("{{ENTRIES}}", f"{totals['entries']:,}")
               .replace("{{ENTITIES}}", f"{totals['entities']:,}"))
    (out / "search.html").write_text(page)
    sizes["search.html"] = len(page.encode())

    if args.patch_people and people_rel in parsed:
        src = parsed[people_rel]["src"]
        tag = '<script src="people-enhance.js" defer></script>'
        if "people-enhance.js" not in src:
            src = src.replace("</body>", tag + "</body>", 1) if "</body>" in src else src + tag
        (out / "people.html").write_text(src)

    stats = {"meta": meta, "sizes": sizes, "perPage": per_page,
             "skipped": skipped, "warnings": warnings}
    sdir = Path(args.stats_dir) if args.stats_dir else out
    sdir.mkdir(parents=True, exist_ok=True)
    (sdir / "stats.json").write_text(json.dumps(stats, ensure_ascii=False, indent=1))
    md = [f"# 搜索索引实数（{meta['generated']}，快照重跑即更新）", "",
          f"- 计数页 {totals['countedPages']}，实卡 {totals['cards']:,} = 资料卡 "
          f"{totals['entries']:,} + 名册 {totals['entities']:,}，进索引 {totals['searchable']:,}（条条有定位）",
          f"- 定位：{totals['loc']}；显式关系：{totals['links']}；"
          f"只有纯文本相关人物 {totals['relatedTextOnly']}；断链 {totals['brokenExplicitLinks']}",
          f"- 体积：{sizes}", ""]
    md += [f"- WARN: {w}" for w in warnings]
    md += ["", "| 页 | 栏目 | 实卡 | 资料卡 | 名册 | 锚点 | 目标锚点 | 文本片段 | 只到页 | 双向 | 单向 | 经指针 | 没连上 |",
           "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|"]
    for r in per_page:
        md.append(f"| {r['page']} | {r['name']} | {r['cards']} | {r['entries']} | {r['entities']} "
                  f"| {r['anchor']} | {r['target-anchor']} | {r['text-fragment']} | {r['page-only']} "
                  f"| {r['both']} | {r['single']} | {r['via']} | {r['none']} |")
    md += ["", "## 未进索引的页（逐页，含原因）", "",
           "| 页 | 原因 | article | li[data-search] |", "|---|---|---:|---:|"]
    md += [f"| {s['page']} | {s['reason']} | {s['articles']} | {s['lis']} |" for s in skipped]
    (sdir / "stats.md").write_text("\n".join(md) + "\n")
    print("\n".join(md[:6]))
    print(f"输出: {out}（警告 {len(warnings)} 条，见 stats.md）")
    return 2 if (args.strict and broken) else 0


if __name__ == "__main__":
    sys.exit(main())
