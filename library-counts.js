/* 吴泽涛AI戏剧图书馆 · 条数自动更新（只读 counts-manifest.json，只换数字）。
   manifest 由 GitHub Actions 在每次内容 push 后按实卡重算（tools/build_counts_manifest.py）。
   本文件不建元素、不加样式、不改布局：只把已有条数元素文字里的第一个数字换成 manifest 的数，
   「共 / 条」等原字样与原样式原样保留。manifest 取不到/读不懂/页不在表里 -> 什么都不动，
   页上原数照常显示，绝不空白。 */
(function () {
  var script = document.currentScript;
  if (!script || !script.src || !window.fetch) return;
  var root = new URL('.', script.src);            /* 本文件在站根，站根即其目录 */
  var manifestUrl = new URL('counts-manifest.json', root);

  function relOf(url) {                            /* URL -> 站内相对路径 */
    var p = decodeURIComponent(url.pathname);
    var base = decodeURIComponent(root.pathname);
    if (p.indexOf(base) === 0) p = p.slice(base.length);
    else p = p.replace(/^\//, '');
    if (p === '' || /\/$/.test(p)) p += 'index.html';
    return p;
  }
  function setNum(el, n) {                         /* 只换第一个数字，其余文字不动 */
    if (!el || typeof n !== 'number' || !isFinite(n)) return;
    var t = el.textContent || '';
    if (!/\d/.test(t)) return;
    el.textContent = t.replace(/\d[\d,]*/, n.toLocaleString('en-US'));
  }
  function all(sel) { return [].slice.call(document.querySelectorAll(sel)); }

  function apply(m) {
    if (!m || !m.pages) return;
    var aliases = m.aliases || {};
    function countOf(rel) {
      rel = aliases[rel] || rel;
      var d = m.pages[rel];
      return d && typeof d.count === 'number' ? d.count : null;
    }
    function targetOf(href) {
      try { return relOf(new URL(href, location.href)); } catch (e) { return null; }
    }

    /* 本页是谁：页框 data-wu-page 为准，没有才认地址 */
    var frame = document.querySelector('[data-wu-frame][data-wu-page]');
    var here = frame ? frame.getAttribute('data-wu-page') : relOf(new URL(location.href));
    var mine = m.pages[here];

    /* 1. 页框条数（计数页/Day 壳/目录栏目数/搜索可查/退役 0 同一处） */
    if (frame && mine && typeof mine.count === 'number') {
      setNum(frame.querySelector('[data-wu-count-value]'), mine.count);
      frame.setAttribute('data-wu-frame-count', String(mine.count));
    }
    /* 2. 本页总数旧标记：页首大字、data-ac="total"、AI 页 data-total-count。
          只认计数页——Day 壳与目录页的同类元素不是本页实卡，不碰。 */
    if (mine && mine.kind === 'counted') {
      all('[data-wu-header-count],[data-ac="total"],[data-total-count]')
        .forEach(function (el) { setNum(el, mine.count); });
    }
    /* 3. 入口徽标：data-wu-count-for 明示目标；旧 data-ac-fetch / data-wu-fetch
          按其链接目标匹配（相对地址、day-of-ai->t0 别名都在 countOf 里归一） */
    all('[data-wu-count-for],[data-ac-fetch],[data-wu-fetch]').forEach(function (el) {
      var rel = el.getAttribute('data-wu-count-for')
        || targetOf(el.getAttribute('data-ac-fetch') || el.getAttribute('data-wu-fetch'));
      if (rel) setNum(el, countOf(rel));
    });
    /* 4. 板块合计（新板块用）：<span data-wu-count-sum="collection/t9-3-1.html collection/t9-3-2.html">共 0 条</span>
          任一页不在表里就整条不动，不报半截合计 */
    all('[data-wu-count-sum]').forEach(function (el) {
      var parts = (el.getAttribute('data-wu-count-sum') || '').split(/\s+/).filter(Boolean);
      var sum = 0, ok = parts.length > 0;
      parts.forEach(function (r) { var n = countOf(r); if (n === null) ok = false; else sum += n; });
      if (ok) setNum(el, sum);
    });
    /* 5. 搜索五数（total/col/let/am/e，来自生成索引实际长度） */
    if (m.search) all('[data-scount]').forEach(function (el) {
      setNum(el, m.search[el.getAttribute('data-scount')]);
    });
    /* 6. 无标记的旧徽标兜底：紧跟站内链接、文字恰为「共 N 条」的叶子 span，
          按链接目标匹配。已有标记的上面已处理，这里跳过；正文里别的数字一概不碰。 */
    all('span').forEach(function (el) {
      if (el.children.length || el.hasAttribute('data-wu-count-for')
          || el.hasAttribute('data-ac-fetch') || el.hasAttribute('data-wu-count-sum')) return;
      var t = (el.textContent || '').trim();
      if (!/^共\s*\d[\d,]*\s*条$/.test(t)) return;
      var a = el.previousElementSibling;
      if (!a || a.tagName !== 'A' || !a.getAttribute('href')) return;
      var rel = targetOf(a.getAttribute('href'));
      var d = rel && m.pages[aliases[rel] || rel];
      if (d && d.kind === 'counted') setNum(el, d.count);
    });
  }

  var ready = document.readyState === 'loading'
    ? new Promise(function (r) { document.addEventListener('DOMContentLoaded', r); })
    : Promise.resolve();
  /* no-cache：向服务器再验证，免得 CDN 把旧 manifest 喂回来；失败静默保留原数 */
  Promise.all([
    fetch(manifestUrl, { credentials: 'same-origin', cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); }),
    ready
  ]).then(function (v) { apply(v[0]); }).catch(function () {});
})();
