/* 吴泽涛AI戏剧图书馆 · 全馆搜索与人物互联（数据由 build_search_index.py 生成）
   纯函数在前（Node 可测），DOM 在后。关系分三层，绝不混报：
   确认关系（显式链接）／同名专栏／正文提及（现算，提及不等于确认关系）。 */
"use strict";
function low(s){return (s||"").toLowerCase();}
function prepare(d){
  d._hay=d.entries.map(function(e){
    return low([e.title,e.text,e.kw||"",e.cat||"",e.code||"",
      (e.tags||[]).join(" "),e.relatedText||"",d.pages[e.page].name,
      e.rels.map(function(r){return d.entities[r.e].name+" "+d.entities[r.e].aliases.join(" ");}).join(" ")
    ].join(" "));
  });
  d._ehay=d.entities.map(function(x){return low(x.name+" "+x.aliases.join(" ")+" "+x.typeZh);});
  return d;
}
function terms(q){return low(q).trim().split(/\s+/).filter(Boolean);}
function searchAll(d,q,page,cat){
  var ts=terms(q), out=[];
  d.entries.forEach(function(e,i){
    if(page!=null&&page!==""&&e.page!==+page)return;
    if(cat&&e.cat!==cat)return;
    if(ts.length&&!ts.every(function(t){return d._hay[i].indexOf(t)>=0;}))return;
    if(!ts.length&&page===""&&!cat)return;
    var ti=low(e.title), score=ts.length&&ts.every(function(t){return ti.indexOf(t)>=0;})?0
      :ts.some(function(t){return ti.indexOf(t)>=0;})?1:2;
    out.push([score,i]);
  });
  out.sort(function(a,b){return a[0]-b[0]||a[1]-b[1];});
  var ents=ts.length?d.entities.map(function(x,i){return i;}).filter(function(i){
    return ts.every(function(t){return d._ehay[i].indexOf(t)>=0;});}):[];
  return {entries:out.map(function(x){return x[1];}),entities:ents};
}
function personView(d,anchor){
  var ei=-1; d.entities.forEach(function(x,i){if(x.anchor===anchor)ei=i;});
  if(ei<0)return null;
  var ent=d.entities[ei], seen={};
  ent.explicit.concat(ent.via).forEach(function(i){seen[i]=1;});
  var column=ent.column==null?[]:d.entries.map(function(e,i){return i;})
    .filter(function(i){return d.entries[i].page===ent.column&&!seen[i];});
  column.forEach(function(i){seen[i]=1;});
  var aliases=ent.aliases.map(low).filter(function(a){return a.length>=2;});
  var mentions=d.entries.map(function(e,i){return i;}).filter(function(i){
    if(seen[i])return false;
    var e=d.entries[i], hay=low(e.title+" "+e.text+" "+(e.kw||"")+" "+(e.relatedText||""));
    return aliases.some(function(a){return hay.indexOf(a)>=0;});
  });
  return {entity:ei,explicit:ent.explicit,via:ent.via,column:column,mentions:mentions};
}
function excerpt(e,q){
  var ts=terms(q), t=e.text||"", lt=low(t), at=-1;
  ts.forEach(function(x){var i=lt.indexOf(x); if(i>=0&&(at<0||i<at))at=i;});
  if(at<0)return t.slice(0,160)+(t.length>160?"…":"");
  var a=Math.max(0,at-60);
  return (a?"…":"")+t.slice(a,at+120)+(at+120<t.length?"…":"");
}
if(typeof module!=="undefined"&&module.exports){
  module.exports={prepare:prepare,searchAll:searchAll,personView:personView,excerpt:excerpt};
}
if(typeof document!=="undefined"){
document.addEventListener("DOMContentLoaded",function(){
  var $=function(i){return document.getElementById(i);};
  function el(tag,text,href){var x=document.createElement(tag);if(text!=null)x.textContent=text;if(href)x.href=href;return x;}
  function getJson(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u+" "+r.status);return r.json();});}
  getJson("search-index.json").then(function(d){
    if(d.entries)return d;
    return Promise.all((d.entryFiles||[]).map(getJson)).then(function(parts){
      d.entries=[]; parts.forEach(function(x){d.entries=d.entries.concat(x);});
      if(d.entries.length!==d.meta.totals.entries)throw new Error("索引条数不全");
      return d;
    });
  }).then(function(d){
    prepare(d);
    var T=d.meta.totals;
    document.querySelectorAll("[data-wu-search-total]").forEach(function(x){
      x.textContent=T.searchable.toLocaleString("en-US");});
    $("totals").textContent="共可查 "+T.searchable.toLocaleString("en-US")+" 张卡片：各栏目条目 "+
      T.entries.toLocaleString("en-US")+" 条，人物、概念与机构名册 "+T.entities.toLocaleString("en-US")+
      " 个。同一资料在多个栏目出现时，各栏的卡片都会查到。点人名可看这个人在全馆的条目。";
    d.pages.forEach(function(p,i){if(p.path==="collection/people.html")return;
      var o=el("option",p.name+"（"+p.cards.toLocaleString("en-US")+"）");o.value=i;$("fpage").append(o);});
    var cats={}; d.entries.forEach(function(e){if(e.cat)cats[e.cat]=(cats[e.cat]||0)+1;});
    Object.keys(cats).sort(function(a,b){return cats[b]-cats[a];}).forEach(function(c){
      var o=el("option",c+"（"+cats[c].toLocaleString("en-US")+"）");o.value=c;$("fcat").append(o);});

    function entryLi(i,q){
      var e=d.entries[i], p=d.pages[e.page], li=el("li");
      li.append(el("a",e.title||"（无题名）",e.url));
      li.append(document.createTextNode(" · "));
      li.append(el("a",p.name,p.href));
      if(e.cat)li.append(document.createTextNode(" · "+e.cat));
      var x=excerpt(e,q); if(x){var s=el("div",x);s.className="n";li.append(s);}
      e.rels.forEach(function(r){
        var a=el("a",r.label+"："+d.entities[r.e].name,
                 "search.html?person="+encodeURIComponent(d.entities[r.e].anchor));
        a.className="chip"; li.append(a);
      });
      return li;
    }
    function renderList(box,ids,q){
      box.innerHTML=""; var n=0;
      function more(){
        ids.slice(n,n+200).forEach(function(i){box.append(entryLi(i,q));});
        n=Math.min(ids.length,n+200);
        var old=box.querySelector("button"); if(old)old.remove();
        if(n<ids.length){var b=el("button","再显示 200 条（已显示 "+n+" / "+ids.length+"）");
          b.type="button"; b.onclick=more; box.append(b);}
      }
      more();
    }
    function section(parent,title,note,ids,q){
      if(!ids.length)return;
      parent.append(el("h2",title+"（"+ids.length.toLocaleString("en-US")+" 条）"));
      if(note){var p=el("p",note);p.className="n";parent.append(p);}
      var ul=el("ul"); parent.append(ul); renderList(ul,ids,q);
    }
    var params=new URLSearchParams(location.search);
    if(params.get("person")){
      var v=personView(d,params.get("person")), box=$("person");
      if(!v){box.append(el("p","名册里没有这个名称。"));}
      else{
        var ent=d.entities[v.entity];
        box.append(el("h2",ent.name+" · "+ent.typeZh));
        var nav=el("p");
        nav.append(el("a","在人物 A–Z 名册里看","people.html#"+encodeURIComponent(ent.anchor)));
        nav.append(document.createTextNode(" · "));
        nav.append(el("a","回到全馆搜索","search.html"));
        if(ent.column!=null){nav.append(document.createTextNode(" · "));
          nav.append(el("a","本馆专栏："+d.pages[ent.column].name,d.pages[ent.column].href));}
        box.append(nav);
        section(box,"确认关系的条目","卡片与名册之间有明确链接的条目。每条可点进卡片，也可点栏目名走回栏目。",v.explicit,"");
        section(box,"领域名录里的指针","美国戏剧人物各领域页里指向这个人物的名录行。",v.via,"");
        section(box,"同名专栏的其余条目","本馆为其所设专栏里的全部其余卡片（未逐条标注关系）。",v.column,"");
        if(ent.namedPages&&ent.namedPages.length){
          box.append(el("h2","栏目名提到这个名称"));
          var np=el("p","整栏未逐条标注关系，这里给栏目入口，不把整栏算作确认条目。");np.className="n";box.append(np);
          var nul=el("ul");
          ent.namedPages.forEach(function(i){var li=el("li");
            li.append(el("a",d.pages[i].name,d.pages[i].href));
            li.append(document.createTextNode("（"+d.pages[i].cards.toLocaleString("en-US")+" 条）"));nul.append(li);});
          box.append(nul);
        }
        section(box,"正文提及","题名或正文里出现这个名称的其余卡片；提及不等于确认关系，同名者请自行分辨。",v.mentions,ent.name);
        if(!v.explicit.length&&!v.via.length&&!v.column.length&&!v.mentions.length)
          box.append(el("p","全馆暂无连到这个名称的条目。"));
      }
      box.scrollIntoView();
    }
    var timer=null;
    function go(){
      var q=$("q").value, r=searchAll(d,q,$("fpage").value,$("fcat").value);
      $("n").textContent=(q.trim()||$("fpage").value!==""||$("fcat").value)
        ?"找到 "+r.entries.length.toLocaleString("en-US")+" 条资料"+
          (r.entities.length?"，"+r.entities.length+" 个人物、概念或机构名称":""):"";
      renderList($("r"),r.entries,q);
      var eb=$("er"); eb.innerHTML=""; $("eh").hidden=!r.entities.length;
      r.entities.slice(0,200).forEach(function(i){
        var x=d.entities[i], li=el("li");
        li.append(el("a",x.name,"search.html?person="+encodeURIComponent(x.anchor)));
        li.append(document.createTextNode(" · "+x.typeZh+" · "));
        li.append(el("a","名册","people.html#"+encodeURIComponent(x.anchor)));
        eb.append(li);
      });
    }
    ["q","fpage","fcat"].forEach(function(i){$(i).addEventListener("input",function(){
      clearTimeout(timer); timer=setTimeout(go,120);});});
    if(params.get("q"))$("q").value=params.get("q");
    if(params.get("q"))go();
  }).catch(function(e){
    document.getElementById("n").textContent="搜索索引没能读进来（"+e.message+"），请稍后重试。";
  });
});
}
