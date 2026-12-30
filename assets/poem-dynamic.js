/* 唐风宋雨 · 诗页动态同步模块（纯原生 JS，无外部依赖）
 * 以 data/library.js 为准实时计算馆藏总数、年份跨度、上下篇与「同月同日 · 往日今朝」，
 * 并覆写静态快照中的对应区块；诗库加载失败时静默降级，静态内容照常可读。
 */
(function (global) {
  'use strict';

  var EXCLUDED_SAME_DAY = 19;
  var LIBRARY_SRC = '../data/library.js?v=16';

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normDate(raw) {
    var m = String(raw || '').trim().match(/^(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})/);
    if (!m) return null;
    var mm = m[2].length === 1 ? '0' + m[2] : m[2];
    var dd = m[3].length === 1 ? '0' + m[3] : m[3];
    return { iso: m[1] + '-' + mm + '-' + dd, year: m[1], mmdd: mm + '.' + dd };
  }

  function normalize(poems) {
    if (!poems || typeof poems.length !== 'number') return [];
    var out = [];
    for (var i = 0; i < poems.length; i++) {
      var p = poems[i];
      if (!p) continue;
      var id = parseInt(p.poem_id != null ? p.poem_id : p.pid, 10);
      var d = normDate(p.date);
      if (!isFinite(id) || id <= 0 || !d) continue;
      out.push({ id: id, title: String(p.title || ''), date: d.iso, year: d.year, mmdd: d.mmdd });
    }
    out.sort(function (a, b) { return a.id - b.id; });
    return out;
  }

  /** 纯数据计算：窗口 BXPoemDynamic.compute(poems, pid) 可直接在 Node 中验证。 */
  function compute(poems, pid) {
    try {
      var list = normalize(poems);
      var targetId = parseInt(pid, 10);
      var idx = -1;
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === targetId) { idx = i; break; }
      }
      var cur = idx >= 0 ? list[idx] : null;
      var firstDate = '';
      var lastDate = '';
      for (var j = 0; j < list.length; j++) {
        if (!firstDate || list[j].date < firstDate) firstDate = list[j].date;
        if (!lastDate || list[j].date > lastDate) lastDate = list[j].date;
      }
      var firstYear = firstDate ? parseInt(firstDate.slice(0, 4), 10) : 0;
      var lastYear = lastDate ? parseInt(lastDate.slice(0, 4), 10) : 0;
      var yearSpan = firstYear && lastYear ? lastYear - firstYear + 1 : 0;

      function brief(item) {
        return item ? {
          id: item.id, title: item.title, year: item.year,
          iso: item.date, url: item.id + '.html'
        } : null;
      }

      var prev = idx > 0 ? brief(list[idx - 1]) : null;
      var next = idx >= 0 && idx + 1 < list.length ? brief(list[idx + 1]) : null;
      var sameDay = [];
      if (cur) {
        for (var k = 0; k < list.length; k++) {
          var o = list[k];
          if (o.mmdd !== cur.mmdd || o.year === cur.year) continue;
          if (o.id === EXCLUDED_SAME_DAY || o.id === cur.id) continue;
          sameDay.push(brief(o));
        }
        sameDay.sort(function (a, b) {
          return a.iso < b.iso ? -1 : (a.iso > b.iso ? 1 : a.id - b.id);
        });
      }
      return {
        pid: targetId,
        total: list.length,
        firstDate: firstDate,
        lastDate: lastDate,
        firstYear: firstYear,
        lastYear: lastYear,
        yearSpan: yearSpan,
        prev: prev,
        next: next,
        sameDay: sameDay,
        statsText: '馆藏 ' + list.length + ' 首原创 · ' + firstYear + '—' + lastYear
      };
    } catch (e) {
      return null;
    }
  }

  function pagerLink(item, label) {
    if (!item) return '无';
    var text = item.title || (label + '《' + item.id + '》');
    return '<a href="' + item.id + '.html" title="' + esc(text) + '">' + esc(text) + '</a>';
  }

  /** 覆写页面动态区块，所有 DOM 操作均带空值保护。 */
  function apply(info) {
    if (!info || !info.total || typeof document === 'undefined') return;
    try {
      var pager = document.getElementById('tfPrevNext');
      if (pager) {
        pager.innerHTML = '<span>上一篇：' + pagerLink(info.prev, '上一篇') +
          '</span><span>下一篇：' + pagerLink(info.next, '下一篇') + '</span>';
      }
    } catch (e) {}

    try {
      var same = document.getElementById('tfSameDay');
      if (same) {
        if (info.sameDay && info.sameDay.length) {
          var links = '';
          for (var i = 0; i < info.sameDay.length; i++) {
            var o = info.sameDay[i];
            links += '<a href="' + esc(o.url) + '">' + esc(o.title || ('第' + o.id + '首')) + ' ' + esc(o.year) + '</a>';
          }
          same.innerHTML = '<h2>同月同日 · 往日今朝</h2><div class="links">' + links + '</div>';
          same.hidden = false;
          same.style.display = '';
        } else {
          same.innerHTML = '';
          same.hidden = true;
          same.style.display = 'none';
        }
      }
    } catch (e) {}

    try {
      var stats = document.getElementById('tfPoemStats');
      if (!stats) {
        stats = document.createElement('span');
        stats.id = 'tfPoemStats';
        stats.style.color = '#6b6455';
        var footer = document.querySelector('footer');
        var meta = document.querySelector('.meta');
        if (footer) footer.appendChild(stats);
        else if (meta) meta.appendChild(stats);
        else if (document.body) document.body.appendChild(stats);
      }
      if (stats && stats.parentNode) stats.textContent = info.statsText;
    } catch (e) {}

    try {
      var h1 = document.querySelector('h1');
      var poemTitle = h1 ? String(h1.textContent || '').trim() : '';
      if (!poemTitle && document.title) poemTitle = document.title.split(' · ')[0].trim();
      if (poemTitle) {
        document.title = poemTitle + ' · 馆藏 ' + info.total + ' 首原创 · 冰雪诗词｜原创诗词数字馆';
      }
    } catch (e) {}

    try {
      var ldScript = document.querySelector('script[type="application/ld+json"]');
      if (ldScript && ldScript.textContent) {
        var ld = JSON.parse(ldScript.textContent);
        if (ld && ld.isPartOf && typeof ld.isPartOf === 'object') {
          ld.isPartOf.description = info.statsText;
          ldScript.textContent = JSON.stringify(ld).replace(/<\//g, '<\\/');
        }
      }
    } catch (e) {}
  }

  function getPid() {
    try {
      var path = String(location.pathname || '');
      var m = path.match(/(?:^|\/)(\d+)\.html?$/i) || path.match(/\/poem\/(\d+)\/?$/i);
      if (m) return parseInt(m[1], 10);
      var canon = document.querySelector('link[rel="canonical"]');
      if (canon && canon.href) {
        m = canon.href.match(/\/poem\/(\d+)/i);
        if (m) return parseInt(m[1], 10);
      }
      var metaSpan = document.querySelector('.meta span');
      if (metaSpan) {
        m = String(metaSpan.textContent || '').match(/第\s*(\d+)\s*首/);
        if (m) return parseInt(m[1], 10);
      }
    } catch (e) {}
    return 0;
  }

  function loadAndApply(poems, pid) {
    var info = compute(poems, pid);
    if (info && info.pid && info.total) apply(info);
  }

  function boot() {
    try {
      var pid = getPid();
      if (!pid) return;
      var data = global.BX_PROTO_DATA;
      if (data && data.poems) { loadAndApply(data.poems, pid); return; }
      var s = document.createElement('script');
      s.charset = 'UTF-8';
      s.async = true;
      s.src = LIBRARY_SRC;
      s.onload = function () {
        try {
          var loaded = global.BX_PROTO_DATA;
          if (loaded && loaded.poems) loadAndApply(loaded.poems, pid);
        } catch (e) {}
      };
      s.onerror = function () {};
      var host = document.head || document.body || document.documentElement;
      if (host) host.appendChild(s);
    } catch (e) {}
  }

  global.BXPoemDynamic = { compute: compute, apply: apply, boot: boot };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
