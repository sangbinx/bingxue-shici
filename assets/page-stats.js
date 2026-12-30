/* 子页数据统计动态化：所有数量都从当前页载入的数据实时计算，不写死。 */
(function () {
  'use strict';
  var d = document;
  function $(s){ return d.querySelector(s); }
  function $$(s){ return Array.prototype.slice.call(d.querySelectorAll(s)); }
  function setText(el, t){ if (el) el.textContent = t; }
  function setMeta(desc){ var m = $('meta[name="description"]'); if (m) m.setAttribute('content', desc); }
  function uniq(arr){ var set = {}; for (var i=0;i<arr.length;i++) set[arr[i]] = 1; return Object.keys(set).length; }
  function fmt(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',').replace(/,/g, ''); }

  var TS = window.BX_TANGSHI;
  if (TS && TS.poems && $('#tsGrid')) {
    var n = TS.poems.length;
    var authors = TS.authors ? TS.authors.length : uniq(TS.poems.map(function(p){return p.author;}));
    var lead = $$('.ts-lead strong');
    setText(lead[0], n); setText(lead[1], authors);
    setText($('#tsAllAuthorsBtn'), '全部诗人（' + authors + '）');
    setText($('#tsEmpty span'), '换个关键词，或点「清除筛选」重新看看全部 ' + n + ' 首。');
    setMeta('冰雪诗词 · 唐诗三百首：收录 ' + n + ' 首唐诗，按诗体、诗人、诗号、题目与诗句检索。');
  }

  var SC = window.BX_SONGCI;
  if (SC && SC.poems && $('#scGrid')) {
    var n2 = SC.poems.length;
    var a2 = SC.authorCount || uniq(SC.poems.map(function(p){return p.author;}));
    var t2 = SC.tuneCount || uniq(SC.poems.map(function(p){return (p.title||'').split('·')[0];}));
    var lead2 = $$('.sc-lead strong');
    setText(lead2[0], n2); setText(lead2[1], a2); setText(lead2[2], t2);
    setText($('#scAllTunesBtn'), '全部词牌（' + t2 + '）');
    setText($('#scAllAuthorsBtn'), '全部词人（' + a2 + '）');
    setText($('#scEmpty span'), '换个关键词，或点「清除筛选」重新看看全部 ' + n2 + ' 首。');
    var sub2 = $('.sc-footer-sub');
    if (sub2) sub2.textContent = '词作原文来自工作区《宋词三百首.txt》（共 ' + n2 + ' 首），保留原文字形，未作改写；赏析内容已全部上线（共 ' + n2 + ' 首）。';
    var inp2 = $('#scSearch'); if (inp2) inp2.placeholder = '按词号 1–' + n2 + '、词牌、作者或词句搜索，如：001、苏轼、水调歌头、明月';
    setMeta('冰雪诗词 · 宋词三百首：收录 ' + n2 + ' 首宋词，按词牌、词人、词号与词句检索。');
  }

  var MAO = window.BX_MAO;
  if (MAO && MAO.poems && $('#msGrid')) {
    var n3 = MAO.poemCount || MAO.count || 78;
    var e3 = MAO.entryCount || MAO.poems.length || 74;
    var lead3 = $$('.ms-lead strong');
    setText(lead3[0], n3); setText(lead3[1], e3);
    setText($('#msAllAuthorsBtn'), '全部作者（' + (MAO.authorCount || 1) + '）');
    setText($('#msEmpty span'), '换个关键词，或点「清除筛选」重新看看全部 ' + e3 + ' 题。');
    var sub3 = $('.ms-footer-sub');
    if (sub3) sub3.textContent = '诗词原文来自工作区《毛泽东诗词全集.txt》（' + e3 + ' 题 ' + n3 + ' 首），保留原文字形，未作改写；赏析内容已全部上线（共 ' + e3 + ' 题）。';
    var inp3 = $('#msSearch'); if (inp3) inp3.placeholder = '按诗号 1–' + e3 + '、标题、作者或诗句搜索，如：001、沁园春、井冈山、雪';
    setMeta('冰雪诗词 · 毛泽东诗词全集：收录 ' + e3 + ' 题 ' + n3 + ' 首，按诗体、诗号、题目与诗句检索。');
  }

  var NL = window.BX_NALAN;
  if (NL && NL.poems && $('#nlGrid')) {
    var n4 = NL.poems.length;
    var t4 = NL.tuneCount || uniq(NL.poems.map(function(p){return p.tune || (p.title||'').split('·')[0];}));
    var a4 = NL.authorCount || 1;
    var lead4 = $$('.nl-lead strong');
    setText(lead4[0], n4); setText(lead4[1], t4);
    setText($('#nlAllTunesBtn'), '全部词牌（' + t4 + '）');
    setText($('#nlAllAuthorsBtn'), '全部词人（' + a4 + '）');
    setText($('#nlEmpty span'), '换个关键词，或点「清除筛选」重新看看全部 ' + n4 + ' 首。');
    var sub4 = $('.nl-footer-sub');
    if (sub4) sub4.textContent = '词作原文来自工作区《纳兰词全集.txt》（共 ' + n4 + ' 首），保留原文字形，未作改写；赏析内容已全部上线（共 ' + n4 + ' 首）。';
    var inp4 = $('#nlSearch'); if (inp4) inp4.placeholder = '按词号 1–' + n4 + '、词牌、词题或词句搜索，如：001、浣溪沙、木兰花、人生若只如初见';
    setMeta('冰雪诗词 · 纳兰词全集：收录纳兰性德词作 ' + n4 + ' 首，共 ' + t4 + ' 个词牌，按词牌、词题与词句检索。');
  }

  var HLM = window.BX_HONGLOUMENG;
  if (HLM && HLM.poems && $('#hlmGrid')) {
    var n5 = HLM.poems.length;
    var a5 = HLM.authorCount || uniq(HLM.poems.map(function(p){return p.author;}));
    var lead5 = $$('.hlm-lead strong');
    setText(lead5[0], n5); setText(lead5[1], a5);
    setText($('#hlmAllAuthorsBtn'), '全部作者（' + a5 + '）');
    setText($('#hlmEmpty span'), '换个关键词，或点「清除筛选」重新看看全部 ' + n5 + ' 篇。');
    var sub5 = $('.hlm-footer-sub');
    if (sub5) sub5.textContent = '原文来自工作区《红楼梦诗词曲赋全集.txt》，诗、词、曲、赋及联句、偈颂依原书收录；赏析共 ' + n5 + ' 篇已全部上线。';
    var inp5 = $('#hlmSearch'); if (inp5) inp5.placeholder = '按篇号 1–' + n5 + '、题目、作者或诗句搜索，如：001、黛玉、葬花吟、满纸荒唐言';
    setMeta('冰雪诗词 · 红楼梦诗词：收录《红楼梦》诗、词、曲、赋 ' + n5 + ' 篇，' + a5 + ' 位作者，配四段精读赏析与朗读。');
  }

  var TQ = window.BX_TANGQIAN;
  if (TQ && TQ.poems && $('#tqList')) {
    var n6 = TQ.poems.length;
    var a6 = TQ.authorCount || uniq(TQ.poems.map(function(p){return p.author;}));
    var e6 = TQ.eraCount || (TQ.eras ? TQ.eras.length : 5);
    var lead6 = $$('.tq-lead strong');
    setText(lead6[0], n6); setText(lead6[1], e6); setText(lead6[2], a6);
    setText($('#tqEmpty span'), '换个关键词，或清除筛选后重新查看全部 ' + n6 + ' 首。');
    var sub6 = $('.tq-footer-sub');
    if (sub6 && TQ.eras) {
      var eraStr = TQ.eras.map(function(e){ return e.name + ' ' + e.count; }).join(' · ');
      sub6.textContent = '原文来自工作区《唐代以前诗词全集.txt》（' + eraStr + '，合计 ' + n6 + ' 首）。本页为总目录式检索页，不做逐首赏析与音频，保留原编号。';
    }
    var inp6 = $('#tqSearch'); if (inp6) inp6.placeholder = '按序号 1–' + n6 + '、题目、作者、时代或诗句搜索，如：001、关雎、屈原、魏晋';
    setMeta('冰雪诗词 · 唐前诗词：收录唐代以前先秦至隋代诗词 ' + n6 + ' 首，' + e6 + ' 个时代、' + a6 + ' 位署名，按时代与作者目录检索，保留原编号。');
  }

  var YD = window.BX_YUANDAI, MD = window.BX_MINGDAI, QD = window.BX_QINGDAI;
  if (YD && MD && QD && $('#ymqList')) {
    var n7 = YD.poems.length + MD.poems.length + QD.poems.length;
    var a7 = (YD.authorCount||0) + (MD.authorCount||0) + (QD.authorCount||0);
    var eraCount = 3;
    var lead7 = $$('.ymq-lead strong');
    setText(lead7[0], n7); setText(lead7[1], eraCount); setText(lead7[2], a7);
    setText($('#ymqEmpty span'), '换个关键词，或清除筛选后重新查看全部 ' + n7 + ' 首。');
    function gcFallback(x, key){
      if (x.genreCounts && x.genreCounts[key] !== undefined) return x.genreCounts[key];
      var c = 0, ps = x.poems || [];
      for (var i=0;i<ps.length;i++) if (ps[i].genre === key) c++;
      return c;
    }
    var shi = gcFallback(YD,'诗') + gcFallback(MD,'诗') + gcFallback(QD,'诗');
    var ci = gcFallback(YD,'词') + gcFallback(MD,'词') + gcFallback(QD,'词');
    var sub7 = $('.ymq-footer-sub');
    if (sub7) sub7.textContent = '原文来自《元代诗词全集.txt》（' + YD.poems.length + ' 首）、《明代诗词全集.txt》（' + MD.poems.length + ' 首）、《清代诗词全集.txt》（' + QD.poems.length + ' 首），合计 ' + n7 + ' 首（诗 ' + shi + ' · 词 ' + ci + '）。本页为总目录式检索页，不做逐首赏析与音频，保留各朝代原编号。';
    setMeta('冰雪诗词 · 元明清诗词：收录元代 ' + YD.poems.length + ' 首、明代 ' + MD.poems.length + ' 首、清代 ' + QD.poems.length + ' 首，合计 ' + n7 + ' 首，' + a7 + ' 位作者，按朝代与作者目录检索，保留各朝代原编号。');
  }
})();