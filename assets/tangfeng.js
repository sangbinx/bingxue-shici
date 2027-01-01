/* 冰雪诗词首页交互增强
   依赖：assets/bridge.js、data/library.js、assets/app.js */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad2(n) { return ('0' + n).slice(-2); }
  function clean(s) { return String(s == null ? '' : s).replace(/\r\n?/g, '\n').trim(); }
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toast._tfTimer);
    toast._tfTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 2400);
  }
  function say(msg) { try { toast(msg); } catch (e) {} }
  function safe(fn) {
    try { return fn(); } catch (e) { if (window.console && console.warn) console.warn('[tangfeng]', e); return null; }
  }

  /* ---------- 本地诗库（排除诗 19） ---------- */
  function normalize(raw) {
    var date = String(raw.date || '').trim().replace(/\//g, '.');
    var m = date.match(/^(\d{4})\.(\d{1,2})\.(\d{1,2})/);
    var year = m ? parseInt(m[1], 10) : 0;
    var month = m ? parseInt(m[2], 10) : 0;
    var day = m ? parseInt(m[3], 10) : 0;
    var body = clean(raw.body);
    return {
      id: String(raw.poem_id),
      title: clean(raw.title),
      date: date,
      year: year, month: month, day: day,
      md: (month && day) ? pad2(month) + '.' + pad2(day) : '',
      body: body,
      lines: body.split('\n').filter(function (x) { return x.trim(); }),
      genre: clean(raw.genre),
      themes: Array.isArray(raw.themes) ? raw.themes : []
    };
  }

  function fromAppPoem(raw) {
    if (!raw) return null;
    var n = normalize(raw);
    return n.id ? n : null;
  }

  var RAW = (window.BX_PROTO_DATA && Array.isArray(window.BX_PROTO_DATA.poems)) ? window.BX_PROTO_DATA.poems : [];
  var POEMS = RAW.filter(function (p) { return String(p.poem_id) !== '19'; }).map(normalize)
    .filter(function (p) { return p.id && p.title; });
  var BY_ID = new Map();
  var BY_DATE = new Map();
  var BY_MD = new Map();
  POEMS.forEach(function (p) {
    BY_ID.set(p.id, p);
    if (p.year && p.month && p.day) {
      var dk = p.year + '-' + pad2(p.month) + '-' + pad2(p.day);
      if (!BY_DATE.has(dk)) BY_DATE.set(dk, []);
      BY_DATE.get(dk).push(p);
    }
    if (p.md) {
      if (!BY_MD.has(p.md)) BY_MD.set(p.md, []);
      BY_MD.get(p.md).push(p);
    }
  });
  POEMS.sort(function (a, b) { return b.date.localeCompare(a.date) || Number(b.id) - Number(a.id); });
  BY_MD.forEach(function (arr) {
    arr.sort(function (a, b) { return b.year - a.year || Number(b.id) - Number(a.id); });
  });
  var YEARS = Array.from(new Set(POEMS.map(function (p) { return p.year; }).filter(Boolean))).sort();

  function poemUrl(p) { return 'poem/' + encodeURIComponent(p.id) + '.html'; }
  function excerpt(p, maxLines) {
    return p.lines.filter(function (x) { return x.indexOf('注') !== 0; }).slice(0, maxLines || 2).join('\n') || p.lines.slice(0, maxLines || 2).join('\n');
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function dateStamp() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function setHeroPoem(p, silent) {
    if (!p) return;
    var id = p.id || p.poem_id;
    if (window.BXApp && typeof window.BXApp.setHero === 'function' && id && window.BXApp.setHero(String(id))) {
      if (!silent) say('已将《' + p.title + '》设为今日诗笺');
      return;
    }
    var title = $('#heroTitle'), byline = $('#heroByline'), body = $('#heroBody');
    var slipTitle = $('#slipTitle'), slipLines = $('#slipLines'), slipDate = $('#slipDate'), slip = $('#heroSlip');
    if (title) title.textContent = p.title;
    if (byline) byline.textContent = '文 / 冰雪　·　创作于 ' + p.date;
    if (body) body.textContent = p.body;
    if (slipTitle) slipTitle.textContent = p.title;
    if (slipLines) slipLines.textContent = p.body;
    if (slipDate) slipDate.textContent = p.date;
    if (slip) {
      var chars = p.body.replace(/\s/g, '').length;
      slip.classList.toggle('is-long', p.lines.length > 10 || chars > 180);
      slip.classList.toggle('is-xlong', p.lines.length > 18 || chars > 300);
    }
    if (!silent) say('已将《' + p.title + '》设为今日诗笺');
  }
  function heroPoem() {
    if (window.BXApp && typeof window.BXApp.getHero === 'function') {
      var appHero = window.BXApp.getHero();
      if (appHero) return fromAppPoem(appHero) || POEMS[0] || null;
    }
    var title = ($('#heroTitle') && $('#heroTitle').textContent || '').trim();
    return POEMS.find(function (p) { return p.title === title; }) || POEMS[0] || null;
  }
  // 往日今朝兜底命中诗 19 时静默替换为非 19 的原创近作（诗 19 仍保留在总库）
  function guardHeroNot19() {
    if (window.BXApp && typeof window.BXApp.getHero === 'function') {
      var hero = window.BXApp.getHero();
      if (hero && String(hero.poem_id) === '19') {
        if (POEMS[0]) setHeroPoem(POEMS[0], true);
        return;
      }
      if (hero) return;
    }
    var raw19 = RAW.filter(function (p) { return String(p.poem_id) === '19'; })[0];
    var el = $('#heroTitle');
    if (!raw19 || !el || el.textContent.trim() !== clean(raw19.title)) return;
    if (POEMS[0]) setHeroPoem(POEMS[0], true);
  }

  /* ---------- 创作日历 ---------- */
  var calState = {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    selected: ''
  };
  if (YEARS.length && YEARS.indexOf(calState.year) < 0) calState.year = YEARS[YEARS.length - 1];

  function yearCount(y) {
    return POEMS.filter(function (p) { return p.year === y; }).length;
  }
  function monthCount(y, m) {
    return POEMS.filter(function (p) { return p.year === y && p.month === m; }).length;
  }
  function renderCalYears() {
    var box = $('#tfCalYears');
    if (!box) return;
    // 按诗库实测年份动态重建按钮，新增 2016 等年份自动可点
    box.innerHTML = YEARS.map(function (y) {
      var on = y === calState.year;
      return '<button type="button" class="tf-year-btn' + (on ? ' is-active' : '') +
        '" data-year="' + y + '" aria-pressed="' + (on ? 'true' : 'false') +
        '" title="' + y + ' 年收录 ' + yearCount(y) + ' 首原创诗">' + y + '</button>';
    }).join('');
  }
  function renderCalMonths() {
    var box = $('#tfCalMonths');
    if (!box) return;
    box.innerHTML = Array.from({ length: 12 }, function (_, i) {
      var m = i + 1;
      var on = m === calState.month;
      return '<button type="button" class="tf-month-btn' + (on ? ' is-active' : '') + '" data-month="' + m + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + m + '月</button>';
    }).join('');
  }
  function renderCalGrid() {
    var box = $('#tfCalGrid');
    if (!box) return;
    var y = calState.year, m = calState.month;
    var first = new Date(y, m - 1, 1).getDay();
    var days = new Date(y, m, 0).getDate();
    var now = new Date();
    var todayKey = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
    var html = [];
    for (var i = 0; i < first; i++) html.push('<div class="tf-cal-day is-empty" aria-hidden="true"></div>');
    for (var d = 1; d <= days; d++) {
      var key = y + '-' + pad2(m) + '-' + pad2(d);
      var list = BY_DATE.get(key) || [];
      var cls = 'tf-cal-day' + (list.length ? ' has-poem' : '') + (key === todayKey ? ' is-today' : '') + (key === calState.selected ? ' is-selected' : '');
      html.push('<button type="button" class="' + cls + '" data-date="' + key + '"' + (list.length ? '' : ' disabled') + ' aria-label="' + y + '年' + m + '月' + d + '日' + (list.length ? '，有' + list.length + '首原创诗' : '，无诗') + '"><span>' + d + '</span>' + (list.length ? '<i class="tf-cal-dot"></i><small>' + list.length + '首</small>' : '') + '</button>');
    }
    box.innerHTML = html.join('');
    var sum = $('#tfCalSummary');
    if (sum) sum.innerHTML = y + ' 年 ' + m + ' 月 <small>本月 ' + monthCount(y, m) + ' 首 · 全年 ' + yearCount(y) + ' 首原创</small>';
  }
  function renderCalDetail() {
    var box = $('#tfCalDetail');
    if (!box) return;
    var key = calState.selected;
    var list = key ? (BY_DATE.get(key) || []) : [];
    if (!list.length) {
      box.innerHTML = '<div class="tf-empty-note">点日历中有朱印的日期，展开当日诗与同月同日跨年对照。</div>';
      return;
    }
    var parts = ['<h3 class="tf-cal-day-title">' + esc(key.replace(/-/g, '.')) + ' · 当日原创诗</h3>'];
    list.forEach(function (p) {
      parts.push('<div class="tf-poem-mini">' +
        '<h4><a href="' + poemUrl(p) + '">' + esc(p.title) + '</a></h4>' +
        '<p class="tf-poem-mini-meta">文 / 冰雪 · 第 ' + esc(p.id) + ' 首 · ' + esc(p.date) + '</p>' +
        '<p>' + esc(excerpt(p, 4)) + '</p>' +
        '<div class="tf-mini-actions">' +
          '<a class="tf-btn-mini" href="' + poemUrl(p) + '">读原文与朗诵 →</a>' +
          '<button type="button" class="tf-btn-mini" data-tf-hero="' + esc(p.id) + '">设为今日诗笺</button>' +
        '</div></div>');
    });
    var md = list[0].md;
    var cross = (BY_MD.get(md) || []).filter(function (p) { return p.year !== list[0].year; });
    if (cross.length) {
      parts.push('<h4 class="tf-cross-sub">同月同日 · 跨年对照（' + esc(md) + '）</h4>');
      cross.slice(0, 6).forEach(function (p) {
        parts.push('<p style="margin:0 0 7px;font-size:13px"><a href="' + poemUrl(p) + '" style="color:var(--tf-ink);text-decoration:none"><b>' + p.year + '</b> · ' + esc(p.title) + '</a> <span style="color:var(--tf-ink-soft)">（' + esc(p.date) + '）</span></p>');
      });
    } else {
      parts.push('<p class="tf-cross-sub">同月同日暂无其他年份的诗作</p>');
    }
    box.innerHTML = parts.join('');
  }
  function initCalendar() {
    if (!$('#tfCalGrid')) return;
    renderCalYears();
    renderCalMonths();
    // 默认选中当年最近一首有诗的日期
    var latest = POEMS.find(function (p) { return p.year === calState.year; });
    if (latest) calState.selected = latest.year + '-' + pad2(latest.month) + '-' + pad2(latest.day);
    renderCalGrid();
    renderCalDetail();
    $('#tfCalYears').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-year]');
      if (!btn) return;
      calState.year = parseInt(btn.getAttribute('data-year'), 10);
      var found = POEMS.find(function (p) { return p.year === calState.year; });
      calState.selected = found ? (found.year + '-' + pad2(found.month) + '-' + pad2(found.day)) : '';
      renderCalYears(); renderCalGrid(); renderCalDetail();
    });
    $('#tfCalMonths').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-month]');
      if (!btn) return;
      calState.month = parseInt(btn.getAttribute('data-month'), 10);
      var found = POEMS.find(function (p) { return p.year === calState.year && p.month === calState.month; });
      calState.selected = found ? (found.year + '-' + pad2(found.month) + '-' + pad2(found.day)) : '';
      renderCalMonths(); renderCalGrid(); renderCalDetail();
    });
    $('#tfCalGrid').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-date]');
      if (!btn || btn.disabled) return;
      calState.selected = btn.getAttribute('data-date');
      renderCalGrid(); renderCalDetail();
    });
  }

  /* ---------- 往日今朝 · 跨年对照 ---------- */
  function initCrossyears() {
    var mSel = $('#tfCyMonth'), dSel = $('#tfCyDay'), grid = $('#tfCyGrid');
    if (!mSel || !dSel || !grid) return;
    mSel.innerHTML = Array.from({ length: 12 }, function (_, i) { return '<option value="' + (i + 1) + '">' + (i + 1) + ' 月</option>'; }).join('');
    dSel.innerHTML = Array.from({ length: 31 }, function (_, i) { return '<option value="' + (i + 1) + '">' + (i + 1) + ' 日</option>'; }).join('');
    var now = new Date();
    mSel.value = String(now.getMonth() + 1);
    dSel.value = String(now.getDate());
    function render() {
      var m = parseInt(mSel.value, 10), d = parseInt(dSel.value, 10);
      var daysInMonth = new Date(now.getFullYear(), m, 0).getDate();
      if (d > daysInMonth) { d = daysInMonth; dSel.value = String(d); }
      var md = pad2(m) + '.' + pad2(d);
      var list = BY_MD.get(md) || [];
      if (!list.length) {
        var nearest = Object.keys(BY_MD).sort(function (a, b) {
          var da = Math.abs((parseInt(a.slice(0, 2), 10) - m) * 31 + (parseInt(a.slice(3), 10) - d));
          var db = Math.abs((parseInt(b.slice(0, 2), 10) - m) * 31 + (parseInt(b.slice(3), 10) - d));
          return da - db;
        })[0];
        grid.innerHTML = '<div class="tf-empty-note">' + esc(md) + ' 暂无同日诗作。' + (nearest ? '可试试 <button type="button" class="tf-btn-mini" data-tf-md="' + esc(nearest) + '">' + esc(nearest) + '</button>' : '') + '</div>';
        return;
      }
      grid.innerHTML = list.map(function (p) {
        return '<article class="tf-cy-card">' +
          '<span class="tf-cy-year">' + p.year + ' 年</span>' +
          '<h3><a href="' + poemUrl(p) + '">' + esc(p.title) + '</a></h3>' +
          '<p class="tf-cy-date">' + esc(p.date) + ' · 文 / 冰雪 · 第 ' + esc(p.id) + ' 首</p>' +
          '<p class="tf-cy-excerpt">' + esc(excerpt(p, 2)) + '</p>' +
          '<div class="tf-cy-foot">' +
            '<a class="tf-btn-mini" href="' + poemUrl(p) + '">品读全文 →</a>' +
            '<button type="button" class="tf-btn-mini" data-tf-hero="' + esc(p.id) + '">设为今日诗笺</button>' +
          '</div></article>';
      }).join('');
    }
    mSel.addEventListener('change', render);
    dSel.addEventListener('change', render);
    grid.addEventListener('click', function (e) {
      var mdBtn = e.target.closest('[data-tf-md]');
      if (mdBtn) {
        var md = mdBtn.getAttribute('data-tf-md');
        mSel.value = String(parseInt(md.slice(0, 2), 10));
        dSel.value = String(parseInt(md.slice(3), 10));
        render();
      }
    });
    render();
  }

    /* ---------- 二十四节气 × 原创诗词 ---------- */
  // 2019–2030 年节气日期采用香港天文台公历农历对照表；范围外回退到常用公式
  var SOLAR_DATES = {
    2019: [5,20,4,19,6,21,5,20,6,21,6,21,7,23,8,23,8,23,8,24,8,22,7,22],
    2020: [6,20,4,19,5,20,4,19,5,20,5,21,6,22,7,22,7,22,8,23,7,22,7,21],
    2021: [5,20,3,18,5,20,4,20,5,21,5,21,7,22,7,23,7,23,8,23,7,22,7,21],
    2022: [5,20,4,19,5,20,5,20,5,21,6,21,7,23,7,23,7,23,8,23,7,22,7,22],
    2023: [5,20,4,19,6,21,5,20,6,21,6,21,7,23,8,23,8,23,8,24,8,22,7,22],
    2024: [6,20,4,19,5,20,4,19,5,20,5,21,6,22,7,22,7,22,8,23,7,22,6,21],
    2025: [5,20,3,18,5,20,4,20,5,21,5,21,7,22,7,23,7,23,8,23,7,22,7,21],
    2026: [5,20,4,18,5,20,5,20,5,21,5,21,7,23,7,23,7,23,8,23,7,22,7,22],
    2027: [5,20,4,19,6,21,5,20,6,21,6,21,7,23,8,23,8,23,8,23,7,22,7,22],
    2028: [6,20,4,19,5,20,4,19,5,20,5,21,6,22,7,22,7,22,8,23,7,22,6,21],
    2029: [5,20,3,18,5,20,4,20,5,21,5,21,7,22,7,23,7,23,8,23,7,22,7,21],
    2030: [5,20,4,18,5,20,5,20,5,21,5,21,7,23,7,23,7,23,8,23,7,22,7,22]
  };
  var SOLAR = [
    ['小寒', ['小寒', '腊八', '三九'], 5.4055, 1],
    ['大寒', ['大寒', '岁暮', '年关', '冰霜'], 20.12, 1],
    ['立春', ['立春', '春信', '早春', '初春'], 3.87, 2],
    ['雨水', ['雨水', '春雨', '细雨', '润物', '微雨'], 18.73, 2],
    ['惊蛰', ['惊蛰', '春雷', '蛰伏', '虫鸣'], 5.63, 3],
    ['春分', ['春分', '仲春', '平分', '昼夜平分', '燕归', '柳绿'], 20.646, 3],
    ['清明', ['清明', '踏青', '扫墓', '祭祖', '杏花'], 4.81, 4],
    ['谷雨', ['谷雨', '牡丹', '新苗', '茶芽', '雨生'], 20.1, 4],
    ['立夏', ['立夏', '初夏', '槐花', '石榴'], 5.52, 5],
    ['小满', ['小满', '麦浪', '麦穗', '饱满', '蚕'], 21.04, 5],
    ['芒种', ['芒种', '插秧', '麦收', '农忙', '梅雨'], 5.678, 6],
    ['夏至', ['夏至', '日长', '荷风', '蝉鸣', '蝉声'], 21.37, 6],
    ['小暑', ['小暑', '纳凉', '荷风', '蝉声', '三伏'], 7.108, 7],
    ['大暑', ['大暑', '骄阳', '暑气', '三伏', '酷暑'], 22.83, 7],
    ['立秋', ['立秋', '初秋', '秋风', '梧桐', '秋凉'], 7.5, 8],
    ['处暑', ['处暑', '暑退', '秋凉', '稻熟', '云淡'], 23.13, 8],
    ['白露', ['白露', '秋晓', '蒹葭', '微凉', '露白'], 7.646, 9],
    ['秋分', ['秋分', '桂花', '月圆', '丰收', '秋色'], 23.042, 9],
    ['寒露', ['寒露', '秋深', '霜初', '菊花', '露寒'], 8.318, 10],
    ['霜降', ['霜降', '红叶', '枫叶', '秋深', '霜叶'], 23.438, 10],
    ['立冬', ['立冬', '初冬', '寒风', '炉火', '冬来'], 7.438, 11],
    ['小雪', ['小雪', '初雪', '寒云', '梅花'], 22.36, 11],
    ['大雪', ['大雪', '银装', '冰封', '瑞雪', '雪满'], 7.18, 12],
    ['冬至', ['冬至', '一阳', '饺子', '数九', '长夜'], 21.94, 12]
  ].map(function (x, idx) { return { name: x[0], words: x[1], c: x[2], month: x[3], idx: idx }; });
  function solarDay(term, year) {
    var row = SOLAR_DATES[year];
    if (row && row.length === 24) return row[term.idx];
    var y = year % 100;
    var leak = Math.floor((y - 1) / 4);
    if (term.name === '小寒' || term.name === '大寒') leak = Math.floor(y / 4);
    return Math.floor(y * 0.2422 + term.c) - leak;
  }
  function dateOffset(year, month, day, refMonth, refDay) {
    var a = new Date(year, month - 1, day);
    var b = new Date(year, refMonth - 1, refDay);
    return Math.round((a - b) / 86400000);
  }
  function hasAnyWord(text, words) {
    for (var i = 0; i < words.length; i++) if (text.indexOf(words[i]) >= 0) return true;
    return false;
  }
  function solarMatches(term) {
    var scored = [];
    POEMS.forEach(function (p) {
      if (!p.year || !p.month || !p.day) return;
      var day = solarDay(term, p.year);
      if (!day || Math.abs(dateOffset(p.year, p.month, p.day, term.month, day)) > 3) return;
      var text = p.title + '\n' + p.body;
      var score = 0;
      if (p.title.indexOf(term.name) >= 0) score += 8;
      if (p.body.indexOf(term.name) >= 0) score += 4;
      term.words.forEach(function (w) {
        if (p.title.indexOf(w) >= 0) score += 2;
        else if (p.body.indexOf(w) >= 0) score += 1;
      });
      if (score > 0) scored.push({ p: p, score: score });
    });
    scored.sort(function (a, b) { return b.score - a.score || b.p.date.localeCompare(a.p.date); });
    return scored.map(function (x) { return x.p; });
  }
  function initSolar() {
    var rail = $('#tfSolarRail'), box = $('#tfSolarResult');
    if (!rail || !box) return;
    var state = { term: '立春', shown: 12 };
    function render(termName) {
      if (termName) {
        if (termName !== state.term) state.shown = 12;
        state.term = termName;
      }
      var term = SOLAR.filter(function (x) { return x.name === state.term; })[0] || SOLAR[0];
      state.term = term.name;
      $$('.tf-solar-btn', rail).forEach(function (b) {
        var on = b.getAttribute('data-solar') === term.name;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var all = solarMatches(term);
      var total = all.length;
      var list = all.slice(0, state.shown);
      var nowYear = new Date().getFullYear();
      var dateLabel = nowYear + '年' + term.month + '月' + solarDay(term, nowYear) + '日';
      if (!total) {
        box.innerHTML = '<p class="tf-solar-head">「' + esc(term.name) + '」约 ' + dateLabel + '</p><p class="tf-empty-note">暂无匹配诗作，换个节气看看。</p>';
        return;
      }
      box.innerHTML = '<p class="tf-solar-head">「' + esc(term.name) + '」约 ' + dateLabel + ' · 共 ' + total + ' 首原创诗，展示前 ' + list.length + ' 首（按创作日期前后 3 天、标题与正文含节气名或强相关词匹配）</p>' +
        '<div class="tf-solar-grid">' + list.map(function (p) {
          return '<article class="tf-solar-card">' +
            '<h4><a href="' + poemUrl(p) + '">' + esc(p.title) + '</a></h4>' +
            '<p>' + esc(excerpt(p, 3)) + '</p>' +
            '<div class="tf-mini-actions">' +
              '<a class="tf-btn-mini" href="' + poemUrl(p) + '">读全文 →</a>' +
              '<button type="button" class="tf-btn-mini" data-tf-hero="' + esc(p.id) + '">设为今日诗笺</button>' +
            '</div></article>';
        }).join('') + '</div>' +
        (list.length < total ? '<div class="load-more-row"><button type="button" class="btn btn-outline" data-tf-solar-more>再看 12 首</button></div>' : '');
    }
    rail.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-solar]');
      if (btn) render(btn.getAttribute('data-solar'));
    });
    box.addEventListener('click', function (e) {
      if (e.target.closest('[data-tf-solar-more]')) {
        state.shown += 12;
        render();
      }
    });
    render('立春');
  }

  /* ---------- 节庆日轴 × 原创诗词 ----------
     节日定义为固定节庆常识，匹配数量与诗作全部来自实时诗库 */
  var FESTIVALS = [
    { name: '元旦', md: '01.01', words: ['元旦', '元日', '新年', '新岁', '岁首', '迎新'] },
    { name: '春节', lunarDates: { 2019: '02.05', 2020: '01.25', 2021: '02.12', 2022: '02.01', 2023: '01.22', 2024: '02.10', 2025: '01.29', 2026: '02.17', 2027: '02.06', 2028: '01.26', 2029: '02.13', 2030: '02.03' }, words: ['春节', '除夕', '新春', '过年', '年夜', '爆竹', '拜年', '春联', '守岁', '年味'] },
    { name: '五一', md: '05.01', words: ['五一', '劳动节', '劳动者', '工装', '劳模'] },
    { name: '六一', md: '06.01', words: ['六一', '儿童节', '幼儿园', '小朋友', '童趣', '童稚', '童年'] },
    { name: '七一', md: '07.01', words: ['七一', '建党', '党旗', '红船', '南湖', '党的生日'] },
    { name: '八一', md: '08.01', words: ['八一', '建军', '军旗', '解放军', '军营', '军魂'] },
    { name: '教师节', md: '09.10', words: ['教师节', '恩师', '老师', '师恩', '讲台', '粉笔', '园丁', '桃李'] },
    { name: '毛主席纪念日', md: '09.09', words: ['毛主席', '毛泽东', '主席', '缅怀主席', '纪念主席', '逝世', '忌日', '祭日'] },
    { name: '中秋节', lunarDates: { 2019: '09.13', 2020: '10.01', 2021: '09.21', 2022: '09.10', 2023: '09.29', 2024: '09.17', 2025: '10.06', 2026: '09.25', 2027: '09.15', 2028: '10.03', 2029: '09.22', 2030: '09.12' }, words: ['中秋', '月饼', '婵娟', '赏月', '月圆', '团圆', '桂香', '桂花'] },
    { name: '十一', md: '10.01', words: ['十一', '国庆', '国庆节', '华诞', '国泰民安'] },
    { name: '重阳节', lunarDates: { 2019: '10.07', 2020: '10.25', 2021: '10.14', 2022: '10.04', 2023: '10.23', 2024: '10.11', 2025: '10.29', 2026: '10.18', 2027: '10.08', 2028: '10.26', 2029: '10.16', 2030: '10.05' }, words: ['重阳', '登高', '茱萸', '敬老', '九日'] },
    { name: '毛主席诞辰日', md: '12.26', words: ['毛主席', '毛泽东', '主席', '诞辰', '寿辰', '生辰', '韶山'] }
  ];

  function festivalMatches(fest) {
    var scored = [];
    POEMS.forEach(function (p) {
      if (!p.year || !p.month || !p.day) return;
      var md = fest.md || (fest.lunarDates && fest.lunarDates[p.year]);
      if (!md) return;
      var parts = md.split('.');
      var refMonth = parseInt(parts[0], 10), refDay = parseInt(parts[1], 10);
      if (Math.abs(dateOffset(p.year, p.month, p.day, refMonth, refDay)) > 3) return;
      var text = p.title + '\n' + p.body;
      var score = 0;
      if (p.title.indexOf(fest.name) >= 0) score += 8;
      if (p.body.indexOf(fest.name) >= 0) score += 4;
      fest.words.forEach(function (w) {
        if (p.title.indexOf(w) >= 0) score += 2;
        else if (p.body.indexOf(w) >= 0) score += 1;
      });
      if (score > 0) scored.push({ p: p, score: score });
    });
    scored.sort(function (a, b) { return b.score - a.score || b.p.date.localeCompare(a.p.date); });
    return scored.map(function (x) { return x.p; });
  }

  function initFestival() {
    var rail = $('#tfFestivalRail'), box = $('#tfFestivalResult');
    if (!rail || !box) return;
    var state = { name: '元旦', shown: 12 };
    function render(name) {
      if (name) {
        if (name !== state.name) state.shown = 12;
        state.name = name;
      }
      var fest = FESTIVALS.filter(function (x) { return x.name === state.name; })[0] || FESTIVALS[0];
      state.name = fest.name;
      $$('.tf-festival-btn', rail).forEach(function (b) {
        var on = b.getAttribute('data-festival') === fest.name;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var all = festivalMatches(fest);
      var total = all.length;
      var list = all.slice(0, state.shown);
      if (!total) {
        box.innerHTML = '<p class="tf-solar-head">「' + esc(fest.name) + '」</p><p class="tf-empty-note">暂无匹配诗作，换个节庆日看看。</p>';
        return;
      }
      var dateNote = fest.lunarDates ? '（按创作日期与当年农历节日前后 3 天、标题与正文强相关词匹配）' : '（按创作日期前后 3 天、标题与正文强相关词匹配）';
      box.innerHTML = '<p class="tf-solar-head">「' + esc(fest.name) + '」共 ' + total + ' 首原创诗，展示前 ' + list.length + ' 首' + dateNote + '</p>' +
        '<div class="tf-solar-grid">' + list.map(function (p) {
          return '<article class="tf-solar-card">' +
            '<h4><a href="' + poemUrl(p) + '">' + esc(p.title) + '</a></h4>' +
            '<p>' + esc(excerpt(p, 3)) + '</p>' +
            '<div class="tf-mini-actions">' +
              '<span class="tf-mini-date">' + esc(p.date) + '</span>' +
              '<a class="tf-btn-mini" href="' + poemUrl(p) + '">读全文 →</a>' +
              '<button type="button" class="tf-btn-mini" data-tf-hero="' + esc(p.id) + '">设为今日诗笺</button>' +
            '</div></article>';
        }).join('') + '</div>' +
        (list.length < total ? '<div class="load-more-row"><button type="button" class="btn btn-outline" data-tf-festival-more>再看 12 首</button></div>' : '');
    }
    rail.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-festival]');
      if (btn) render(btn.getAttribute('data-festival'));
    });
    box.addEventListener('click', function (e) {
      if (e.target.closest('[data-tf-festival-more]')) {
        state.shown += 12;
        render();
      }
    });
    render('元旦');
  }

/* ---------- 原文／赏析／朗诵双栏对照 ---------- */
  var analysisCache = new Map();
  var compareState = { poem: null, recite: null, analysis: null, req: 0 };
  var cmpReciteAudio = new Audio();
  var cmpAnalysisAudio = new Audio();
  cmpReciteAudio.preload = 'none';
  cmpAnalysisAudio.preload = 'none';

  function stopPageAudio() {
    safe(function () {
      if (window.BXApp && typeof window.BXApp.stopAllAudio === 'function') {
        window.BXApp.stopAllAudio();
      } else {
        $('audio').forEach(function (a) { try { a.pause(); } catch (e) {} });
        var pp = $('#playerPlay'), pb = $('#playerBar');
        if (pp && pb && !pb.hidden && pp.textContent.indexOf('❚❚') >= 0) pp.click();
        var ap = $('#analysisPlay');
        if (ap && ap.textContent.indexOf('❚❚') >= 0) ap.click();
      }
      try { cmpReciteAudio.pause(); } catch (e) {}
      try { cmpAnalysisAudio.pause(); } catch (e) {}
      updateCompareButtons();
    });
  }
  function updateCompareButtons() {
    var r = $('#tfCompareRecite'), a = $('#tfCompareAnalysisAudio'), st = $('#tfCompareStatus');
    if (r) r.textContent = (cmpReciteAudio && !cmpReciteAudio.paused) ? '❚❚ 暂停朗诵' : '▶ 听朗诵';
    if (a) a.textContent = (cmpAnalysisAudio && !cmpAnalysisAudio.paused) ? '❚❚ 暂停赏析录音' : '▶ 听赏析录音';
    if (st && compareState.poem) st.textContent = '《' + compareState.poem.title + '》· 朗诵与赏析录音互斥播放';
  }
  function playCompareUrls(kind) {
    var p = compareState.poem;
    if (!p || !window.BXBridge) return;
    var isRecite = kind === 'recite';
    var audioEl = isRecite ? cmpReciteAudio : cmpAnalysisAudio;
    var otherEl = isRecite ? cmpAnalysisAudio : cmpReciteAudio;
    var status = $('#tfCompareStatus');
    stopPageAudio();
    try { otherEl.pause(); otherEl.removeAttribute('src'); } catch (e) {}
    updateCompareButtons();
    if (!audioEl.paused) { audioEl.pause(); updateCompareButtons(); return; }
    var urls = isRecite ? window.BXBridge.audioUrls(p.id) : window.BXBridge.analysisAudioUrls(p.id);
    if (!urls || !urls.length) { if (status) status.textContent = '暂无可播放音频，离线浏览仍可读原文'; return; }
    var idx = 0;
    function attempt() {
      if (idx >= urls.length) {
        if (status) status.textContent = '音频暂不可用（可能离线或尚无录音），原文与赏析仍可阅读';
        updateCompareButtons();
        return;
      }
      var url = urls[idx++];
      if (status) status.textContent = '正在加载' + (isRecite ? '朗诵' : '赏析录音') + '…';
      try {
        audioEl.src = url;
        audioEl.load();
        var pr = audioEl.play();
        if (pr && typeof pr.catch === 'function') {
          pr.catch(function () { /* 自动播放被拒或断网：静默降级，不弹错误框 */ });
        }
      } catch (e) { attempt(); }
    }
    audioEl.onerror = function () { attempt(); };
    audioEl.onplay = function () { if (status) status.textContent = '正在播放' + (isRecite ? '朗诵' : '赏析录音'); updateCompareButtons(); };
    audioEl.onpause = function () { updateCompareButtons(); };
    audioEl.onended = function () { updateCompareButtons(); };
    attempt();
  }
  function loadCompareAnalysis(p, req) {
    var box = $('#tfCompareAnalysis');
    if (!box) return;
    var missingIds = (window.BX_MEDIA_INDEX && Array.isArray(window.BX_MEDIA_INDEX.analysis_missing)) ? window.BX_MEDIA_INDEX.analysis_missing.map(String) : [];
    if (missingIds.indexOf(String(p.id)) >= 0) {
      box.innerHTML = '<div class="tf-compare-empty"><strong>这首诗词的解析内容正在整理中</strong><span>稍后再来查看，原文仍可正常阅读。</span></div>';
      return;
    }
    if (analysisCache.has(p.id)) {
      box.textContent = analysisCache.get(p.id);
      return;
    }
    box.innerHTML = '<div class="tf-compare-empty"><strong>正在翻开赏析…</strong><span>赏析来自线上音频站，离线时不影响阅读原文。</span></div>';
    var loader = (window.BXBridge && typeof window.BXBridge.fetchAnalysis === 'function')
      ? window.BXBridge.fetchAnalysis(p.id, 4500)
      : Promise.reject(new Error('no-bridge'));
    Promise.resolve(loader).then(function (text) {
      if (req !== compareState.req) return;
      var cleanText = clean(text);
      if (!cleanText) throw new Error('empty');
      analysisCache.set(p.id, cleanText);
      box.textContent = cleanText;
    }).catch(function () {
      if (req !== compareState.req) return;
      box.innerHTML = '<div class="tf-compare-empty"><strong>暂无赏析</strong><span>这首诗词暂时没有可加载的赏析内容（离线或尚未收录），可先读左侧原文。</span></div>';
    });
  }
  function selectComparePoem(p) {
    if (!p) return;
    compareState.poem = p;
    compareState.req++;
    safe(function () {
      try { cmpReciteAudio.pause(); } catch (e) {}
      try { cmpAnalysisAudio.pause(); } catch (e) {}
      var sel = $('#tfComparePoem');
      if (sel) sel.value = p.id;
      var orig = $('#tfCompareOriginal');
      if (orig) orig.textContent = p.title + '\n文 / 冰雪　·　创作于 ' + p.date + '\n\n' + p.body;
      var link = $('#tfCompareLink');
      if (link) link.href = poemUrl(p);
      updateCompareButtons();
      loadCompareAnalysis(p, compareState.req);
    });
  }
  function initCompare() {
    var sel = $('#tfComparePoem');
    if (!sel) return;
    sel.innerHTML = POEMS.map(function (p) {
      return '<option value="' + esc(p.id) + '">' + esc(p.date + ' · ' + p.title) + '</option>';
    }).join('');
    sel.addEventListener('change', function () {
      var p = BY_ID.get(sel.value);
      if (p) selectComparePoem(p);
    });
    $('#tfCompareRecite').addEventListener('click', function () { playCompareUrls('recite'); });
    $('#tfCompareAnalysisAudio').addEventListener('click', function () { playCompareUrls('analysis'); });
    window.addEventListener('bx:audio:play', function (e) {
      if (e && e.detail && e.detail.source === 'compare') return;
      try { cmpReciteAudio.pause(); } catch (err) {}
      try { cmpAnalysisAudio.pause(); } catch (err) {}
      updateCompareButtons();
    });
    window.addEventListener('bx:hero', function (e) {
      var p = fromAppPoem(e && e.detail && e.detail.poem);
      var selEl = $('#tfComparePoem');
      if (p && selEl && BY_ID.has(p.id)) selectComparePoem(p);
    });
    selectComparePoem(heroPoem() || POEMS[0]);
  }

  /* ---------- 趣味互动 ---------- */
  var quizData = null;
  var quizLoading = null;
  var dailyQuestion = null;
  function loadQuizData() {
    if (quizData) return Promise.resolve(quizData);
    if (quizLoading) return quizLoading;
    quizLoading = new Promise(function (resolve, reject) {
      if (window.BX_POEM_QUIZ) { quizData = window.BX_POEM_QUIZ; resolve(quizData); return; }
      var s = document.createElement('script');
      s.src = 'data/poemQuiz.js';
      s.async = true;
      s.onload = function () {
        if (window.BX_POEM_QUIZ) { quizData = window.BX_POEM_QUIZ; resolve(quizData); }
        else reject(new Error('quiz-empty'));
      };
      s.onerror = function () { reject(new Error('quiz-load-failed')); };
      document.head.appendChild(s);
    });
    return quizLoading;
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function renderDaily(forceRandom) {
    var stage = $('#tfDailyStage');
    if (!stage) return;
    if (!quizData || !Array.isArray(quizData.q) || !quizData.q.length) {
      stage.innerHTML = '<div class="tf-empty-note">题库暂不可用，可继续玩「诗句填空」。</div>';
      return;
    }
    var idx = forceRandom ? Math.floor(Math.random() * quizData.q.length) : (hashStr('bx-daily-' + dateStamp()) % quizData.q.length);
    var raw = quizData.q[idx];
    var answer = String(raw[2] || '').trim();
    var distractors = Array.isArray(raw[3]) ? raw[3] : [raw[3]];
    var opts = shuffle([answer].concat(distractors.filter(function (x) { return String(x).trim() && String(x).trim() !== answer; }).map(function (x) { return String(x).trim(); })).slice(0, 4));
    dailyQuestion = { answer: answer, note: String(raw[4] || ''), tag: String(raw[0] || '') };
    stage.innerHTML = '<p class="tf-fun-q">' + esc(String(raw[1] || '')) + '</p>' +
      '<div class="tf-fun-opts">' + opts.map(function (o, i) {
        return '<button type="button" class="tf-fun-opt" data-tf-daily-opt="' + i + '">' + String.fromCharCode(65 + i) + '. ' + esc(o) + '</button>';
      }).join('') + '</div><div class="tf-daily-feedback"></div>';
    stage._tfOpts = opts;
    $('#tfDailyNext').hidden = false;
  }
  function initFunDaily() {
    var stage = $('#tfDailyStage');
    var start = $('#tfDailyStart'), next = $('#tfDailyNext');
    if (!stage || !start) return;
    function loadAndRender(random) {
      stage.innerHTML = '<div class="tf-empty-note">正在翻开今日题库…</div>';
      loadQuizData().then(function () { renderDaily(random); }).catch(function () {
        stage.innerHTML = '<div class="tf-empty-note">题库暂不可用（离线浏览），可继续玩「诗句填空」。</div>';
      });
    }
    start.addEventListener('click', function () { loadAndRender(false); });
    if (next) next.addEventListener('click', function () { loadAndRender(true); });
    stage.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-tf-daily-opt]');
      if (!btn || !dailyQuestion) return;
      var opts = stage._tfOpts || [];
      var val = opts[parseInt(btn.getAttribute('data-tf-daily-opt'), 10)] || '';
      var right = val === dailyQuestion.answer;
      $$('.tf-fun-opt', stage).forEach(function (b) {
        var v = opts[parseInt(b.getAttribute('data-tf-daily-opt'), 10)];
        if (v === dailyQuestion.answer) b.classList.add('is-right');
        else if (b === btn) b.classList.add('is-wrong');
        b.disabled = true;
      });
      var fb = $('.tf-daily-feedback', stage);
      if (fb) fb.innerHTML = '<p class="tf-fun-feedback"><b>' + (right ? '答对了！' : '再想想～') + '</b> 正确答案：' + esc(dailyQuestion.answer) + (dailyQuestion.note ? '<br>' + esc(dailyQuestion.note.slice(0, 160)) : '') + '</p>';
    });
    // 懒加载：进入视口时才加载题库
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries.some(function (x) { return x.isIntersecting; })) {
          io.disconnect();
          loadQuizData().then(function () { renderDaily(false); }).catch(function () {});
        }
      }, { threshold: 0.12 });
      io.observe($('#fun') || stage);
    }
  }

  var classicPoems = null;
  var classicLoading = null;
  function loadScriptOnce(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('classic-load-failed')); };
      document.head.appendChild(s);
    });
  }
  function buildClassicPoems() {
    var out = [];
    function addSet(set, source, sourceLabel, page, genreFallback) {
      if (!set || !Array.isArray(set.poems)) return;
      set.poems.forEach(function (p) {
        var lines = (Array.isArray(p.body) ? p.body : String(p.body || '').split('\n')).map(function (x) { return clean(x); }).filter(Boolean);
        if (!lines.length || !p.title) return;
        out.push({
          source: source, sourceLabel: sourceLabel, page: page,
          id: String(p.id || ''), title: clean(p.title), author: clean(p.author || ''),
          genre: clean(p.genre || genreFallback), lines: lines,
          body: lines.join('\n'), date: ''
        });
      });
    }
    addSet(window.BX_TANGSHI, 'tangshi', '唐诗三百首', 'tangshi.html', '唐诗');
    addSet(window.BX_SONGCI, 'songci', '宋词三百首', 'songci.html', '宋词');
    return out;
  }
  function loadClassics() {
    if (classicPoems) return Promise.resolve(classicPoems);
    if (classicLoading) return classicLoading;
    var waits = [];
    if (!window.BX_TANGSHI) waits.push(loadScriptOnce('data/tangshi.js?v=1'));
    if (!window.BX_SONGCI) waits.push(loadScriptOnce('data/songci.js?v=1'));
    classicLoading = Promise.all(waits).then(function () {
      classicPoems = buildClassicPoems();
      if (!classicPoems.length) throw new Error('classic-empty');
      return classicPoems;
    });
    classicLoading.catch(function () { classicLoading = null; });
    return classicLoading;
  }
  function classicLineValid(l) {
    return l && l.replace(/[^\u4e00-\u9fa5]/g, '').length >= 5 && l.indexOf('注') !== 0 && l.indexOf('：') < 0 && !/[（(]/.test(l);
  }
  function classicRandomSegment(pool, exclude) {
    for (var k = 0; k < 160; k++) {
      var q = classicPoems[Math.floor(Math.random() * classicPoems.length)];
      var l = q.lines[Math.floor(Math.random() * q.lines.length)] || '';
      for (var j = 0; j < l.length - 1; j++) {
        var seg = l.slice(j, j + 2);
        if (/^[\u4e00-\u9fa5]{2}$/.test(seg) && seg !== exclude && (!pool || pool.indexOf(seg) < 0)) return seg;
      }
    }
    return '';
  }
  function classicLink(p) {
    return p.page + '#' + encodeURIComponent(p.id);
  }
  var blankState = null;
  function newBlank() {
    var stage = $('#tfBlankStage');
    if (!stage) return;
    if (!classicPoems) {
      stage.innerHTML = '<div class="tf-empty-note">正在翻开《唐诗三百首》《宋词三百首》…</div>';
      loadClassics().then(function () { newBlank(); }).catch(function () {
        stage.innerHTML = '<div class="tf-empty-note">唐宋诗词题库暂时加载失败，请检查网络后再试。</div>';
      });
      return;
    }
    if (!classicPoems.length) { stage.innerHTML = '<div class="tf-empty-note">唐宋诗词题库暂不可用。</div>'; return; }
    blankState = null;
    for (var tries = 0; tries < 80; tries++) {
      var p = classicPoems[Math.floor(Math.random() * classicPoems.length)];
      var candidates = p.lines.filter(classicLineValid);
      if (!candidates.length) continue;
      var line = candidates[Math.floor(Math.random() * candidates.length)];
      var pos = -1;
      for (var i = 1; i <= line.length - 3; i++) {
        if (/^[\u4e00-\u9fa5]{2}$/.test(line.slice(i, i + 2))) { pos = i; break; }
      }
      if (pos < 0) continue;
      var answer = line.slice(pos, pos + 2);
      var pool = [];
      for (var k = 0; k < 160 && pool.length < 3; k++) {
        var seg = classicRandomSegment(pool, answer);
        if (!seg) continue;
        if (pool.indexOf(seg) < 0) pool.push(seg);
      }
      if (pool.length < 3) continue;
      blankState = { poem: p, line: line, answer: answer };
      var opts = shuffle([answer].concat(pool));
      stage.innerHTML = '<p class="tf-fun-q">' + esc(line.slice(0, pos)) + '<b style="color:var(--tf-seal)">＿＿</b>' + esc(line.slice(pos + 2)) + '</p>' +
        '<p style="font-size:12px;color:var(--tf-ink-soft);margin:0 0 10px">题库：' + esc(p.sourceLabel) + ' · ' + esc(p.author) + ' · ' + esc(p.genre) + '</p>' +
        '<div class="tf-fun-opts">' + opts.map(function (o, i) {
          return '<button type="button" class="tf-fun-opt" data-tf-blank-opt="' + i + '">' + String.fromCharCode(65 + i) + '. ' + esc(o) + '</button>';
        }).join('') + '</div><div class="tf-blank-feedback"></div>';
      stage._tfOpts = opts;
      return;
    }
    stage.innerHTML = '<div class="tf-empty-note">暂时没有抽到合适的诗句，再点一次试试。</div>';
  }
  function initFunBlank() {
    var btn = $('#tfBlankStart'), stage = $('#tfBlankStage');
    if (!btn || !stage) return;
    btn.addEventListener('click', newBlank);
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tf-blank-opt]');
      if (!b || !blankState) return;
      var opts = stage._tfOpts || [];
      var val = opts[parseInt(b.getAttribute('data-tf-blank-opt'), 10)] || '';
      var right = val === blankState.answer;
      $$('.tf-fun-opt', stage).forEach(function (x) {
        var v = opts[parseInt(x.getAttribute('data-tf-blank-opt'), 10)];
        if (v === blankState.answer) x.classList.add('is-right');
        else if (x === b) x.classList.add('is-wrong');
        x.disabled = true;
      });
      var fb = $('.tf-blank-feedback', stage);
      if (fb) fb.innerHTML = '<p class="tf-fun-feedback"><b>' + (right ? '填对了！' : '差一点～') + '</b> 原句：' + esc(blankState.line) + '<br>出自 <a href="' + classicLink(blankState.poem) + '" style="color:var(--tf-seal)">《' + esc(blankState.poem.title) + '》</a> · ' + esc(blankState.poem.author) + ' · ' + esc(blankState.poem.sourceLabel) + '</p>';
    });
  }

  var feihuaScore = 0;
  var feihuaUsed = new Set();
  var feihuaSeen = new Set();
  var feihuaCache = new Map();
  function feihuaFind(ch) {
    if (feihuaCache.has(ch)) return feihuaCache.get(ch);
    var out = [];
    (classicPoems || []).forEach(function (p) {
      p.lines.forEach(function (line) {
        if (line.indexOf(ch) >= 0 && line.indexOf('注') !== 0) out.push({ line: line, poem: p });
      });
    });
    feihuaCache.set(ch, out);
    return out;
  }
  function initFunFeihua() {
    var inp = $('#tfFeihuaInput'), go = $('#tfFeihuaGo'), stage = $('#tfFeihuaStage');
    if (!inp || !go || !stage) return;
    function play() {
      var ch = clean(inp.value).slice(0, 1);
      if (!/^[\u4e00-\u9fa5]$/.test(ch)) { stage.innerHTML = '<div class="tf-empty-note">请输入一个汉字，例如：春、雪、月。</div>'; return; }
      if (!classicPoems) {
        stage.innerHTML = '<div class="tf-empty-note">正在翻开《唐诗三百首》《宋词三百首》…</div>';
        loadClassics().then(function () { play(); }).catch(function () {
          stage.innerHTML = '<div class="tf-empty-note">唐宋诗词题库暂时加载失败，请检查网络后再试。</div>';
        });
        return;
      }
      var list = feihuaFind(ch);
      var newChar = !feihuaUsed.has(ch);
      var fresh = [];
      list.forEach(function (item) {
        var key = item.poem.source + ':' + item.poem.id + ':' + item.line;
        if (!feihuaSeen.has(key)) { feihuaSeen.add(key); fresh.push(item); }
      });
      feihuaUsed.add(ch);
      if (newChar) feihuaScore += fresh.length;
      var scoreEl = $('#tfFeihuaScore'), usedEl = $('#tfFeihuaUsed');
      if (scoreEl) scoreEl.textContent = String(feihuaScore);
      if (usedEl) usedEl.textContent = String(feihuaUsed.size);
      if (!list.length) {
        stage.innerHTML = '<p class="tf-fun-feedback">暂未找到含「' + esc(ch) + '」的唐宋诗词句子，换个字试试。</p>';
        return;
      }
      var shown = list.slice(0, 40);
      var gainNote = newChar ? ('+ ' + fresh.length + ' 分') : '该字已用过，不重复加分';
      stage.innerHTML = '<p class="tf-fun-feedback" style="margin-top:0">「<b>' + esc(ch) + '</b>」字令在唐诗宋词中共找到 <b>' + list.length + '</b> 句，' + gainNote + (list.length > shown.length ? '（展示前 ' + shown.length + ' 句）' : '') + '</p>' +
        shown.map(function (item) {
          var highlighted = esc(item.line).replace(new RegExp(esc(ch), 'g'), '<mark>' + esc(ch) + '</mark>');
          return '<div class="tf-feihua-line">' + highlighted + ' <a href="' + classicLink(item.poem) + '">《' + esc(item.poem.title) + '》</a> · ' + esc(item.poem.author) + ' · ' + esc(item.poem.sourceLabel) + '</div>';
        }).join('');
      inp.value = '';
      inp.focus();
    }
    go.addEventListener('click', play);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); play(); } });
  }

  /* ---------- A4 诗笺打印 ---------- */
  var printState = { poem: null, orient: 'horizontal' };
  function openPrint(p) {
    var modal = $('#printModal');
    if (!modal || !p) return;
    printState.poem = p;
    var title = $('#tfA4Title'), byline = $('#tfA4Byline'), body = $('#tfA4Body'), date = $('#tfA4Date');
    if (title) title.textContent = p.title;
    if (byline) byline.textContent = '文 / 冰雪　·　创作于 ' + p.date + '　·　第 ' + p.id + ' 首';
    if (body) body.textContent = p.body;
    if (date) date.textContent = p.date;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    applyOrient(printState.orient);
  }
  function closePrint() {
    var modal = $('#printModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (!$$('.modal-root').some(function (m) { return !m.hidden; })) document.body.classList.remove('modal-open');
  }
  function fitPrintSheet() {
    var sheet = $('#tfA4Sheet'), body = $('#tfA4Body');
    if (!sheet || !body) return;
    body.style.fontSize = '';
    if (!sheet.classList.contains('is-vertical')) return;
    var isSmall = window.matchMedia && window.matchMedia('(max-width: 720px)').matches;
    var fs = isSmall ? 16 : 19;
    while (fs > 7) {
      body.style.fontSize = fs + 'px';
      if (body.scrollWidth <= body.clientWidth + 1) break;
      fs -= 0.5;
    }
    body.style.fontSize = fs + 'px';
  }
  function applyOrient(o) {
    printState.orient = o === 'vertical' ? 'vertical' : 'horizontal';
    var sheet = $('#tfA4Sheet');
    if (sheet) sheet.classList.toggle('is-vertical', printState.orient === 'vertical');
    $$('.tf-orient-btn').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-tf-orient') === printState.orient);
    });
    fitPrintSheet();
    if (window.requestAnimationFrame) window.requestAnimationFrame(fitPrintSheet);
  }
  window.addEventListener('resize', function () {
    var pm = $('#printModal');
    if (pm && !pm.hidden) fitPrintSheet();
  });
  function poemFromShareModal() {
    if (window.BXApp && typeof window.BXApp.getSharePoem === 'function') {
      var sp = window.BXApp.getSharePoem();
      if (sp) return fromAppPoem(sp) || null;
    }
    var m = $('#shareModal');
    var t = m && $('.modal-title', m) ? $('.modal-title', m).textContent.trim() : '';
    return BY_ID.get(String(hashStr(t))) || POEMS.find(function (p) { return p.title === t; }) || heroPoem();
  }
  function injectSharePrintButton() {
    var m = $('#shareModal');
    if (!m || m.hidden) return;
    var actions = $('.share-actions', m);
    if (actions && !$('[data-tf-print="share"]', actions)) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-ghost';
      btn.setAttribute('data-tf-print', 'share');
      btn.textContent = '打印 A4 诗笺';
      actions.appendChild(btn);
    }
  }
  function initPrint() {
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-tf-print-close]')) { closePrint(); return; }
      var orient = e.target.closest('[data-tf-orient]');
      if (orient) { applyOrient(orient.getAttribute('data-tf-orient')); return; }
      if (e.target.closest('#tfPrintGo')) { safe(function () { window.print(); }); return; }
      var trigger = e.target.closest('[data-tf-print]');
      if (!trigger) return;
      var kind = trigger.getAttribute('data-tf-print');
      var p = kind === 'share' ? poemFromShareModal() : (kind === 'compare' ? compareState.poem : heroPoem());
      if (p) openPrint(p);
    });
    // 分享弹窗由 app.js 动态生成，注入 A4 打印入口
    var shareRoot = $('#shareModal');
    if (shareRoot && 'MutationObserver' in window) {
      new MutationObserver(function () { safe(injectSharePrintButton); })
        .observe(shareRoot, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    }
  }

  /* ---------- 兼容修复：焦点/Tab 陷阱、主题退出、优选 aria、quiz 暂停朗诵 ---------- */
  var lastOutsideFocus = null;
  function isInDialog(node) { return !!(node && node.closest && node.closest('[role="dialog"]')); }
  function focusables(dialog) {
    return $$( 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', dialog)
      .filter(function (el) { return el.offsetParent !== null || el.getClientRects().length > 0; });
  }
  function initDialogEnhancements() {
    document.addEventListener('focusin', function (e) {
      if (!isInDialog(e.target) && e.target !== document.body) lastOutsideFocus = e.target;
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var pm = $('#printModal');
        if (pm && !pm.hidden) { e.preventDefault(); closePrint(); return; }
      }
      if (e.key !== 'Tab') return;
      var dialog = e.target && e.target.closest ? e.target.closest('[role="dialog"]') : null;
      if (!dialog || dialog.closest('[hidden]')) return;
      var list = focusables(dialog);
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        e.preventDefault(); first.focus();
      }
    }, true);
    if ('MutationObserver' in window) {
      $$('.modal-root').forEach(function (root) {
        new MutationObserver(function () {
          if (root.hidden) {
            if ($$('.modal-root').every(function (m) { return m.hidden; }) && lastOutsideFocus && document.contains(lastOutsideFocus)) {
              setTimeout(function () {
                if ($$('.modal-root').every(function (m) { return m.hidden; }) && lastOutsideFocus && document.contains(lastOutsideFocus)) {
                  safe(function () { lastOutsideFocus.focus(); });
                }
              }, 0);
            }
          }
        }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
      });
    }
  }
  function syncPickTabs() {
    var tabs = $('#pickTabs');
    if (!tabs) return;
    $$('.pick-tab', tabs).forEach(function (btn) {
      btn.setAttribute('aria-selected', btn.classList.contains('is-active') ? 'true' : 'false');
    });
  }
  function initCompatFixes() {
    var themeHead = $('#themeFilterHead');
    if (themeHead) {
      themeHead.addEventListener('click', function (e) {
        if (!e.target.closest('#tfThemeExitBtn')) return;
        if (window.BXApp && typeof window.BXApp.resetFilters === 'function') { window.BXApp.resetFilters(); return; }
        var af = $('#activeFilters');
        if (!af) return;
        var helper = document.createElement('button');
        helper.type = 'button';
        helper.setAttribute('data-reset-library', '');
        helper.hidden = true;
        af.appendChild(helper);
        helper.click();
      });
    }
    var pickTabs = $('#pickTabs');
    if (pickTabs) {
      syncPickTabs();
      pickTabs.addEventListener('click', function () { setTimeout(syncPickTabs, 0); });
      if ('MutationObserver' in window) {
        new MutationObserver(syncPickTabs).observe(pickTabs, { attributes: true, childList: true, subtree: true, attributeFilter: ['class'] });
      }
    }
    var quizRoot = $('#quizModal');
    if ('MutationObserver' in window && quizRoot) {
      new MutationObserver(function () {
        if (!quizRoot.hidden) stopPageAudio();
      }).observe(quizRoot, { attributes: true, attributeFilter: ['hidden'] });
    }
    var navChallenge = $('#navChallenge');
    if (navChallenge) navChallenge.addEventListener('click', stopPageAudio);
    if (location.hash === '#challenge') setTimeout(stopPageAudio, 0);
  }

  /* ---------- 离线轻量提示 ---------- */
  var offlineShown = false;
  function showOfflineHint() {
    if (offlineShown) return;
    offlineShown = true;
    var el = $('#offlineHint');
    if (el) el.hidden = false;
  }
  function initOfflineHint() {
    if (navigator.onLine === false) showOfflineHint();
    window.addEventListener('offline', showOfflineHint);
    var toastEl = $('#toast');
    if (toastEl && 'MutationObserver' in window) {
      new MutationObserver(function () {
        var t = toastEl.textContent || '';
        if (t.indexOf('无法播放') >= 0 || t.indexOf('网络异常') >= 0) showOfflineHint();
      }).observe(toastEl, { childList: true, characterData: true, subtree: true });
    }
  }

  function initGlobalDelegation() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-tf-hero]');
      if (!btn) return;
      var p = BY_ID.get(btn.getAttribute('data-tf-hero'));
      if (p) setHeroPoem(p);
    });
    guardHeroNot19();
    var ht = $('#heroTitle');
    if (ht && 'MutationObserver' in window) {
      new MutationObserver(function () { safe(guardHeroNot19); }).observe(ht, { childList: true, characterData: true, subtree: true });
    }
  }

  function init() {
    safe(initGlobalDelegation);
    safe(initCalendar);
    safe(initCrossyears);
    safe(initSolar);
    safe(initFestival);
    safe(initCompare);
    safe(initFunDaily);
    safe(initFunBlank);
    // 飞花令接诗暂时停用：入口已注释，保留代码待后续完善
    // safe(initFunFeihua);
    safe(initPrint);
    safe(initDialogEnhancements);
    safe(initCompatFixes);
    safe(initOfflineHint);
    window.BXTangFeng = {
      poems: POEMS,
      setHeroPoem: setHeroPoem,
      openPrint: openPrint,
      stopPageAudio: stopPageAudio
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', safe(init));
  else safe(init);
})();
