/* 唐风宋雨 · 首页实时统计与静态文案同步模块
   纯原生 JS，无外部依赖；解析到本脚本时立即同步执行。
   所有数量、日期、年份跨度、年份按钮、近期原创均由 window.BX_PROTO_DATA 实时计算。
   公开接口：window.BXDynamicStats.compute(poems, rankings) / apply(poems, rankings) / refresh() / data */
(function (root) {
  'use strict';

  var SITE = (function () {
    try {
      if (root && root.location && /^https?:$/.test(root.location.protocol)) return root.location.origin;
    } catch (e) {}
    return 'https://bingxue2026.com';
  })();
  var STREAK_MIN_DAYS = 360;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clean(s) {
    return String(s == null ? '' : s).replace(/\r\n?/g, '\n').trim();
  }
  function pad2(n) { return ('0' + n).slice(-2); }
  function guard(fn) {
    try { return fn(); } catch (e) {
      if (root.console && console.warn) console.warn('[dynamic-stats]', e);
      return null;
    }
  }
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0); }
  function normalizeDate(raw) {
    var s = String(raw == null ? '' : raw).trim().replace(/\//g, '.');
    var m = s.match(/^(\d{4})\.(\d{1,2})\.(\d{1,2})/);
    if (!m) return '';
    return m[1] + '.' + pad2(parseInt(m[2], 10)) + '.' + pad2(parseInt(m[3], 10));
  }
  function cmpAsc(a, b) {
    return a.date < b.date ? -1 : (a.date > b.date ? 1 : (Number(a.id) - Number(b.id)));
  }
  function cmpDesc(a, b) {
    return a.date > b.date ? -1 : (a.date < b.date ? 1 : (Number(b.id) - Number(a.id)));
  }
  function cnNum(n) {
    var d = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    n = parseInt(n, 10);
    if (!n || n < 0) return d[0];
    if (n <= 10) return d[n];
    if (n < 20) return '十' + d[n - 10];
    if (n < 100) {
      var a = Math.floor(n / 10), b = n % 10;
      return d[a] + '十' + (b ? d[b] : '');
    }
    return String(n);
  }

  /* 纯数据计算，可独立调用做验证：compute(poems, rankings) */
  function compute(poems, rankings) {
    var raw = Array.isArray(poems) ? poems : [];
    var total = raw.length;
    var dated = [];
    var ids = [];
    var mdSet = Object.create(null);
    var genreSet = Object.create(null);
    var yearCounts = Object.create(null);
    var yearMd = Object.create(null);
    var i, p, id, date, year, md;

    for (i = 0; i < raw.length; i++) {
      p = raw[i] || {};
      var g = clean(p.genre);
      if (g) genreSet[g] = true;
      id = String(p.poem_id == null ? '' : p.poem_id).trim();
      if (/^\d+$/.test(id)) ids.push(parseInt(id, 10));
      date = normalizeDate(p.date);
      if (!date) continue;
      year = date.slice(0, 4);
      md = date.slice(5);
      dated.push({
        id: id,
        title: clean(p.title),
        date: date,
        year: year,
        md: md,
        body: clean(p.body),
        genre: clean(p.genre),
        themes: Array.isArray(p.themes) ? p.themes : []
      });
      mdSet[md] = true;
      yearCounts[year] = (yearCounts[year] || 0) + 1;
      if (!yearMd[year]) yearMd[year] = Object.create(null);
      yearMd[year][md] = true;
    }

    dated.sort(cmpAsc);
    var firstDate = dated.length ? dated[0].date : '';
    var lastDate = dated.length ? dated[dated.length - 1].date : '';
    var firstYear = firstDate ? parseInt(firstDate.slice(0, 4), 10) : 0;
    var lastYear = lastDate ? parseInt(lastDate.slice(0, 4), 10) : 0;
    var yearSpan = firstYear && lastYear ? (lastYear - firstYear + 1) : 0;
    var yearRange = firstYear && lastYear ? (firstYear === lastYear ? String(firstYear) : firstYear + '—' + lastYear) : '';
    var FORM_GENRES = { '五绝': 1, '五律': 1, '七绝': 1, '七律': 1, '五古': 1, '七古': 1 };
    var tuneCount = Object.keys(genreSet).filter(function (x) { return !FORM_GENRES[x]; }).length;

    var years = Object.keys(yearCounts).sort(function (a, b) { return Number(a) - Number(b); });
    var yearCoverage = {};
    years.forEach(function (y) { yearCoverage[y] = Object.keys(yearMd[y]).length; });

    var distinctMonthDay = Object.keys(mdSet).length;
    var dayBasis = Math.max(365, distinctMonthDay);
    var leapLastYear = lastYear ? isLeap(lastYear) : false;

    /* 找出覆盖天数 >= STREAK_MIN_DAYS 的最长连续年份区间；若无则取覆盖天数最高的年份 */
    var bestStart = '', bestEnd = '', runStart = '', prev = -1;
    years.forEach(function (y) {
      var yn = Number(y);
      if (yearCoverage[y] >= STREAK_MIN_DAYS && (prev < 0 || yn === prev + 1)) {
        if (!runStart) runStart = y;
      } else {
        runStart = (yearCoverage[y] >= STREAK_MIN_DAYS) ? y : '';
      }
      prev = yn;
      if (runStart) {
        var len = yn - Number(runStart) + 1;
        var bestLen = bestStart ? (Number(bestEnd) - Number(bestStart) + 1) : 0;
        if (len > bestLen) { bestStart = runStart; bestEnd = y; }
      }
    });
    var streakLabel = '', streakCount = 0, streakDesc = '';
    if (bestStart) {
      streakCount = Number(bestEnd) - Number(bestStart) + 1;
      streakLabel = streakCount > 1 ? (bestStart + '—' + bestEnd) : bestStart;
      streakDesc = streakCount > 1
        ? ('连续 ' + streakCount + ' 年几乎日更')
        : (bestStart + ' 年几乎日更，覆盖最全');
    } else if (years.length) {
      var maxYear = years[0];
      years.forEach(function (y) { if (yearCoverage[y] > yearCoverage[maxYear]) maxYear = y; });
      streakLabel = maxYear;
      streakCount = 1;
      streakDesc = maxYear + ' 年覆盖天数最多（' + yearCoverage[maxYear] + ' 天）';
    } else {
      streakDesc = '几乎日更';
    }

    var prem = [], exc = [], seenP = Object.create(null), seenE = Object.create(null);
    var rank = rankings || {};
    Object.keys(rank).forEach(function (k) {
      if (k.charAt(0) === '_') return;
      var v = rank[k] || {};
      (Array.isArray(v.premium) ? v.premium : []).forEach(function (x) {
        var sid = String(x);
        if (!seenP[sid]) { seenP[sid] = true; prem.push(sid); }
      });
      (Array.isArray(v.excellent) ? v.excellent : []).forEach(function (x) {
        var sid = String(x);
        if (!seenE[sid]) { seenE[sid] = true; exc.push(sid); }
      });
    });
    var rankedSet = Object.create(null);
    prem.concat(exc).forEach(function (x) { rankedSet[x] = true; });

    /* 诗 19 仅从往日今朝 / 日历 / 近期原创推荐中排除；总库统计仍用原始全量 */
    var recent = dated.slice().sort(cmpDesc).filter(function (x) { return x.id !== '19'; }).slice(0, 12);

    var firstParts = firstDate ? firstDate.split('.') : [];
    var firstDateCn = firstParts.length === 3
      ? (firstParts[0] + ' 年 ' + parseInt(firstParts[1], 10) + ' 月 ' + parseInt(firstParts[2], 10) + ' 日')
      : '';
    var copyrightYear = Math.max(lastYear || 0, new Date().getFullYear());

    return {
      total: total,
      effectiveTotal: dated.filter(function (x) { return x.id !== '19'; }).length,
      firstDate: firstDate,
      lastDate: lastDate,
      firstDateCn: firstDateCn,
      firstYear: firstYear,
      lastYear: lastYear,
      yearSpan: yearSpan,
      yearSpanCn: cnNum(yearSpan),
      yearRange: yearRange,
      tuneCount: tuneCount,
      years: years,
      yearCounts: yearCounts,
      yearCoverage: yearCoverage,
      streakLabel: streakLabel,
      streakCount: streakCount,
      streakDesc: streakDesc,
      streakThreshold: STREAK_MIN_DAYS,
      distinctMonthDay: distinctMonthDay,
      dayBasis: dayBasis,
      leapLastYear: leapLastYear,
      minPoemId: ids.length ? Math.min.apply(null, ids) : 1,
      maxPoemId: ids.length ? Math.max.apply(null, ids) : total,
      premium: prem.length,
      excellent: exc.length,
      ranked: Object.keys(rankedSet).length,
      recent: recent,
      copyrightYear: copyrightYear,
      title: '冰雪诗词网 - 冰雪诗词官网｜' + yearSpan + ' 年 ' + total + ' 首原创诗词，每天一首',
      description: '冰雪诗词网（冰雪诗词数字馆）是诗人冰雪的原创诗词网站，收录冰雪原创诗词 ' + total + ' 首，' + firstYear + ' 至 ' + lastYear + ' 连续日更 ' + yearSpan + ' 年。提供往日今朝、诗词日历、跨年对照、二十四节气诗词、朗诵赏析与 A4 诗笺打印，均为诗人冰雪原创。',
      ogDescription: '冰雪诗词网（冰雪诗词数字馆）：冰雪，写诗十余年。' + firstYear + ' 至 ' + lastYear + ' 连续日更，冰雪原创诗词 ' + total + ' 首，往日今朝、朗诵赏析、诗词日历与二十四节气诗笺。',
      twitterDescription: '冰雪诗词网（冰雪诗词数字馆）：冰雪原创诗词 ' + total + ' 首，' + firstYear + ' 至 ' + lastYear + ' 连续日更，往日今朝、朗诵赏析、诗词日历。'
    };
  }

  function q(sel, doc) {
    try { return (doc || document).querySelector(sel); } catch (e) { return null; }
  }
  function qa(sel, doc) {
    try { return Array.prototype.slice.call((doc || document).querySelectorAll(sel)); } catch (e) { return []; }
  }
  function setText(sel, val, doc) {
    var el = q(sel, doc);
    if (el) el.textContent = val;
  }
  function setAttr(sel, attr, val, doc) {
    var el = q(sel, doc);
    if (el) el.setAttribute(attr, val);
  }
  function excerptHtml(body, maxLines, maxChars) {
    var lines = clean(body).split('\n').filter(function (x) { return x.trim(); });
    var out = [];
    var chars = 0;
    var truncated = false;
    for (var i = 0; i < lines.length && out.length < (maxLines || 8); i++) {
      var line = lines[i];
      if (chars + line.length > (maxChars || 200)) {
        out.push(line.slice(0, Math.max(0, (maxChars || 200) - chars)));
        truncated = true;
        break;
      }
      out.push(line);
      chars += line.length;
    }
    if (!truncated && lines.length > out.length) truncated = true;
    return esc(out.join('\n')).replace(/\n/g, '<br>') + (truncated ? '…' : '');
  }

  function applyMeta(d, doc) {
    var pairs = [
      ['meta[name="description"]', 'content', d.description],
      ['meta[property="og:title"]', 'content', d.title],
      ['meta[property="og:description"]', 'content', d.ogDescription],
      ['meta[name="twitter:title"]', 'content', d.title],
      ['meta[name="twitter:description"]', 'content', d.twitterDescription]
    ];
    pairs.forEach(function (pair) {
      qa(pair[0], doc).forEach(function (el) { el.setAttribute(pair[1], pair[2]); });
    });
    var robots = doc ? q('meta[name="robots"]', doc) : null;
    var noindex = robots && /noindex/i.test(robots.getAttribute('content') || '');
    if (doc && !noindex) doc.title = d.title;
  }

  function applyJsonLd(d, doc) {
    qa('script[type="application/ld+json"]', doc).forEach(function (el) {
      guard(function () {
        var data = JSON.parse(el.textContent || '{}');
        var graph = Array.isArray(data['@graph']) ? data['@graph'] : (data['@type'] ? [data] : []);
        var updated = false;
        graph.forEach(function (node) {
          if (node['@type'] === 'WebSite') {
            node.alternateName = '冰雪诗词网（冰雪诗词数字图书馆）';
            node.description = d.description;
            updated = true;
          } else if (node['@type'] === 'Person') {
            node.description = '冰雪，写诗十余年';
            updated = true;
          } else if (node['@type'] === 'ItemList') {
            var top = d.recent.slice(0, 10);
            node.numberOfItems = top.length;
            node.itemListElement = top.map(function (p, idx) {
              return {
                '@type': 'ListItem',
                'position': idx + 1,
                'url': SITE + '/poem/' + p.id,
                'name': p.title
              };
            });
            updated = true;
          }
        });
        if (updated) el.textContent = JSON.stringify(data, null, 2);
      });
    });
  }

  function setBandNumber(item, id, val) {
    if (!item) return;
    var strong = item.querySelector('strong');
    if (strong) { strong.id = id; strong.textContent = val; }
  }

  function applyIntroAndBand(d, doc) {
    /* 首页介绍文案由用户手工维护，脚本不再覆盖整段文字 */
    var items = qa('.tf-data-band .tf-data-item', doc);
    if (items.length >= 4) {
      /* 仅更新数字，不覆盖用户改写的说明文字 */
      setBandNumber(items[0], 'tfStatFirstDate', d.firstDate);
      setBandNumber(items[1], 'tfStatTotal', d.yearSpan + ' 年 ' + d.total + ' 首');
      setBandNumber(items[2], 'tfStatStreak', d.streakLabel);
      setBandNumber(items[3], 'tfStatDays', d.dayBasis + ' 天');
    }
  }

  function applyHero(d, doc) {
    var p = d.recent[0];
    if (!p) return;
    setText('#heroTitle', p.title, doc);
    setText('#heroByline', '文 / 冰雪　·　创作于 ' + p.date, doc);
    setText('#heroBody', p.body, doc);
    setText('#slipTitle', p.title, doc);
    setText('#slipLines', p.body, doc);
    setText('#slipDate', p.date, doc);
    setAttr('#tfCompareLink', 'href', 'poem/' + encodeURIComponent(p.id) + '.html', doc);
  }

  function applyRecentGrid(d, doc) {
    var grid = q('.tf-recent-grid', doc);
    if (!grid) return;
    grid.innerHTML = d.recent.map(function (p) {
      var url = 'poem/' + encodeURIComponent(p.id) + '.html';
      return '<article class="tf-recent-item">' +
        '<h3><a href="' + url + '">' + esc(p.title) + '</a></h3>' +
        '<p class="tf-recent-meta">' + esc(p.date) + ' · 文 / 冰雪 · 第 ' + esc(p.id) + ' 首</p>' +
        '<p class="tf-recent-body">' + excerptHtml(p.body, 3, 90) + '</p>' +
        '<a class="tf-recent-more" href="' + url + '">品读全文与朗诵 →</a>' +
        '</article>';
    }).join('');
    var sec = q('#recentOriginal', doc);
    if (sec) {
      setText('#recentOriginal .section-desc',
        '以下 ' + d.recent.length + ' 首为冰雪原创诗词近作，点击诗题可进入独立诗页阅读原文、朗诵与赏析。', doc);
      qa('#recentOriginal .section-head a.btn-outline', doc).forEach(function (a) {
        a.textContent = '浏览全部 ' + d.total + ' 首 →';
      });
    }
  }

  function applyCalendar(d, doc) {
    var box = q('#tfCalYears', doc);
    if (box) {
      box.innerHTML = d.years.map(function (y) {
        return '<button type="button" class="tf-year-btn" data-year="' + esc(y) + '" aria-pressed="false">' + esc(y) + '</button>';
      }).join('');
    }
    /* 日历与跨年对照的说明文字由用户手工维护，脚本不再覆盖 */
  }

  function applyCounts(d, doc) {
    setText('#libraryTitle', '在 ' + d.total + ' 首诗词里，此刻相遇', doc);
    setAttr('#searchInput', 'placeholder',
      '按诗号 ' + d.minPoemId + '–' + d.maxPoemId + '、标题、正文或主题搜索，如：109、如梦令、冬日', doc);
    setText('#cntAll', d.total, doc);
    setText('#cntRanked', d.ranked, doc);
    setText('#cntPremium', d.premium, doc);
    setText('#cntExcellent', d.excellent, doc);
    setText('#picksTitle', '诗词优选 · ' + d.ranked + ' 首精华', doc);
    setText('#picksDesc', '精品与优秀两个榜单，从 ' + d.total + ' 首中反复推敲选出。', doc);
    setText('#pickCountPremium', d.premium, doc);
    setText('#pickCountExcellent', d.excellent, doc);
    setText('#aboutTotal', d.total, doc);
    setText('#footerTotal', d.total, doc);

    /* 关于、页脚说明与版权行由用户手工维护，脚本仅更新上面的 #aboutTotal / #footerTotal 数字 */
  }

  function applyBoundSpans(d, doc) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return;
    var map = {
      firstDate: d.firstDate,
      firstDateCn: d.firstDateCn,
      firstDotDate: d.firstDate,
      total: String(d.total),
      tuneCount: String(d.tuneCount),
      firstYear: String(d.firstYear),
      lastYear: String(d.lastYear),
      yearSpan: String(d.yearSpan),
      yearSpanCn: d.yearSpanCn,
      yearRange: d.yearRange,
      minPoemId: String(d.minPoemId),
      maxPoemId: String(d.maxPoemId),
      ranked: String(d.ranked),
      premium: String(d.premium),
      excellent: String(d.excellent),
      copyrightYear: String(d.copyrightYear),
      streakLabel: d.streakLabel,
      dayBasis: String(d.dayBasis),
      prep: String(d.firstYear ? d.firstYear - 1 : 0),
      decadeSpan: String(d.firstYear && d.lastYear ? Math.floor((d.lastYear - d.firstYear) / 10) + 1 : 0)
    };
    qa('[data-dyn]', doc).forEach(function (el) {
      var k = el.getAttribute('data-dyn');
      if (k && Object.prototype.hasOwnProperty.call(map, k)) el.textContent = map[k];
    });
  }

  function apply(poems, rankings, doc) {
    var d = compute(poems, rankings);
    var target = doc || (typeof document !== 'undefined' ? document : null);
    if (target) {
      guard(function () { applyMeta(d, target); });
      guard(function () { applyJsonLd(d, target); });
      guard(function () { applyIntroAndBand(d, target); });
      guard(function () { applyRecentGrid(d, target); });
      guard(function () { applyCalendar(d, target); });
      guard(function () { applyCounts(d, target); });
      guard(function () { applyBoundSpans(d, target); });
    }
    root.BXDynamicStats.data = d;
    return d;
  }

  function refresh() {
    var data = root.BX_PROTO_DATA || {};
    return apply(data.poems, data.rankings);
  }

  root.BXDynamicStats = {
    compute: compute,
    apply: apply,
    refresh: refresh,
    data: null
  };

  if (typeof document !== 'undefined') refresh();
})(typeof window !== 'undefined' ? window : globalThis);
