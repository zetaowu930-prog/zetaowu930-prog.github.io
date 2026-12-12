/* 吴泽涛AI戏剧图书馆 · 各栏目共用的馆级导航，Day of AI双语课程 + 九大类 + 人物与搜索（同一份文件）。
   Shared library bar for every open section. Search goes to /collection/search.html. Open sections only. */
(function () {
  var ST = [
    [
        "day-of-ai",
        "Day of AI双语课程",
        "Day of AI Courses",
        "/collection/t0.html"
    ],
    [
        "collection",
        "AI戏剧前沿研究",
        "Frontier AI Theatre Research",
        "/collection/index.html#ai"
    ],
    [
        "collection",
        "迈克尔·契诃夫｜康斯坦丁·斯坦尼斯拉夫斯基｜弗谢沃洛德·梅耶荷德｜叶夫根尼·瓦赫坦戈夫｜贝托尔特·布莱希特",
        "Michael Chekhov｜Konstantin Stanislavski｜Vsevolod Meyerhold｜Yevgeny Vakhtangov｜Bertolt Brecht",
        "/collection/index.html#five"
    ],
    [
        "collection",
        "戏剧辞书",
        "Theatre Dictionaries",
        "/collection/index.html#dict"
    ],
    [
        "collection",
        "训练",
        "Training",
        "/collection/index.html#training"
    ],
    [
        "collection",
        "世界各地的戏剧",
        "Theatre Around the World",
        "/collection/index.html#world"
    ],
    [
        "collection",
        "戏曲、偶剧、舞蹈与歌剧",
        "Forms of Performance",
        "/collection/index.html#forms"
    ],
    [
        "collection",
        "舞台美术与演出",
        "Stagecraft and Performance",
        "/collection/index.html#stage"
    ],
    [
        "collection",
        "儿童教育与戏剧治疗",
        "Education and Therapy",
        "/collection/index.html#edu"
    ],
    [
        "collection",
        "人物 A–Z、概念与机构",
        "People A–Z, Concepts and Institutions",
        "/collection/people.html"
    ],
    [
        "collection",
        "搜索与筛选",
        "Search and Filters",
        "/collection/search.html"
    ]
];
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
    '#wu-lib-bar .wu-home{font-size:18px;font-weight:600;letter-spacing:.08em}' +
    '#wu-lib-bar .wu-cat{border:1px solid rgba(255,255,255,.75);border-radius:999px;padding:2px 14px;font-size:14.5px}' +
    '#wu-lib-bar form{display:flex;gap:6px;margin-left:auto}' +
    '#wu-lib-bar input{border:0;border-radius:999px;padding:5px 14px;font:inherit;font-size:14.5px;min-width:170px}' +
    '#wu-lib-bar button{border:1px solid rgba(255,255,255,.75);background:transparent;color:#fff;border-radius:999px;padding:3px 14px;font:inherit;font-size:14.5px;cursor:pointer}' +
    '#wu-lib-bar nav{display:flex;flex-wrap:wrap;gap:3px 18px;max-width:1180px;margin:7px auto 0;font-size:14.5px;line-height:1.55}' +
    '#wu-lib-bar nav a{white-space:nowrap;font-weight:400}#wu-lib-bar nav a[aria-current]{font-weight:400}';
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
    cat.href = '/collection/'; cat.textContent = en ? 'Collection · People · Search' : '本馆目录 · 人物 · 搜索';
    var form = document.createElement('form'); form.action = '/collection/search.html'; form.method = 'get';
    if (en) { var h = document.createElement('input'); h.type = 'hidden'; h.name = 'lang'; h.value = 'en'; form.appendChild(h); }
    var input = document.createElement('input'); input.type = 'search'; input.name = 'q';
    input.placeholder = en ? 'Search this catalogue' : '搜索本目录';
    input.setAttribute('aria-label', input.placeholder);
    var btn = document.createElement('button'); btn.type = 'submit'; btn.textContent = en ? 'Search' : '搜索';
    form.appendChild(input); form.appendChild(btn);
    row.appendChild(home); row.appendChild(cat); row.appendChild(form); bar.appendChild(row);
    var nav = document.createElement('nav');
    nav.setAttribute('aria-label', en ? 'Library sections' : '本馆栏目');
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
/* 追加到现有 library-nav.js 末尾（116 页已引用它，不逐页改 HTML）。
   按 library-nav.js 自己的地址找站根，镜像/子路径也对。 */
(function () {
  var me = document.currentScript;
  if (!me || !me.src) return;
  var s = document.createElement('script');
  s.src = new URL('library-counts.js', me.src).href;
  document.head.appendChild(s);
})();
(function(){if(/\/collection\/people\.html$/.test(location.pathname)){var s=document.createElement('script');s.src='people-enhance.js';s.defer=true;document.head.appendChild(s);}})();
(function(){var c=document.createElement('style');c.textContent='span[data-wu-count-for],span[data-wu-count-sum]{display:inline-block!important;background:#eef3f1!important;color:#14665c!important;font-size:14px!important;font-weight:600!important;line-height:1.5!important;padding:0 8px!important;border-radius:999px!important;margin:2px 2px!important;vertical-align:middle!important;white-space:nowrap!important}.wu-quick{display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;line-height:1.8}';document.head.appendChild(c);})();

(function(){function run(){var hs=[].slice.call(document.querySelectorAll('h2'));if(!hs.length||!document.querySelector('article'))return;
var all=[].slice.call(document.querySelectorAll('h2,article'));
hs.forEach(function(h,i){if(h.querySelector('.wu-section-count')||/[0-9,]+\s*(条|封|个)/.test(h.textContent))return;
var s=all.indexOf(h),n=0;for(var j=s+1;j<all.length;j++){if(all[j].tagName==='H2')break;n++}
var sp=document.createElement('span');sp.className='wu-section-count';
sp.style.cssText='font-size:14px;color:#14665c;background:#eef3f1;border-radius:999px;padding:0 8px;margin-left:10px;font-weight:600;white-space:nowrap';
if(/书信索引/.test(h.textContent)&&/t1-1-1/.test(location.pathname)){sp.setAttribute('data-wu-count-for','collection/stanislavski-letters.html');sp.textContent='共 887 封';}
else if(n>0){sp.textContent='共 '+n.toLocaleString('en-US')+' 条';}
else return;h.appendChild(sp);});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();})();
