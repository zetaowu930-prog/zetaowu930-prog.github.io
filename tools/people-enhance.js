/* 人物 A–Z 名册增强：给每个名称加「看全馆条目」入口。
   唯一改动是在 people.html </body> 前加一行本脚本；不取数据、不改卡片。 */
(function(){
  document.querySelectorAll("article[data-entity-id][id]").forEach(function(c){
    if(c.querySelector(".wu-person-all"))return;
    var p=document.createElement("p"), a=document.createElement("a");
    a.className="wu-person-all";
    a.href="search.html?person="+encodeURIComponent(c.id);
    a.textContent="看这个名称在全馆的条目 →";
    p.append(a); c.append(p);
  });
})();
