/* 吴泽涛AI戏剧图书馆 · 各栏目共用的馆级导航，全部板块平铺直达（同一份文件）。
   Shared library bar for every open section. Search goes to the one public
   index at /catalogue/ (library-index.js). Open sections only. */
(function () {
  var ST = [
    ['day-of-ai','Day of AI 双语课程','Day of AI Courses','/day-of-ai/'],
    ['ai-theatre','AI戏剧前沿研究','AI Theatre Research','/ai-theatre/'],
    ['chekhov','迈克尔·契诃夫（专藏）','Michael Chekhov (Collection)','/chekhov/'],
    ['stanislavski','斯坦尼斯拉夫斯基（专藏）','Stanislavski (Collection)','/stanislavski/'],
    ['meyerhold','梅耶荷德（专藏）','Meyerhold (Collection)','/meyerhold/'],
    ['vakhtangov','瓦赫坦戈夫（专藏）','Vakhtangov (Collection)','/vakhtangov/'],
    ['brecht','布莱希特（专藏）','Brecht (Collection)','/brecht/'],
    ['collection',"Day of AI（资料）","Day of AI（资料）",'/collection/d01.html'],
    ['collection',"迈克尔·契诃夫（资料）","迈克尔·契诃夫（资料）",'/collection/d02.html'],
    ['collection',"斯坦尼斯拉夫斯基（资料）","斯坦尼斯拉夫斯基（资料）",'/collection/d03.html'],
    ['collection',"梅耶荷德（资料）","梅耶荷德（资料）",'/collection/d04.html'],
    ['collection',"瓦赫坦戈夫（资料）","瓦赫坦戈夫（资料）",'/collection/d05.html'],
    ['collection',"布莱希特（资料）","布莱希特（资料）",'/collection/d06.html'],
    ['collection',"中国","中国",'/collection/d07.html'],
    ['collection',"亚洲","亚洲",'/collection/d08.html'],
    ['collection',"俄罗斯","俄罗斯",'/collection/d09.html'],
    ['collection',"欧洲","欧洲",'/collection/d10.html'],
    ['collection',"美洲","美洲",'/collection/d11.html'],
    ['collection',"大洋洲","大洋洲",'/collection/d12.html'],
    ['collection',"美国表演与导演方法","美国表演与导演方法",'/collection/d13.html'],
    ['collection',"身体训练","身体训练",'/collection/d14.html'],
    ['collection',"表演神经科学与认知戏剧学","表演神经科学与认知戏剧学",'/collection/d15.html'],
    ['collection',"偶剧","偶剧",'/collection/d16.html'],
    ['collection',"戏曲","戏曲",'/collection/d17.html'],
    ['collection',"亚洲传统戏剧","亚洲传统戏剧",'/collection/d18.html'],
    ['collection',"面具与哑剧","面具与哑剧",'/collection/d19.html'],
    ['collection',"舞台美术与表演设计","舞台美术与表演设计",'/collection/d20.html'],
    ['collection',"儿童戏剧教育","儿童戏剧教育",'/collection/d21.html'],
    ['collection',"戏剧治疗、心理剧与剧场干预","戏剧治疗、心理剧与剧场干预",'/collection/d22.html'],
    ['collection',"与戏剧相连的学科","与戏剧相连的学科",'/collection/d23.html'],
    ['collection',"人工智能时代的戏剧","人工智能时代的戏剧",'/collection/d24.html'],
    ['collection',"戏剧词典","戏剧词典",'/collection/d25.html'],
    ['collection',"戏剧期刊与整刊目录","戏剧期刊与整刊目录",'/collection/c26.html'],
    ['collection',"视听目录","视听目录",'/collection/c27.html'],
    ['collection',"制作、演出事件与场所记录","制作、演出事件与场所记录",'/collection/c28.html'],
    ['collection',"训练院校、项目与教材","训练院校、项目与教材",'/collection/c29.html'],
    ['collection',"儿童、偶剧、治疗与跨学科","儿童、偶剧、治疗与跨学科",'/collection/c30.html'],
    ['collection',"档案、博物馆与图像","档案、博物馆与图像",'/collection/c31.html'],
    ['collection',"戏剧史、古典戏剧与古代剧场","戏剧史、古典戏剧与古代剧场",'/collection/c32.html'],
    ['collection',"剧本与剧本文献","剧本与剧本文献",'/collection/c33.html'],
    ['collection',"各国与地区戏剧","各国与地区戏剧",'/collection/c34.html'],
    ['collection',"戏剧词典、百科与参考工具","戏剧词典、百科与参考工具",'/collection/c35.html'],
    ['collection',"表演与导演大师","表演与导演大师",'/collection/c36.html'],
    ['collection',"人工智能时代的戏剧（目录）","人工智能时代的戏剧（目录）",'/collection/c37.html'],
    ['collection',"机构仓储与开放研究","机构仓储与开放研究",'/collection/c38.html'],
    ['collection',"国家图书馆与联合目录","国家图书馆与联合目录",'/collection/c39.html'],
    ['collection',"舞蹈与舞剧","舞蹈与舞剧",'/collection/d40.html'],
    ['collection',"歌剧与音乐戏剧","歌剧与音乐戏剧",'/collection/d41.html'],
    ['collection',"戏剧、戏剧观与审美原则","戏剧、戏剧观与审美原则",'/collection/d42.html'],
    ['collection',"戏剧考古","戏剧考古",'/collection/d43.html'],
    ['collection',"新名词的多维看法","新名词的多维看法",'/collection/d44.html'],
    ['collection',"声音训练","声音训练",'/collection/d45.html'],
    ['collection',"流派与运动","流派与运动",'/collection/d46.html'],
    ['collection',"搜索馆内资料","搜索馆内资料",'/collection/search.html']];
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
    '#wu-lib-bar nav{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:3px 14px;max-width:1180px;margin:7px auto 0;font-size:14.5px;line-height:1.55}' +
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
    input.placeholder = en ? 'Search the library' : '搜索图书馆';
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
