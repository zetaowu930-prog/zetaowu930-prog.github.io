/* 吴泽涛AI戏剧图书馆 · 各已开放栏目共用的馆级导航（同一份文件）。
   Shared library bar for every open section. Search goes to the one public
   index at /catalogue/ (library-index.js). Open sections only. */
(function () {
  var ST = [
    ['day-of-ai','Day of AI 双语课程','Day of AI Courses','/day-of-ai/'],
    ['ai-theatre','AI戏剧前沿研究','AI Theatre Research','/ai-theatre/'],
    ['chekhov','迈克尔·契诃夫','Michael Chekhov','/chekhov/'],
    ['stanislavski','斯坦尼斯拉夫斯基','Stanislavski','/stanislavski/'],
    ['meyerhold','梅耶荷德','Meyerhold','/meyerhold/'],
    ['vakhtangov','瓦赫坦戈夫','Vakhtangov','/vakhtangov/'],
    ['brecht','布莱希特','Brecht','/brecht/'],
    ['collection','全部已开放板块','All Open Sections','/collection/']];
  var here = (location.pathname.split('/').filter(Boolean)[0] || '');
  function isEn() {
    if (document.body && document.body.classList.contains('lang-en')) return true;
    if (document.body && document.body.classList.contains('lang-zh')) return false;
    return (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  }
  var css = document.createElement('style');
  css.textContent =
    '#wu-lib-bar{background:#14665c;color:#fff;font-family:"Noto Serif SC","Songti SC",Georgia,serif;padding:10px 18px 8px}' +
    '#wu-lib-bar a{color:#fff;text-decoration:none}#wu-lib-bar a:hover,#wu-lib-bar a:focus-visible{text-decoration:underline;text-underline-offset:3px}' +
    '#wu-lib-bar .wu-row{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;max-width:1180px;margin:0 auto}' +
    '#wu-lib-bar .wu-home{font-size:18px;font-weight:700;letter-spacing:.08em}' +
    '#wu-lib-bar .wu-cat{border:1px solid rgba(255,255,255,.75);border-radius:999px;padding:2px 14px;font-size:14.5px}' +
    '#wu-lib-bar form{display:flex;gap:6px;margin-left:auto}' +
    '#wu-lib-bar input{border:0;border-radius:999px;padding:5px 14px;font:inherit;font-size:14.5px;min-width:170px}' +
    '#wu-lib-bar button{border:1px solid rgba(255,255,255,.75);background:transparent;color:#fff;border-radius:999px;padding:3px 14px;font:inherit;font-size:14.5px;cursor:pointer}' +
    '#wu-lib-bar nav{display:flex;flex-wrap:wrap;gap:2px 16px;max-width:1180px;margin:5px auto 0;font-size:14.5px}' +
    '#wu-lib-bar nav a[aria-current]{font-weight:700;text-decoration:underline;text-underline-offset:3px}';
  document.head.appendChild(css);
  var bar = document.createElement('div'); bar.id = 'wu-lib-bar';
  document.body.insertBefore(bar, document.body.firstChild);
  function render() {
    var en = isEn(), L = en ? '?lang=en' : '';
    bar.innerHTML = '';
    var row = document.createElement('div'); row.className = 'wu-row';
    var home = document.createElement('a'); home.className = 'wu-home';
    home.href = '/' + L; home.textContent = en ? 'Zetao Wu AI Theatre Library' : '吴泽涛AI戏剧图书馆';
    var cat = document.createElement('a'); cat.className = 'wu-cat';
    cat.href = '/catalogue/' + L; cat.textContent = en ? 'Catalogue · People · Methods · Search' : '全馆目录 · 人物 · 方法 · 搜索';
    var form = document.createElement('form'); form.action = '/catalogue/'; form.method = 'get';
    if (en) { var h = document.createElement('input'); h.type = 'hidden'; h.name = 'lang'; h.value = 'en'; form.appendChild(h); }
    var input = document.createElement('input'); input.type = 'search'; input.name = 'q';
    input.placeholder = en ? 'Search open sections' : '搜已开放栏目';
    input.setAttribute('aria-label', input.placeholder);
    var btn = document.createElement('button'); btn.type = 'submit'; btn.textContent = en ? 'Search' : '搜索';
    form.appendChild(input); form.appendChild(btn);
    row.appendChild(home); row.appendChild(cat); row.appendChild(form); bar.appendChild(row);
    var nav = document.createElement('nav');
    nav.setAttribute('aria-label', en ? 'Open sections of the library' : '本馆已开放栏目');
    ST.forEach(function (s) {
      var a = document.createElement('a'); a.href = s[3]; a.textContent = en ? s[2] : s[1];
      if (s[0] === here) a.setAttribute('aria-current', 'page');
      nav.appendChild(a);
    });
    bar.appendChild(nav);
  }
  render();
  if (window.MutationObserver) {
    var last = isEn();
    new MutationObserver(function () { if (isEn() !== last) { last = isEn(); render(); } })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    new MutationObserver(function () { if (isEn() !== last) { last = isEn(); render(); } })
      .observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  /* 稳定锚点：方法框按页内次序编号，供全馆索引直达。 */
  document.querySelectorAll('.method-box').forEach(function (el, i) { if (!el.id) el.id = 'wu-method-' + (i + 1); });
  /* Day of AI 单元直达：/day-of-ai/?unit=<slug> 打开该单元。 */
  try {
    var unit = new URLSearchParams(location.search).get('unit');
    if (here === 'day-of-ai' && unit && /^[a-z0-9-]+$/.test(unit)) {
      var ut = 0, utimer = setInterval(function () {
        var b = document.querySelector('[data-open="' + unit + '"]');
        if (!b) { if (++ut > 40) clearInterval(utimer); return; }
        clearInterval(utimer); b.click();
      }, 250);
    }
  } catch (e) {}
  /* Day of AI 板块直达：/day-of-ai/?board=<research|family|news|hubs|games>[&news=<slug>][#条目锚点]。
     板块与条目都是该站已公开页上原有的按钮与锚点，这里只代读者点开并定位。 */
  try {
    var qp = new URLSearchParams(location.search), board = qp.get('board'), news = qp.get('news');
    if (board && /^[a-z]+$/.test(board)) {
      var tries = 0, timer = setInterval(function () {
        var b = document.querySelector('[data-board="' + board + '"]');
        if (!b) { if (++tries > 40) clearInterval(timer); return; }
        clearInterval(timer); b.click();
        setTimeout(function () {
          if (news) {
            var nb = document.querySelector('[data-news="' + news.replace(/"/g, '') + '"]');
            if (nb) { nb.click(); return; }
          }
          if (location.hash.length > 1) {
            var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
            if (el) el.scrollIntoView({ behavior: 'instant', block: 'center' });
          }
        }, 800);
      }, 250);
    }
  } catch (e) {}
  /* 动态渲染的条目锚点：载入后按 # 再定位一次。 */
  if (location.hash.length > 1) {
    var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) setTimeout(function () { target.scrollIntoView(); }, 60);
  }
})();
