(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var GENRE_GROUPS = ['七绝', '七律', '五绝', '五律'];
  var THEME_ORDER = [
    '家国情怀与时代歌咏',
    '山水田园与闲居雅趣',
    '亲情友情与人间至爱',
    '四时风光与节气流转',
    '羁旅思乡与行吟纪游',
    '感怀人生与自省述志',
    '咏物寄意与比兴抒怀',
    '怀古咏史与读文有感',
    '节日庆典与民俗风情',
    '唱和应酬与赠友之作'
  ];
  var THEME_TINTS = [
    { tint: '#fdeef0', accent: '#b23a4a' },
    { tint: '#edf7ef', accent: '#1e7a45' },
    { tint: '#fdf1f5', accent: '#a63b6b' },
    { tint: '#fff6e6', accent: '#9a6410' },
    { tint: '#eef5ff', accent: '#2f5fbf' },
    { tint: '#f4effc', accent: '#6b3fa0' },
    { tint: '#eaf7f7', accent: '#147a7a' },
    { tint: '#eef3ff', accent: '#3556b0' },
    { tint: '#fdf4ec', accent: '#a05a1c' },
    { tint: '#f1f9e8', accent: '#4d7a14' }
  ];
  var PAGE_SIZE = 12;
  var PICK_PAGE_SIZE = 6;
  var ICONS = {
    rank: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V9m8 10V5m8 14v-7"/></svg>',
    book: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z"/><path d="M4 19a2 2 0 0 1 2-2h14"/></svg>',
    player: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/></svg>',
    study: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-5 9 5-9 5-9-5Z"/><path d="M7 11.5V16c2.8 2 7.2 2 10 0v-4.5"/></svg>',
    home: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/></svg>',
    chat: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v7A2.5 2.5 0 0 1 17.5 15H10l-5 4v-4H6.5A2.5 2.5 0 0 1 4 12.5v-7Z"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>',
    ai: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg>',
    scroll: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
    music: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>'
  };
  var FEATURES = [
    { key: 'youxuan', title: '诗词优选', desc: '', icon: 'rank' },
    { key: 'poems', title: '诗词目录', desc: '', icon: 'book' },
    { key: 'player', title: '视频播放厅', desc: '爷孙诗语 · 爷孙健身', icon: 'player', videoLinks: true },
    { key: 'tangshi', title: '唐诗300首', desc: '', icon: 'scroll' },
    { key: 'songci', title: '宋词300首', desc: '', icon: 'music' },
    { key: 'mao', title: '毛泽东诗词', desc: '', icon: 'scroll' },
    { key: 'nalan', title: '纳兰词', desc: '', icon: 'music' },
    { key: 'hongloumeng', title: '红楼梦诗词', desc: '', icon: 'scroll' },
    { key: 'yuanmingqing', title: '元明清诗词', desc: '', icon: 'book' },
    { key: 'tangqian', title: '唐前诗词', desc: '', icon: 'book' },
    { key: 'study', title: '学习中心', desc: '语文 · 英语 · 天文 · 地理闯关', icon: 'study' },
    { key: 'talk', title: '诗词交流区', desc: '留言互动 · 分享读诗 · 朗诵配图', icon: 'chat' },
    { key: 'ai', title: 'AI写诗', desc: '输入关键词，现场生成一首诗词', icon: 'ai' }
  ];
  function fillFeatureCounts() {
    var CS = window.BX_COLLECTION_STATS || {};
    var map = {};
    if (CS.tangshi) map.tangshi = CS.tangshi.count + ' 首 · ' + CS.tangshi.authors + ' 位诗人 · 按诗体与作者检索';
    if (CS.songci) map.songci = CS.songci.count + ' 首 · ' + CS.songci.authors + ' 位词人 · 按词牌与作者检索';
    if (CS.mao) map.mao = CS.mao.entries + ' 题 ' + CS.mao.count + ' 首 · 按诗体与词牌检索';
    if (CS.nalan) map.nalan = CS.nalan.count + ' 首 · ' + CS.nalan.tunes + ' 个词牌 · 按词牌与词题检索';
    if (CS.hongloumeng) map.hongloumeng = CS.hongloumeng.count + ' 篇 · ' + CS.hongloumeng.authors + ' 位作者 · 附赏析与朗读';
    if (CS.yuanmingqing) map.yuanmingqing = CS.yuanmingqing.count + ' 首 · ' + CS.yuanmingqing.authors + ' 位作者 · 按朝代与作者检索';
    if (CS.tangqian) map.tangqian = CS.tangqian.count + ' 首 · ' + CS.tangqian.eras + ' 个时代 · 按时代与作者检索';
    FEATURES.forEach(function (f) { if (map[f.key]) f.desc = map[f.key]; });
  }
  fillFeatureCounts();

  var state = {
    poems: [],
    effective: [],
    byId: new Map(),
    editsMap: new Map(),
    editsCount: 0,
    cloudStatus: 'loading',
    rankings: { premium: [], excellent: [] },
    premiumSet: new Set(),
    excellentSet: new Set(),
    rankedSet: new Set(),
    scope: 'all',
    genre: 'all',
    theme: null,
    tune: null,
    query: '',
    sort: 'date-desc',
    visible: PAGE_SIZE,
    shuffleSeed: 1,
    favorites: new Set(),
    todayList: [],
    todayIndex: 0,
    pickLevel: 'premium',
    pickPage: 0,
    currentPickPoems: [],
    modalList: [],
    modalIndex: 0,
    currentPoem: null,
    analysisPoem: null,
    filtered: [],
    playing: null,
    sharePoem: null,
    shareBlob: null,
    shareUrl: '',
    editPoem: null,
    editToken: '',
    editStep: 'auth',
    editPwdOpen: false,
    editError: '',
    editPwdError: '',
    editBusy: false
  };

  var audio = new Audio();
  audio.preload = 'none';
  var analysisAudio = new Audio();
  analysisAudio.preload = 'none';
  var analysisAudioState = null;
  var toastTimer = null;
  var searchTimer = null;
  var lastFocus = null;
  var analysisReq = 0;

  function emitAudioEvent(type, source) {
    try { window.dispatchEvent(new CustomEvent('bx:audio:' + type, { detail: { source: source || 'app' } })); } catch (e) {}
  }
  function emitHeroEvent(p) {
    try { window.dispatchEvent(new CustomEvent('bx:hero', { detail: { poem: p } })); } catch (e) {}
  }
  var aiReq = 0;

  function stripInvisible(s) {
    return String(s == null ? '' : s)
      .replace(/[\u200B-\u200D\uFEFF\u2060]/g, '')
      .replace(/\r\n?/g, '\n');
  }

  function cleanText(s) {
    return stripInvisible(s).replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeDate(s) {
    var t = String(s || '').trim().replace(/[\/\-]/g, '.');
    var m = t.match(/^(\d{4})\.(\d{1,2})\.(\d{1,2})/);
    if (m) return m[1] + '.' + ('0' + m[2]).slice(-2) + '.' + ('0' + m[3]).slice(-2);
    return t;
  }

  function pidNum(p) { return parseInt(p.poem_id, 10) || 0; }

  function genreFromTitle(title, fallback) {
    var head = String(title || '').split('·')[0].trim();
    if (GENRE_GROUPS.indexOf(head) >= 0) return head;
    if (head) return head;
    return cleanText(fallback) || '诗词';
  }

  function isStandardGenre(g) { return GENRE_GROUPS.indexOf(g) >= 0; }

  function genreStyle(p) {
    if (p.genreGroup === '七绝') return { accent: '#1f8a55', tint: '#eefaf1', soft: '#dff3e5', ink: '#146c40' };
    if (p.genreGroup === '七律') return { accent: '#2f6fd0', tint: '#eef5ff', soft: '#dfeaff', ink: '#1f55a8' };
    if (p.genreGroup === '五绝') return { accent: '#b7740a', tint: '#fff7e6', soft: '#fceccd', ink: '#8a5706' };
    if (p.genreGroup === '五律') return { accent: '#6e4bb0', tint: '#f6f1ff', soft: '#ebe0ff', ink: '#56358f' };
    return { accent: '#c14860', tint: '#fdf1f4', soft: '#f9e0e7', ink: '#9c2942' };
  }

  function accentFor(p) { return genreStyle(p).accent; }

  function pad2(n) { return ('0' + n).slice(-2); }

  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function formatCnDate(d) {
    var week = ['日', '一', '二', '三', '四', '五', '六'];
    return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 · 星期' + week[d.getDay()];
  }

  function formatDotDate(d) {
    var week = ['日', '一', '二', '三', '四', '五', '六'];
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' · 星期' + week[d.getDay()];
  }

  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 2400);
  }

  function loadFavorites() {
    try {
      var raw = localStorage.getItem('bx_proto_favorites_v1');
      var arr = raw ? JSON.parse(raw) : [];
      if (Array.isArray(arr)) state.favorites = new Set(arr.map(String));
    } catch (e) { state.favorites = new Set(); }
  }

  function saveFavorites() {
    try { localStorage.setItem('bx_proto_favorites_v1', JSON.stringify(Array.from(state.favorites))); } catch (e) {}
  }

  function getEditToken() {
    try { return (sessionStorage.getItem('bx_poem_edit_token_v1') || '').trim(); } catch (e) { return ''; }
  }

  function setEditToken(token) {
    try {
      if (token) sessionStorage.setItem('bx_poem_edit_token_v1', token);
      else sessionStorage.removeItem('bx_poem_edit_token_v1');
    } catch (e) {}
  }

  function parseRankings(data) {
    var prem = [], exc = [], seenP = new Set(), seenE = new Set();
    Object.keys(data || {}).forEach(function (k) {
      if (k.indexOf('_') === 0) return;
      var v = data[k] || {};
      (v.premium || []).forEach(function (id) { id = String(id); if (!seenP.has(id)) { seenP.add(id); prem.push(id); } });
      (v.excellent || []).forEach(function (id) { id = String(id); if (!seenE.has(id)) { seenE.add(id); exc.push(id); } });
    });
    state.rankings = { premium: prem, excellent: exc };
    state.premiumSet = new Set(prem);
    state.excellentSet = new Set(exc);
    state.rankedSet = new Set(prem.concat(exc));
  }

  function loadCloudEdits() {
    return BXBridge.fetchCloudEdits(4500).then(function (edits) {
      state.editsMap = new Map();
      edits.forEach(function (item) {
        try {
          var parsed = typeof item.edited_body === 'string' ? JSON.parse(item.edited_body) : item.edited_body;
          if (parsed && (parsed.title || parsed.body)) state.editsMap.set(String(item.poem_id), parsed);
        } catch (e) {}
      });
      state.editsCount = edits.length;
      state.cloudStatus = 'ok';
    }).catch(function () {
      state.editsMap = new Map();
      state.editsCount = 0;
      state.cloudStatus = 'offline';
    });
  }

  function buildEffective() {
    state.effective = state.poems.map(function (p) {
      var ed = state.editsMap.get(String(p.poem_id));
      var title = cleanText(ed && ed.title ? ed.title : p.title);
      var date = normalizeDate(ed && ed.date ? ed.date : p.date);
      var body = cleanText(ed && ed.body ? ed.body : p.body);
      var genre = genreFromTitle(title, p.genre);
      return {
        poem_id: String(p.poem_id),
        title: title,
        date: date,
        dateKey: date.replace(/\./g, ''),
        body: body,
        genre: genre,
        genreGroup: isStandardGenre(genre) ? genre : '词牌',
        isStandard: isStandardGenre(genre),
        themes: Array.isArray(p.themes) ? p.themes : []
      };
    });
    state.byId = new Map();
    state.effective.forEach(function (p) { state.byId.set(p.poem_id, p); });
  }

  function currentHero() {
    return state.todayList[state.todayIndex] || state.effective[0] || null;
  }

  function poemFullText(p) {
    return p.title + '\n文 / 冰雪　创作于 ' + p.date + '\n\n' + p.body + '\n\n冰雪诗词 · bingxue2026.com';
  }

  function renderHero() {
    var p = currentHero();
    if (!p) return;
    var now = new Date();
    $('#todayDate').innerHTML = '<span class="date-desktop">' + formatCnDate(now) + '</span><span class="date-mobile">' + formatDotDate(now) + '</span>';
    var count = $('#todayCount');
    if (state.todayList.length > 1) count.textContent = '往日今朝 · ' + (state.todayIndex + 1) + ' / ' + state.todayList.length;
    else count.textContent = '往日今朝';
    $('#heroTitle').textContent = p.title;
    $('#heroByline').textContent = '文 / 冰雪　·　创作于 ' + p.date;
    var bodyText = cleanText(p.body);
    $('#heroBody').textContent = bodyText;
    $('#slipTitle').textContent = p.title;
    $('#slipLines').textContent = bodyText;
    $('#slipDate').textContent = p.date;
    var slip = $('#heroSlip');
    var lines = bodyText.split('\n');
    var chars = bodyText.replace(/\s/g, '').length;
    slip.classList.toggle('is-long', lines.length > 10 || chars > 180);
    slip.classList.toggle('is-xlong', lines.length > 18 || chars > 300);
    var fav = state.favorites.has(p.poem_id);
    var favBtn = $('#heroFav');
    favBtn.classList.toggle('is-fav', fav);
    favBtn.setAttribute('aria-pressed', fav ? 'true' : 'false');
    favBtn.textContent = fav ? '♥ 已收藏' : '♡ 收藏';
    emitHeroEvent(p);
  }

  function computeToday() {
    var now = new Date();
    var target = pad2(now.getMonth() + 1) + '.' + pad2(now.getDate());
    var list = state.effective.filter(function (p) { return p.date && p.date.slice(5) === target; });
    list.sort(function (a, b) { return pidNum(a) - pidNum(b); });
    if (!list.length && state.effective.length) {
      var day = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86400000);
      var p = state.effective[(day * 37) % state.effective.length];
      if (p) list = [p];
    }
    state.todayList = list;
    state.todayIndex = 0;
    renderHero();
  }

  function renderThemes() {
    var counts = {};
    state.effective.forEach(function (p) {
      (p.themes || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
    });
    var list = THEME_ORDER.slice();
    Object.keys(counts).forEach(function (t) { if (list.indexOf(t) < 0) list.push(t); });
    $('#themeGrid').innerHTML = list.map(function (t, i) {
      var st = THEME_TINTS[i % THEME_TINTS.length];
      return '<button type="button" class="theme-card" data-theme="' + escapeHtml(t) + '" style="--tint:' + st.tint + ';--tint-accent:' + st.accent + '">' +
        '<span class="theme-index">' + pad2(i + 1) + ' / ' + escapeHtml(t.slice(0, 2)) + '</span>' +
        '<span class="theme-name">' + escapeHtml(t) + '</span>' +
        '<span class="theme-count"><span>' + (counts[t] || 0) + ' 首</span><span class="theme-arrow">→</span></span>' +
        '</button>';
    }).join('');
  }

  function tuneCatalog() {
    var counts = {};
    state.effective.forEach(function (p) {
      if (p.genreGroup !== '词牌') return;
      var t = String(p.genre || '').trim();
      if (!t) return;
      counts[t] = (counts[t] || 0) + 1;
    });
    var all = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    return { counts: counts, all: all, top: all.slice(0, 21), rest: all.slice(21) };
  }

  function renderTuneFilter() {
    var box = $('#tuneFilter');
    var chips = $('#tuneChips');
    var sel = $('#tuneSelect');
    if (!box || !chips || !sel) return;
    var on = state.genre === '词牌';
    box.hidden = !on;
    if (!on) return;
    var cat = tuneCatalog();
    if (state.tune && !cat.counts[state.tune]) state.tune = null;
    chips.innerHTML = '<button type="button" class="chip tune-chip' + (!state.tune ? ' is-active' : '') + '" data-tune="">全部词牌</button>' +
      cat.top.map(function (t) {
        return '<button type="button" class="chip tune-chip' + (state.tune === t ? ' is-active' : '') + '" data-tune="' + escapeHtml(t) + '">' + escapeHtml(t) + '</button>';
      }).join('');
    sel.innerHTML = '<option value="">其他词牌（' + cat.rest.length + '）</option>' +
      cat.rest.map(function (t) {
        return '<option value="' + escapeHtml(t) + '">' + escapeHtml(t) + '</option>';
      }).join('');
    var selectedFromRest = !!(state.tune && cat.rest.indexOf(state.tune) >= 0);
    sel.value = selectedFromRest ? state.tune : '';
    sel.classList.toggle('is-active', selectedFromRest);
  }

  function renderLibraryHead() {
    var head = $('#libraryHead');
    var themeHead = $('#themeFilterHead');
    if (!head || !themeHead) return;
    if (state.theme) {
      var total = 0;
      state.effective.forEach(function (p) {
        if (Array.isArray(p.themes) && p.themes.indexOf(state.theme) >= 0) total++;
      });
      var nameEl = $('#themeFilterName');
      var countEl = $('#themeFilterCount');
      if (nameEl) nameEl.textContent = '「' + state.theme + '」';
      if (countEl) countEl.textContent = total;
      head.hidden = true;
      themeHead.hidden = false;
      $('#library').classList.add('is-theme');
    } else {
      head.hidden = false;
      themeHead.hidden = true;
      $('#library').classList.remove('is-theme');
    }
  }

  function updateCounts() {
    var total = state.effective.length;
    var ranked = state.rankedSet.size;
    var premium = state.rankings.premium.length;
    var excellent = state.rankings.excellent.length;
    var ids = state.effective.map(pidNum).filter(Boolean);
    var maxPid = ids.length ? Math.max.apply(null, ids) : total;
    var minPid = ids.length ? Math.min.apply(null, ids) : 1;
    if ($('#libraryTitle')) $('#libraryTitle').textContent = '在 ' + total + ' 首诗词里，此刻相遇';
    if ($('#picksTitle')) $('#picksTitle').textContent = '诗词优选 · ' + ranked + ' 首精华';
    if ($('#picksDesc')) $('#picksDesc').textContent = '精品与优秀两个榜单，从 ' + total + ' 首中反复推敲选出。';
    if ($('#aboutTotal')) $('#aboutTotal').textContent = total;
    if ($('#footerTotal')) $('#footerTotal').textContent = total;
    if ($('#cntAll')) $('#cntAll').textContent = total;
    if ($('#cntRanked')) $('#cntRanked').textContent = ranked;
    if ($('#cntPremium')) $('#cntPremium').textContent = premium;
    if ($('#cntExcellent')) $('#cntExcellent').textContent = excellent;
    if ($('#pickCountPremium')) $('#pickCountPremium').textContent = premium;
    if ($('#pickCountExcellent')) $('#pickCountExcellent').textContent = excellent;
    if ($('#favCount')) $('#favCount').textContent = state.favorites.size;
    var inp = $('#searchInput');
    if (inp) inp.placeholder = '按诗号 ' + minPid + '–' + maxPid + '、标题、正文或主题搜索，如：109、如梦令、冬日';
    renderServices();
  }

  function featureDesc(f) {
    if (f.key === 'youxuan') return '精品 ' + state.rankings.premium.length + ' · 优秀 ' + state.rankings.excellent.length + ' 完整榜单';
    if (f.key === 'poems') return state.effective.length + ' 首按诗号一览，方便查找';
    return f.desc;
  }

  function renderServices() {
    $('#servicesGrid').innerHTML = FEATURES.map(function (f) {
      if (f.videoLinks) {
        return '<div class="service-card service-card-videos">' +
          '<span class="service-icon">' + ICONS[f.icon] + '</span>' +
          '<span class="service-body"><h3>' + escapeHtml(f.title) + '</h3>' +
            '<span class="service-video-links">' +
              '<button type="button" class="service-video-link" data-feature="player-videos">爷孙诗语</button>' +
              '<button type="button" class="service-video-link" data-feature="player-fitness">爷孙健身</button>' +
            '</span>' +
            '<p class="service-video-note">更多视频，搜抖音号，爷孙诗语</p>' +
          '</span>' +
        '</div>';
      }
      return '<button type="button" class="service-card' + (f.comingSoon ? ' is-coming' : '') + '" data-feature="' + f.key + '">' +
        '<span class="service-icon">' + ICONS[f.icon] + '</span>' +
        '<span class="service-body"><h3>' + escapeHtml(f.title) + '</h3><p>' + escapeHtml(featureDesc(f)) + '</p><span class="service-link">' + (f.comingSoon ? '即将上线' : '进入 ↗') + '</span></span>' +
        '</button>';
    }).join('');
  }

  function renderPicks() {
    $$('.pick-tab', $('#pickTabs')).forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-level') === state.pickLevel);
    });
    var ids = state.rankings[state.pickLevel] || [];
    var poems = ids.map(function (id) { return state.byId.get(id); }).filter(Boolean);
    state.currentPickPoems = poems;
    var totalPages = Math.max(1, Math.ceil(poems.length / PICK_PAGE_SIZE));
    state.pickPage = ((state.pickPage % totalPages) + totalPages) % totalPages;
    var slice = poems.slice(state.pickPage * PICK_PAGE_SIZE, (state.pickPage + 1) * PICK_PAGE_SIZE);
    var label = state.pickLevel === 'premium' ? '精品' : '优秀';
    $('#picksGrid').innerHTML = slice.length ? slice.map(function (p, idx) {
      var rank = state.pickPage * PICK_PAGE_SIZE + idx + 1;
      var lines = cleanText(p.body).split('\n').filter(function (x) { return x.trim(); }).slice(0, 2).join('\n');
      return '<button type="button" class="pick-card is-' + state.pickLevel + ' pick-tint-' + (idx % 3) + '" data-pid="' + p.poem_id + '">' +
        '<div class="pick-top"><span class="pick-rank">NO. ' + pad2(rank) + '</span><span class="pick-badge">' + label + '</span></div>' +
        '<div class="pick-title">' + escapeHtml(p.title) + '</div>' +
        '<div class="pick-meta">' + escapeHtml(p.date) + ' · 第 ' + p.poem_id + ' 首</div>' +
        '<p class="pick-excerpt">' + escapeHtml(lines) + '</p>' +
        '<span class="pick-foot"><span>品读全文与朗诵</span><span class="read-link">→</span></span>' +
        '</button>';
    }).join('') : '<div class="empty-state"><strong>暂无优选数据</strong></div>';
    $('#picksHint').textContent = label + '榜单 · 共 ' + poems.length + ' 首 · 第 ' + (state.pickPage + 1) + ' / ' + totalPages + ' 批';
  }

  function cardHtml(p) {
    var fav = state.favorites.has(p.poem_id);
    var lines = cleanText(p.body).split('\n').filter(function (x) { return x.trim(); }).slice(0, 3).join('\n');
    var st = genreStyle(p);
    return '<article class="poem-card" data-pid="' + p.poem_id + '" tabindex="0" style="--accent:' + st.accent + ';--card-tint:' + st.tint + ';--card-soft:' + st.soft + '" aria-label="品读' + escapeHtml(p.title) + '">' +
      '<div class="card-top"><span class="card-date">' + escapeHtml(p.date) + '</span>' +
      '<button type="button" class="fav-btn' + (fav ? ' is-active' : '') + '" data-fav="' + p.poem_id + '" aria-label="' + (fav ? '取消收藏' : '收藏') + '" aria-pressed="' + (fav ? 'true' : 'false') + '">' + (fav ? '♥' : '♡') + '</button></div>' +
      '<h3 class="card-title">' + escapeHtml(p.title) + '</h3>' +
      '<p class="card-excerpt">' + escapeHtml(lines) + '</p>' +
      '<div class="card-footer"><span class="card-num">第 ' + p.poem_id + ' 首</span><span class="read-link">品读全文与朗诵 <span aria-hidden="true">→</span></span></div>' +
      '</article>';
  }

  function getFiltered() {
    var tokens = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var list = state.effective.filter(function (p) {
      if (state.scope === 'ranked' && !state.rankedSet.has(p.poem_id)) return false;
      if (state.scope === 'premium' && !state.premiumSet.has(p.poem_id)) return false;
      if (state.scope === 'excellent' && !state.excellentSet.has(p.poem_id)) return false;
      if (state.scope === 'favorites' && !state.favorites.has(p.poem_id)) return false;
      if (state.genre !== 'all' && p.genreGroup !== state.genre) return false;
      if (state.genre === '词牌' && state.tune && p.genre !== state.tune) return false;
      if (state.theme && (!Array.isArray(p.themes) || p.themes.indexOf(state.theme) < 0)) return false;
      if (tokens.length) {
        var hay = (p.poem_id + ' ' + p.title + ' ' + p.body + ' ' + p.genre + ' ' + p.genreGroup + ' ' + (p.themes || []).join(' ')).toLowerCase();
        for (var i = 0; i < tokens.length; i++) {
          if (hay.indexOf(tokens[i]) < 0) return false;
        }
      }
      return true;
    });
    if (state.sort === 'random') {
      list.sort(function (a, b) { return hashStr(a.poem_id + ':' + state.shuffleSeed) - hashStr(b.poem_id + ':' + state.shuffleSeed); });
    } else if (state.sort === 'date-desc') {
      list.sort(function (a, b) { return (b.dateKey || '').localeCompare(a.dateKey || '') || pidNum(a) - pidNum(b); });
    } else if (state.sort === 'date-asc') {
      list.sort(function (a, b) { return (a.dateKey || '').localeCompare(b.dateKey || '') || pidNum(a) - pidNum(b); });
    } else {
      list.sort(function (a, b) { return pidNum(a) - pidNum(b); });
    }
    var q = state.query.trim();
    if (/^\d+$/.test(q)) {
      var exactIdx = list.findIndex(function (x) { return x.poem_id === q; });
      if (exactIdx > 0) list.unshift(list.splice(exactIdx, 1)[0]);
    }
    return list;
  }

  function renderActiveFilters() {
    var el = $('#activeFilters');
    if (state.theme) { el.hidden = true; el.innerHTML = ''; return; }
    var parts = [];
    if (state.query) parts.push('<span class="filter-pill">关键词：' + escapeHtml(state.query) + ' <button type="button" data-clear="query" aria-label="清除关键词">×</button></span>');
    if (state.theme) parts.push('<span class="filter-pill">主题：' + escapeHtml(state.theme) + ' <button type="button" data-clear="theme" aria-label="清除主题">×</button></span>');
    if (state.tune) parts.push('<span class="filter-pill">词牌：' + escapeHtml(state.tune) + ' <button type="button" data-clear="tune" aria-label="清除词牌">×</button></span>');
    if (!parts.length) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '<span>已筛选</span>' + parts.join('') + '<button type="button" class="filter-clear" data-reset-library>清除筛选</button>';
  }

  function renderLibrary() {
    if (state.genre !== '词牌' && state.tune) state.tune = null;
    var sortEl = $('#sortSelect');
    if (sortEl) sortEl.value = state.sort;
    renderLibraryHead();
    renderTuneFilter();
    $$('.scope-tab', $('#scopeTabs')).forEach(function (btn) {
      var on = btn.getAttribute('data-scope') === state.scope;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.chip', $('#genreChips')).forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-genre') === state.genre);
    });
    $('#favCount').textContent = state.favorites.size;
    $('#searchClear').hidden = !state.query;
    renderActiveFilters();

    var filtered = getFiltered();
    state.filtered = filtered;
    var summary = '找到 ' + filtered.length + ' 首';
    if (state.scope === 'ranked') summary += ' · 优选';
    else if (state.scope === 'premium') summary += ' · 精品';
    else if (state.scope === 'excellent') summary += ' · 优秀';
    else if (state.scope === 'favorites') summary += ' · 我的收藏';
    if (state.tune) summary += ' · 词牌：' + state.tune;
    if (state.query) summary += ' · 关键词「' + state.query + '」';
    $('#resultSummary').textContent = summary;

    var slice = filtered.slice(0, state.visible);
    var grid = $('#poemGrid');
    if (!slice.length) {
      var emptyTitle = state.scope === 'favorites' ? '还没有收藏的诗词' : '没有找到相关诗词';
      var emptyDesc = state.scope === 'favorites' ? '点诗卡右上角的 ♡，把喜欢的诗留在这里。' : '试试换个关键词、体裁，或清除筛选看看全部诗库。';
      grid.innerHTML = '<div class="empty-state"><strong>' + emptyTitle + '</strong><span>' + emptyDesc + '</span><div><button type="button" class="btn btn-outline" data-reset-library>清空筛选，看看全部</button></div></div>';
    } else {
      grid.innerHTML = slice.map(cardHtml).join('');
    }
    var more = $('#loadMoreBtn');
    more.hidden = filtered.length <= state.visible;
    more.textContent = '再看 ' + Math.min(PAGE_SIZE, Math.max(0, filtered.length - state.visible)) + ' 首';
  }

  function renderAll() {
    updateCounts();
    renderThemes();
    computeToday();
    renderPicks();
    renderLibrary();
  }

  function syncFavButtons(pid) {
    var on = state.favorites.has(pid);
    $$('[data-fav="' + pid + '"]').forEach(function (btn) {
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (btn.classList.contains('fav-btn')) btn.textContent = on ? '♥' : '♡';
      else if (btn.closest('.poem-modal')) btn.textContent = on ? '♥ 已收藏' : '♡ 收藏';
    });
    if (currentHero() && currentHero().poem_id === pid) {
      var hf = $('#heroFav');
      hf.classList.toggle('is-fav', on);
      hf.setAttribute('aria-pressed', on ? 'true' : 'false');
      hf.textContent = on ? '♥ 已收藏' : '♡ 收藏';
    }
    $('#favCount').textContent = state.favorites.size;
  }

  function toggleFavorite(pid) {
    pid = String(pid);
    if (state.favorites.has(pid)) state.favorites.delete(pid); else state.favorites.add(pid);
    saveFavorites();
    syncFavButtons(pid);
    toast(state.favorites.has(pid) ? '已加入收藏' : '已取消收藏');
    if (state.scope === 'favorites') { state.visible = PAGE_SIZE; renderLibrary(); }
  }

  function copyText(text, okMsg) {
    var settled = false;
    function done() { if (settled) return; settled = true; toast(okMsg || '已复制'); }
    function fail() { if (settled) return; settled = true; toast('复制失败，请手动选择文字'); }
    function fallback() {
      if (settled) return;
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) done(); else fail();
      } catch (e) { fail(); }
    }
    if (navigator.clipboard && window.isSecureContext) {
      var timer = setTimeout(function () { if (!settled) fallback(); }, 1200);
      navigator.clipboard.writeText(text).then(function () { clearTimeout(timer); done(); }, function () { clearTimeout(timer); fallback(); });
    } else fallback();
  }

  function anyModalOpen() {
    return ['#poemModal', '#editModal', '#analysisModal', '#shareModal', '#aiModal', '#quizModal', '#talkModal', '#imageModal'].some(function (sel) {
      var m = $(sel);
      return m && !m.hidden;
    });
  }

  function syncBodyModal() {
    document.body.classList.toggle('modal-open', anyModalOpen());
  }

  function openPoemById(pid, list) {
    var p = state.byId.get(String(pid));
    if (!p) return;
    var ref = (list && list.length) ? list : state.effective;
    if (!ref.some(function (x) { return x.poem_id === p.poem_id; })) ref = state.effective;
    state.currentPoem = p;
    state.modalList = ref;
    state.modalIndex = Math.max(0, ref.findIndex(function (x) { return x.poem_id === p.poem_id; }));
    lastFocus = document.activeElement;
    renderModal();
    var modal = $('#poemModal');
    modal.hidden = false;
    syncBodyModal();
    var closeBtn = $('.modal-close', modal);
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    var modal = $('#poemModal');
    if (modal.hidden) return;
    modal.hidden = true;
    modal.innerHTML = '';
    syncBodyModal();
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function modalStep(dir) {
    if (!state.modalList.length) return;
    var len = state.modalList.length;
    state.modalIndex = ((state.modalIndex + dir) % len + len) % len;
    state.currentPoem = state.modalList[state.modalIndex];
    renderModal();
  }

  function poemImages(p) {
    var all = window.BX_IMAGES || {};
    var list = all[String(p && p.poem_id)];
    return Array.isArray(list) ? list.filter(Boolean) : [];
  }

  function openImageModal(p) {
    var modal = $('#imageModal');
    if (!modal || !p) return;
    var imgs = poemImages(p);
    if (!imgs.length) return;
    var bases = ['https://audio.bingxue2026.com/images/', 'https://pub-1f89bdd823e748d3b468bb1566f0c2a5.r2.dev/images/'];
    var cells = imgs.map(function (file, i) {
      var rel = encodeURIComponent(String(p.poem_id)) + '/' + encodeURIComponent(file);
      var main = bases[0] + rel, fb = bases[1] + rel;
      return '<a class="img-cell" href="' + main + '" target="_blank" rel="noopener"><img loading="lazy" src="' + main + '" data-fb="' + fb + '" alt="' + escapeHtml(p.title) + ' 配图 ' + (i + 1) + '"></a>';
    }).join('');
    modal.innerHTML =
      '<div class="modal-backdrop" data-close-image></div>' +
      '<div class="poem-modal image-modal" role="dialog" aria-modal="true" aria-labelledby="imageTitle">' +
        '<button type="button" class="modal-close" data-close-image aria-label="关闭">✕</button>' +
        '<div class="modal-scroll">' +
          '<div class="modal-kicker">第 ' + p.poem_id + ' 首 · 配图</div>' +
          '<h2 class="modal-title" id="imageTitle">' + escapeHtml(p.title) + '</h2>' +
          '<p class="modal-byline">共 ' + imgs.length + ' 张配图 · 点击图片查看原图</p>' +
          '<div class="img-grid">' + cells + '</div>' +
        '</div>' +
      '</div>';
    modal.hidden = false;
    syncBodyModal();
  }

  function closeImageModal() {
    var modal = $('#imageModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.innerHTML = '';
    syncBodyModal();
  }

  function renderModal() {
    var p = state.currentPoem;
    if (!p) return;
    var modal = $('#poemModal');
    var fav = state.favorites.has(p.poem_id);
    var lines = cleanText(p.body).split('\n').map(function (line) {
      if (!line.trim()) return '<p class="modal-blank" aria-hidden="true">&nbsp;</p>';
      return '<p>' + escapeHtml(line) + '</p>';
    }).join('');
    var pos = state.modalList.length ? (state.modalIndex + 1) + ' / ' + state.modalList.length : '';
    modal.innerHTML =
      '<div class="modal-backdrop" data-close></div>' +
      '<div class="poem-modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">' +
        '<button type="button" class="modal-close" data-close aria-label="关闭">✕</button>' +
        '<div class="modal-scroll">' +
          '<div class="modal-kicker">第 ' + p.poem_id + ' 首</div>' +
          '<h2 class="modal-title" id="modalTitle">' + escapeHtml(p.title) + '</h2>' +
          '<p class="modal-byline">文 / 冰雪　·　创作于 ' + escapeHtml(p.date) + '</p>' +
          '<div class="modal-divider">❖</div>' +
          '<div class="modal-poem">' + lines + '</div>' +
          '<div class="modal-actions">' +
            '<button type="button" class="btn btn-primary" data-modal-action="play"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg> 听朗诵</button>' +
            '<button type="button" class="btn btn-blue" data-modal-action="analyze">赏解析</button>' +
            '<button type="button" class="btn btn-ghost" data-modal-action="copy">复制全文</button>' +
            '<button type="button" class="btn btn-secondary' + (fav ? ' is-fav' : '') + '" data-fav="' + p.poem_id + '" aria-pressed="' + (fav ? 'true' : 'false') + '">' + (fav ? '♥ 已收藏' : '♡ 收藏') + '</button>' +
            '<button type="button" class="btn btn-share" data-modal-action="share">分享卡片</button>' +
            '<button type="button" class="btn btn-ghost" data-modal-action="talk">💬 留言交流</button>' +
            (poemImages(p).length ? '<button type="button" class="btn btn-ghost" data-modal-action="images">查看图片(' + poemImages(p).length + ')</button>' : '') +
            '<button type="button" class="btn btn-ghost" data-modal-action="edit">✏️ 编辑诗词</button>' +
          '</div>' +
          '<div class="modal-nav">' +
            '<button type="button" class="modal-nav-btn" data-modal-nav="-1"' + (state.modalList.length < 2 ? ' disabled' : '') + '>← 上一首</button>' +
            '<span>' + pos + '</span>' +
            '<button type="button" class="modal-nav-btn" data-modal-nav="1"' + (state.modalList.length < 2 ? ' disabled' : '') + '>下一首 →</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    var scroller = $('.modal-scroll', modal);
    if (scroller) scroller.scrollTop = 0;
  }

  function closeEditModal() {
    var modal = $('#editModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.innerHTML = '';
    state.editPwdOpen = false;
    state.editError = '';
    state.editPwdError = '';
    state.editBusy = false;
    syncBodyModal();
  }

  function openEditModal(p) {
    if (!p) return;
    state.editPoem = p;
    state.editError = '';
    state.editPwdError = '';
    state.editPwdOpen = false;
    state.editBusy = false;
    state.editToken = getEditToken();
    state.editStep = state.editToken ? 'form' : 'auth';
    renderEditModal();
    var modal = $('#editModal');
    modal.hidden = false;
    syncBodyModal();
    var focusEl = $('#editTokenInput') || $('#editTitleInput');
    if (focusEl) focusEl.focus();
  }

  function renderEditModal() {
    var modal = $('#editModal');
    var p = state.editPoem;
    if (!modal || !p) return;
    var inner = '';
    if (state.editStep === 'auth') {
      inner = '<div class="edit-auth-box">' +
        '<p class="edit-hint">请输入诗词编辑口令</p>' +
        '<input type="password" class="talk-input edit-input" id="editTokenInput" placeholder="编辑口令" autocomplete="current-password">' +
        '<button type="button" class="btn btn-primary" id="editAuthBtn">进入编辑</button>' +
        '<div class="edit-error">' + escapeHtml(state.editError || '') + '</div>' +
      '</div>';
    } else {
      var pwdCard = '';
      if (state.editPwdOpen) {
        pwdCard = '<div class="edit-pwd-card">' +
          '<div class="edit-pwd-title">修改诗词编辑口令</div>' +
          '<input type="password" class="talk-input edit-input" id="editNewPwd" placeholder="新口令（8–64 位）" autocomplete="new-password">' +
          '<input type="password" class="talk-input edit-input" id="editNewPwd2" placeholder="再次输入新口令" autocomplete="new-password">' +
          '<div class="edit-pwd-actions">' +
            '<button type="button" class="btn btn-primary" id="editPwdSaveBtn">保存新口令</button>' +
            '<button type="button" class="btn btn-ghost" id="editPwdCancelBtn">取消</button>' +
          '</div>' +
          '<div class="edit-error">' + escapeHtml(state.editPwdError || '') + '</div>' +
        '</div>';
      }
      inner = '<div class="edit-form">' +
        '<label class="edit-field"><span>标题</span><input type="text" class="talk-input edit-input" id="editTitleInput" value="' + escapeHtml(p.title) + '"></label>' +
        '<label class="edit-field"><span>创作日期</span><input type="text" class="talk-input edit-input" id="editDateInput" value="' + escapeHtml(p.date) + '" placeholder="如 2019.12.12"></label>' +
        '<label class="edit-field"><span>正文</span><textarea class="talk-input edit-body-input" id="editBodyInput" rows="9">' + escapeHtml(cleanText(p.body)) + '</textarea></label>' +
        '<div class="edit-actions">' +
          '<button type="button" class="btn btn-primary" id="editSaveBtn">保存修改</button>' +
          '<button type="button" class="btn btn-ghost" id="editChangePwdBtn">修改口令</button>' +
          '<button type="button" class="btn btn-ghost" id="editCancelBtn">关闭</button>' +
        '</div>' +
        '<div class="edit-error">' + escapeHtml(state.editError || '') + '</div>' +
        pwdCard +
      '</div>';
    }
    modal.innerHTML = '<div class="modal-backdrop" data-close-edit></div>' +
      '<div class="poem-modal edit-modal" role="dialog" aria-modal="true" aria-labelledby="editTitle">' +
        '<button type="button" class="modal-close" data-close-edit aria-label="关闭">✕</button>' +
        '<div class="modal-scroll">' +
          '<div class="modal-kicker">编辑诗词 · 第 ' + escapeHtml(p.poem_id) + ' 首</div>' +
          '<h2 class="modal-title" id="editTitle">' + escapeHtml(p.title) + '</h2>' +
          inner +
        '</div>' +
      '</div>';
  }

  function editModalVisible() {
    var m = $('#editModal');
    return !!(m && !m.hidden);
  }

  function doEditAuth() {
    if (state.editBusy) return;
    var inp = $('#editTokenInput');
    var token = inp ? inp.value.trim() : '';
    if (!token) { state.editError = '请输入编辑口令'; renderEditModal(); return; }
    state.editBusy = true;
    state.editError = '';
    window.BXBridge.editAuth(token).then(function (res) {
      state.editBusy = false;
      if (!res || !res.ok) { state.editError = (res && res.error) || '口令不正确'; if (editModalVisible()) renderEditModal(); return; }
      state.editToken = token;
      setEditToken(token);
      state.editStep = 'form';
      state.editError = '';
      if (!editModalVisible()) return;
      renderEditModal();
      var t = $('#editTitleInput');
      if (t) t.focus();
    }).catch(function (err) {
      state.editBusy = false;
      state.editError = '网络异常：' + (err && err.message ? err.message : '请稍后再试');
      if (editModalVisible()) renderEditModal();
    });
  }

  function doEditSave() {
    if (state.editBusy || !state.editPoem) return;
    var titleEl = $('#editTitleInput'), dateEl = $('#editDateInput'), bodyEl = $('#editBodyInput');
    var title = titleEl ? titleEl.value.trim() : '';
    var date = dateEl ? dateEl.value.trim() : '';
    var body = bodyEl ? bodyEl.value.trim() : '';
    if (!title) { state.editError = '标题不能为空'; renderEditModal(); return; }
    if (!body) { state.editError = '正文不能为空'; renderEditModal(); return; }
    state.editBusy = true;
    state.editError = '';
    var id = String(state.editPoem.poem_id);
    window.BXBridge.saveCloudEdit(id, { title: title, date: date, body: body }, state.editToken).then(function (res) {
      state.editBusy = false;
      if (!res || !res.ok) {
        if (res && res._status === 401) { state.editStep = 'auth'; state.editError = '口令已失效，请重新输入编辑口令'; }
        else state.editError = (res && res.error) || '保存失败';
        if (editModalVisible()) renderEditModal();
        return;
      }
      state.editsMap.set(id, { title: title, date: date, body: body });
      state.editsCount = state.editsMap.size;
      buildEffective();
      state.modalList = state.modalList.map(function (x) { return state.byId.get(String(x.poem_id)) || x; });
      state.todayList = state.todayList.map(function (x) { return state.byId.get(String(x.poem_id)) || x; });
      var fresh = state.byId.get(id);
      if (fresh) {
        state.currentPoem = fresh;
        state.editPoem = fresh;
      }
      renderAll();
      if (!$('#poemModal').hidden) renderModal();
      closeEditModal();
      toast('已保存云端修订');
    }).catch(function (err) {
      state.editBusy = false;
      state.editError = '网络异常：' + (err && err.message ? err.message : '保存失败');
      if (editModalVisible()) renderEditModal();
    });
  }

  function doChangeEditPassword() {
    if (state.editBusy) return;
    var p1 = $('#editNewPwd'), p2 = $('#editNewPwd2');
    var pwd = p1 ? p1.value : '', confirmPwd = p2 ? p2.value : '';
    if (pwd.length < 8 || pwd.length > 64) { state.editPwdError = '口令长度需为 8–64 位'; renderEditModal(); return; }
    if (pwd !== confirmPwd) { state.editPwdError = '两次输入的新口令不一致'; renderEditModal(); return; }
    state.editBusy = true;
    state.editPwdError = '';
    window.BXBridge.changeEditPassword(state.editToken, pwd).then(function (res) {
      state.editBusy = false;
      if (!res || !res.ok) { state.editPwdError = (res && res.error) || '修改口令失败'; if (editModalVisible()) renderEditModal(); return; }
      state.editToken = pwd;
      setEditToken(pwd);
      state.editPwdOpen = false;
      state.editPwdError = '';
      state.editError = '';
      if (editModalVisible()) renderEditModal();
      toast('编辑口令已修改');
    }).catch(function (err) {
      state.editBusy = false;
      state.editPwdError = '网络异常：' + (err && err.message ? err.message : '修改失败');
      if (editModalVisible()) renderEditModal();
    });
  }

  function openAnalysisModal(p) {
    if (!p) return;
    var modal = $('#analysisModal');
    var req = ++analysisReq;
    stopAnalysisAudio();
    state.analysisPoem = p;
    modal.innerHTML =
      '<div class="modal-backdrop" data-close-analysis></div>' +
      '<div class="poem-modal analysis-modal" role="dialog" aria-modal="true" aria-labelledby="analysisTitle">' +
        '<button type="button" class="modal-close" data-close-analysis aria-label="关闭">✕</button>' +
        '<div class="modal-scroll">' +
          '<div class="modal-kicker">第 ' + p.poem_id + ' 首</div>' +
          '<h2 class="modal-title" id="analysisTitle">' + escapeHtml(p.title) + '</h2>' +
          '<p class="modal-byline">文 / 冰雪　·　创作于 ' + escapeHtml(p.date) + '</p>' +
          '<div class="modal-divider">❖</div>' +
          '<div class="analysis-content" id="analysisContent"><div class="analysis-loading">正在翻开赏析…</div></div>' +
          '<div class="analysis-audio-row" id="analysisAudioRow" hidden>' +
            '<button type="button" class="btn btn-blue" id="analysisPlay">▶ 听解析</button>' +
            '<span class="analysis-audio-status" id="analysisAudioStatus">播放赏析录音</span>' +
          '</div>' +
        '</div>' +
      '</div>';
    modal.hidden = false;
    syncBodyModal();
    var closeBtn = $('.modal-close', modal);
    if (closeBtn) closeBtn.focus();
    var loader = (window.BXBridge && typeof window.BXBridge.fetchAnalysis === 'function')
      ? window.BXBridge.fetchAnalysis(p.poem_id, 6500)
      : Promise.reject(new Error('no-bridge'));
    loader.then(function (text) {
      if (req !== analysisReq) return;
      var box = $('#analysisContent');
      if (box) box.textContent = text;
      var row = $('#analysisAudioRow');
      if (row) row.hidden = false;
    }).catch(function () {
      if (req !== analysisReq) return;
      var box = $('#analysisContent');
      if (box) box.innerHTML = '<div class="analysis-empty"><strong>暂无解析</strong><span>这首诗词还没有赏析内容。</span></div>';
    });
  }

  function updateAnalysisPlayUI() {
    var btn = $('#analysisPlay');
    if (!btn) return;
    var playing = analysisAudioState && !analysisAudio.paused && !analysisAudioState.loading;
    btn.textContent = playing ? '❚❚ 暂停' : '▶ 听解析';
    var status = $('#analysisAudioStatus');
    if (!status) return;
    if (!analysisAudioState) status.textContent = '播放赏析录音';
    else if (analysisAudioState.loading) status.textContent = '正在加载赏析录音…';
    else if (!analysisAudio.paused) status.textContent = '正在播放赏析录音';
    else status.textContent = '赏析录音已暂停';
  }

  function stopAnalysisAudio() {
    try {
      analysisAudio.pause();
      analysisAudio.removeAttribute('src');
      analysisAudio.load();
    } catch (e) {}
    analysisAudioState = null;
    updateAnalysisPlayUI();
  }

  function playAnalysisAudio(p) {
    if (!p) return;
    var pid = String(p.poem_id);
    if (analysisAudioState && analysisAudioState.pid === pid) {
      if (analysisAudio.paused) {
        if (analysisAudio.ended) {
          try { analysisAudio.currentTime = 0; } catch (e) {}
        }
        emitAudioEvent('play', 'analysis');
        var pr = analysisAudio.play();
        if (pr && typeof pr.catch === 'function') pr.catch(function (err) {
          if (err && err.name === 'NotAllowedError') toast('浏览器阻止了播放，请再点一次播放');
        });
      } else {
        analysisAudio.pause();
        emitAudioEvent('pause', 'analysis');
      }
      updateAnalysisPlayUI();
      return;
    }
    stopAnalysisAudio();
    var urls = (window.BXBridge && typeof window.BXBridge.analysisAudioUrls === 'function')
      ? window.BXBridge.analysisAudioUrls(pid)
      : [];
    if (!urls.length) { toast('暂时没有可播放的赏析录音'); return; }
    if (!audio.paused) { audio.pause(); updatePlayerUI(); }
    analysisAudioState = { pid: pid, urls: urls, idx: 0, loading: true };
    analysisAudio.src = urls[0];
    analysisAudio.load();
    updateAnalysisPlayUI();
    emitAudioEvent('play', 'analysis');
    var pr = analysisAudio.play();
    if (pr && typeof pr.catch === 'function') pr.catch(function (err) {
      if (err && err.name === 'NotAllowedError') toast('浏览器阻止了播放，请再点一次播放');
    });
  }

  function closeAnalysisModal() {
    var modal = $('#analysisModal');
    if (!modal || modal.hidden) return;
    stopAnalysisAudio();
    modal.hidden = true;
    modal.innerHTML = '';
    analysisReq++;
    state.analysisPoem = null;
    syncBodyModal();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function wrapCanvasLine(ctx, text, maxWidth) {
    if (!text) return [''];
    var out = [];
    var cur = '';
    var noStart = '，。、；：？！）》】”’';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      var test = cur + ch;
      if (ctx.measureText(test).width > maxWidth && cur) {
        if (noStart.indexOf(ch) >= 0) {
          cur += ch;
        } else {
          out.push(cur);
          cur = ch;
        }
      } else {
        cur = test;
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  function drawShareCard(p) {
    return new Promise(function (resolve, reject) {
      try {
        var W = 1080, H = 1440;
        var cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        var ctx = cv.getContext('2d');
        var style = genreStyle(p);
        var bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#fffdf9');
        bg.addColorStop(0.55, style.tint);
        bg.addColorStop(1, '#f6fbff');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        var sun = ctx.createRadialGradient(830, 180, 20, 830, 180, 180);
        sun.addColorStop(0, 'rgba(255,226,150,.85)');
        sun.addColorStop(1, 'rgba(255,226,150,0)');
        ctx.fillStyle = sun;
        ctx.beginPath();
        ctx.arc(830, 180, 180, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, 1150);
        ctx.bezierCurveTo(180, 1040, 340, 1120, 520, 980);
        ctx.bezierCurveTo(680, 860, 820, 1040, 1080, 930);
        ctx.lineTo(1080, 1440);
        ctx.lineTo(0, 1440);
        ctx.closePath();
        ctx.fillStyle = 'rgba(156,196,228,.22)';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 1260);
        ctx.bezierCurveTo(260, 1160, 440, 1260, 660, 1140);
        ctx.bezierCurveTo(820, 1050, 960, 1180, 1080, 1100);
        ctx.lineTo(1080, 1440);
        ctx.lineTo(0, 1440);
        ctx.closePath();
        ctx.fillStyle = 'rgba(183,214,195,.28)';
        ctx.fill();

        ctx.strokeStyle = 'rgba(31,51,39,.22)';
        ctx.lineWidth = 2;
        ctx.strokeRect(48, 48, W - 96, H - 96);
        ctx.strokeStyle = 'rgba(177,138,78,.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(62, 62, W - 124, H - 124);

        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#2f3a33';
        ctx.font = '500 30px "Microsoft YaHei","PingFang SC",sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('冰雪诗词', 96, 124);
        ctx.textAlign = 'right';
        ctx.fillText('bingxue2026.com', W - 96, 124);
        ctx.strokeStyle = 'rgba(31,51,39,.14)';
        ctx.beginPath();
        ctx.moveTo(96, 158);
        ctx.lineTo(W - 96, 158);
        ctx.stroke();

        var title = p.title;
        var titleSize = 64;
        ctx.textAlign = 'center';
        ctx.fillStyle = style.ink;
        ctx.font = '700 ' + titleSize + 'px "Songti SC","STSong","SimSun",serif';
        while (ctx.measureText(title).width > W - 220 && titleSize > 34) {
          titleSize -= 2;
          ctx.font = '700 ' + titleSize + 'px "Songti SC","STSong","SimSun",serif';
        }
        ctx.fillText(title, W / 2, 250);
        ctx.font = '500 30px "Microsoft YaHei","PingFang SC",sans-serif';
        ctx.fillStyle = '#5a655d';
        ctx.fillText(p.date, W / 2, 318);

        var rawLines = cleanText(p.body).split('\n');
        var maxW = W - 230;
        var bodyTop = 380;
        var bodyBottom = 1150;
        var bodyH = bodyBottom - bodyTop;
        var serif = '"KaiTi","KaiTi_GB2312","STKaiti","Songti SC","SimSun",serif';
        var fontSize = 46;
        var minFontSize = 18;
        var lineFactor = 1.85;
        var wrapped = [];
        var totalH = 0;
        while (true) {
          ctx.font = '500 ' + fontSize + 'px ' + serif;
          wrapped = [];
          rawLines.forEach(function (line) {
            if (!line.trim()) { wrapped.push({ text: '', blank: true }); return; }
            wrapCanvasLine(ctx, line, maxW).forEach(function (seg) { wrapped.push({ text: seg, blank: false }); });
          });
          totalH = 0;
          wrapped.forEach(function (item) { totalH += item.blank ? fontSize * 0.9 : fontSize * lineFactor; });
          if (totalH <= bodyH || fontSize <= minFontSize) break;
          fontSize -= 1;
        }
        if (totalH > bodyH) {
          // 正文极长、最小字号仍放不下时，改为节选并注明，保证不溢出到页脚区
          var reserve = fontSize * lineFactor;
          var kept = [];
          var used = 0;
          for (var wi = 0; wi < wrapped.length; wi++) {
            var wItem = wrapped[wi];
            var wH = wItem.blank ? fontSize * 0.9 : fontSize * lineFactor;
            if (used + wH + reserve > bodyH) break;
            kept.push(wItem);
            used += wH;
          }
          while (kept.length && kept[kept.length - 1].blank) kept.pop();
          kept.push({ text: '……（篇幅较长，仅展示节选，全文见网站）', blank: false, note: true });
          wrapped = kept;
          totalH = used + reserve;
        }
        ctx.font = '500 ' + fontSize + 'px ' + serif;
        ctx.fillStyle = '#1f2a24';
        ctx.textAlign = 'center';
        var y = bodyTop + Math.max(0, (bodyH - totalH) / 2) + fontSize * lineFactor / 2;
        wrapped.forEach(function (item) {
          if (!item.blank) {
            ctx.fillStyle = item.note ? '#7a857c' : '#1f2a24';
            ctx.fillText(item.text, W / 2, y);
          }
          y += item.blank ? fontSize * 0.9 : fontSize * lineFactor;
        });

        var sealX = W - 210, sealY = H - 260, sealW = 96, sealH = 122;
        ctx.fillStyle = '#b23a2e';
        roundRect(ctx, sealX, sealY, sealW, sealH, 8);
        ctx.fill();
        ctx.strokeStyle = '#d8b46a';
        ctx.lineWidth = 3;
        roundRect(ctx, sealX, sealY, sealW, sealH, 8);
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = '600 40px "KaiTi","STKaiti","SimSun",serif';
        ctx.textAlign = 'center';
        ctx.fillText('冰', sealX + sealW / 2, sealY + 34);
        ctx.fillText('雪', sealX + sealW / 2, sealY + 86);

        ctx.fillStyle = '#4c5a50';
        ctx.font = '500 26px "Microsoft YaHei","PingFang SC",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('每天一首 · 诗画古今', W / 2, H - 190);
        ctx.fillStyle = '#7a857c';
        ctx.font = '400 22px "Microsoft YaHei","PingFang SC",sans-serif';
        ctx.fillText('冰雪诗词 · bingxue2026.com', W / 2, H - 145);

        cv.toBlob(function (blob) {
          if (blob) resolve(blob); else reject(new Error('toBlob-failed'));
        }, 'image/png');
      } catch (e) { reject(e); }
    });
  }

  function shareFileName(p) {
    var safe = String(p.title).replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40);
    return '冰雪诗词_' + p.poem_id + '_' + safe + '.png';
  }

  function shareFileFor(p, blob) {
    try { return new File([blob], shareFileName(p), { type: 'image/png' }); } catch (e) { return null; }
  }

  function canSystemShare(blob) {
    if (!navigator.share || !window.File || !state.sharePoem) return false;
    var f = shareFileFor(state.sharePoem, blob);
    if (!f) return false;
    if (navigator.canShare) {
      try { return navigator.canShare({ files: [f] }); } catch (e) { return false; }
    }
    return true;
  }

  function revokeShareUrl() {
    if (state.shareUrl) {
      try { URL.revokeObjectURL(state.shareUrl); } catch (e) {}
      state.shareUrl = '';
    }
  }

  function openShareModal(p) {
    if (!p) return;
    revokeShareUrl();
    state.sharePoem = p;
    state.shareBlob = null;
    var modal = $('#shareModal');
    modal.innerHTML =
      '<div class="modal-backdrop" data-close-share></div>' +
      '<div class="poem-modal share-modal" role="dialog" aria-modal="true" aria-labelledby="shareTitle">' +
        '<button type="button" class="modal-close" data-close-share aria-label="关闭">✕</button>' +
        '<div class="modal-scroll">' +
          '<div class="modal-kicker">分享卡片</div>' +
          '<h2 class="modal-title" id="shareTitle">' + escapeHtml(p.title) + '</h2>' +
          '<p class="modal-byline">文 / 冰雪　·　创作于 ' + escapeHtml(p.date) + '</p>' +
          '<div class="share-preview" id="sharePreview"><div class="share-loading">正在生成分享卡片…</div></div>' +
          '<div class="share-actions">' +
            '<button type="button" class="btn btn-primary" data-share-action="text" id="shareTextBtn">复制文字</button>' +
            '<button type="button" class="btn btn-blue" data-share-action="save" id="shareSaveBtn" disabled>保存图片</button>' +
            '<button type="button" class="btn btn-secondary" data-share-action="share" id="shareSystemBtn">系统分享</button>' +
            '<button type="button" class="btn btn-secondary" data-share-action="copy" id="shareCopyBtn" disabled>复制图片</button>' +
          '</div>' +
          '<p class="share-hint">发微信文字请点「复制文字」；发图片请点「保存图片」后从相册发送（微信输入框不支持粘贴图片）。手机也可长按下方图片保存；「系统分享」需浏览器支持，不支持时会给出提示。</p>' +
        '</div>' +
      '</div>';
    modal.hidden = false;
    syncBodyModal();
    var closeBtn = $('.modal-close', modal);
    if (closeBtn) closeBtn.focus();
    drawShareCard(p).then(function (blob) {
      if (state.sharePoem !== p) return;
      state.shareBlob = blob;
      state.shareUrl = URL.createObjectURL(blob);
      var prev = $('#sharePreview');
      if (prev) prev.innerHTML = '<img src="' + state.shareUrl + '" alt="' + escapeHtml(p.title) + ' 分享卡片">';
      var copyBtn = $('#shareCopyBtn');
      var saveBtn = $('#shareSaveBtn');
      var sysBtn = $('#shareSystemBtn');
      if (copyBtn) copyBtn.disabled = false;
      if (saveBtn) saveBtn.disabled = false;
      if (sysBtn) {
        var canShare = canSystemShare(blob);
        sysBtn.disabled = false;
        sysBtn.classList.toggle('is-unsupported', !canShare);
        sysBtn.title = canShare ? '使用系统分享发送图片' : '当前浏览器不支持系统分享图片，点击查看提示';
      }
    }).catch(function () {
      var prev = $('#sharePreview');
      if (prev) prev.innerHTML = '<div class="analysis-empty"><strong>生成失败</strong><span>暂时无法生成分享卡片，请稍后再试。</span></div>';
    });
  }

  function closeShareModal() {
    var modal = $('#shareModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.innerHTML = '';
    revokeShareUrl();
    state.sharePoem = null;
    state.shareBlob = null;
    syncBodyModal();
  }

  function copyShareText() {
    if (!state.sharePoem) return;
    var p = state.sharePoem;
    var body = cleanText(p.body).split('\n').filter(function (x) { return x.trim(); }).join('\n');
    var text = p.title + '\n文 / 冰雪 · ' + p.date + '\n\n' + body + '\n\n冰雪诗词 · bingxue2026.com';
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        toast(ok ? '已复制文字，可到微信输入框粘贴' : '复制文字失败，请长按选择文字');
      } catch (e) { toast('复制文字失败，请长按选择文字'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast('已复制文字，可到微信输入框粘贴');
      }).catch(fallback);
    } else fallback();
  }

  function shareImageCopySupported() {
    return !!(navigator.clipboard && navigator.clipboard.write && typeof window.ClipboardItem !== 'undefined' && window.isSecureContext);
  }

  function copyShareImage() {
    if (!state.shareBlob) return;
    if (!shareImageCopySupported()) {
      toast('当前浏览器不支持复制图片：请点「保存图片」发图片，或点「复制文字」发微信');
      return;
    }
    try {
      navigator.clipboard.write([new ClipboardItem({ 'image/png': state.shareBlob })]).then(function () {
        toast('图片已写入剪贴板；微信输入框通常只支持粘贴文字，发图请点「保存图片」或「复制文字」');
      }).catch(function () {
        toast('复制图片失败：微信等应用不支持粘贴图片，请点「保存图片」或「复制文字」');
      });
    } catch (e) {
      toast('复制图片失败：请点「保存图片」发图片，或点「复制文字」发微信');
    }
  }

  function saveShareImage() {
    if (!state.shareBlob || !state.sharePoem) return;
    var url = URL.createObjectURL(state.shareBlob);
    var a = document.createElement('a');
    a.href = url;
    a.download = shareFileName(state.sharePoem);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast('已保存分享卡片，可到手机「下载」或相册中发送');
  }

  function systemShareImage() {
    if (!state.shareBlob || !state.sharePoem) return;
    if (typeof navigator.share !== 'function') {
      toast('当前浏览器不支持系统分享图片，请点「保存图片」或「复制文字」分享');
      return;
    }
    var f = shareFileFor(state.sharePoem, state.shareBlob);
    if (!f) {
      toast('当前浏览器不支持系统分享图片，请点「保存图片」或「复制文字」分享');
      return;
    }
    if (!canSystemShare(state.shareBlob)) {
      toast('当前浏览器不支持分享图片文件（常见于微信内置浏览器），请点「保存图片」或「复制文字」分享');
      return;
    }
    try {
      navigator.share({ files: [f], title: state.sharePoem.title, text: state.sharePoem.title }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        toast('系统分享未完成，请点「保存图片」或「复制文字」分享');
      });
    } catch (e) {
      toast('系统分享未完成，请点「保存图片」或「复制文字」分享');
    }
  }

  function openFeature(key) {
    if (key === 'talk') { if (window.BXTalk) window.BXTalk.open(); return; }
    if (key === 'ai') { openAiModal(); return; }
    if (key === 'youxuan') { window.location.href = 'youxuan.html'; return; }
    if (key === 'tangshi') { window.location.href = 'tangshi.html'; return; }
    if (key === 'songci') { window.location.href = 'songci.html'; return; }
    if (key === 'mao') { window.location.href = 'mao.html'; return; }
    if (key === 'nalan') { window.location.href = 'nalan.html'; return; }
    if (key === 'hongloumeng') { window.location.href = 'hongloumeng.html'; return; }
    if (key === 'yuanmingqing') { window.location.href = 'yuanmingqing.html'; return; }
    if (key === 'qingdai') { window.location.href = 'yuanmingqing.html?era=' + encodeURIComponent('清代'); return; }
    if (key === 'tangqian') { window.location.href = 'tangqian.html'; return; }
    if (key === 'player-videos') { openVideoFeature('videos'); return; }
    if (key === 'player-fitness') { openVideoFeature('fitness'); return; }
    BXBridge.openFeature(key);
  }

  function openVideoFeature(type) {
    var base = BXBridge.urlFor('player');
    if (!base) return;
    var url = base + (base.indexOf('?') >= 0 ? '&' : '?') + 'type=' + encodeURIComponent(type);
    BXBridge.openUrl(url);
  }

  function openAiModal() {
    var modal = $('#aiModal');
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.innerHTML =
      '<div class="modal-backdrop" data-close-ai></div>' +
      '<div class="poem-modal ai-modal" role="dialog" aria-modal="true" aria-labelledby="aiTitle">' +
        '<button type="button" class="modal-close" data-close-ai aria-label="关闭">✕</button>' +
        '<div class="modal-scroll">' +
          '<div class="modal-kicker">AI 写诗</div>' +
          '<h2 class="modal-title" id="aiTitle">🤖 AI写诗</h2>' +
          '<p class="modal-byline">输入关键词或描述，选择体裁与韵律，生成一首原创诗词。</p>' +
          '<div class="ai-form">' +
            '<label class="ai-field"><span>韵律</span><select id="aiRhyme"><option value="1">平水韵</option><option value="2">中华新韵</option><option value="3">中华通韵</option><option value="4">词林正韵</option></select></label>' +
            '<label class="ai-field"><span>体裁</span><select id="aiGenre"><option value="1">五绝</option><option value="2">五律</option><option value="3">七绝</option><option value="4">七律</option><option value="5">其他词牌</option></select></label>' +
          '</div>' +
          '<label class="ai-field ai-field-block" id="aiCiPaiGroup" hidden><span>词牌名</span><input type="text" id="aiCiPai" placeholder="例如：浣溪沙、清平乐"></label>' +
          '<label class="ai-field ai-field-block"><span>关键词 / 描述</span><textarea id="aiPrompt" rows="4" placeholder="输入几个关键词或用一段话描述诗词内容，例如：春天 思乡 柳絮"></textarea></label>' +
          '<div class="ai-actions"><button type="button" class="btn btn-primary" id="aiGenerate">生成诗词</button></div>' +
          '<div class="ai-result" id="aiResult" hidden>' +
            '<div class="ai-output" id="aiOutput"></div>' +
            '<button type="button" class="btn btn-ghost" id="aiCopy" hidden>复制诗词</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    modal.hidden = false;
    syncBodyModal();
    var closeBtn = $('.modal-close', modal);
    if (closeBtn) closeBtn.focus();
  }

  function closeAiModal() {
    var modal = $('#aiModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.innerHTML = '';
    aiReq++;
    syncBodyModal();
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function generateAiPoem() {
    var rhymeEl = $('#aiRhyme');
    var genreEl = $('#aiGenre');
    var promptEl = $('#aiPrompt');
    if (!rhymeEl || !genreEl || !promptEl) return;
    var rhyme = rhymeEl.value;
    var genreVal = genreEl.value;
    var genreMap = { '1': '五绝', '2': '五律', '3': '七绝', '4': '七律' };
    var genreText = genreMap[genreVal] || '';
    var ciPai = '';
    if (genreVal === '5') {
      var ciEl = $('#aiCiPai');
      ciPai = ciEl ? ciEl.value.trim() : '';
      if (!ciPai) { toast('请输入词牌名'); return; }
      genreText = ciPai;
    }
    var prompt = promptEl.value.trim();
    if (!prompt) { toast('请输入关键词或描述'); return; }
    var btn = $('#aiGenerate');
    var result = $('#aiResult');
    var out = $('#aiOutput');
    var copy = $('#aiCopy');
    if (btn) { btn.disabled = true; btn.textContent = '创作中…'; }
    if (result) result.hidden = false;
    if (out) out.textContent = '✍️ AI 正在创作中，请稍候...';
    if (copy) copy.hidden = true;
    var req = ++aiReq;
    var url = (window.BXBridge && window.BXBridge.config && window.BXBridge.config.aiWorkerUrl) || 'https://poem.bingxue2026.com';
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rhyme: rhyme, genre: genreText, ciPai: ciPai, prompt: prompt })
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (data) {
      if (req !== aiReq) return;
      if (data && data.poem) {
        if (out) out.textContent = data.poem;
        if (copy) copy.hidden = false;
      } else if (out) {
        out.textContent = '生成失败：' + ((data && data.error) || '未知错误');
      }
    }).catch(function (err) {
      if (req !== aiReq) return;
      if (out) out.textContent = '网络错误：' + (err && err.message ? err.message : '请稍后再试');
    }).then(function () {
      if (req !== aiReq) return;
      if (btn) { btn.disabled = false; btn.textContent = '生成诗词'; }
    });
  }

  function updatePlayerUI() {
    var bar = $('#playerBar');
    if (!state.playing) { bar.hidden = true; return; }
    bar.hidden = false;
    $('#playerTitle').textContent = state.playing.title + ' · 朗诵';
    $('#playerPlay').textContent = audio.paused ? '▶' : '❚❚';
    var dur = isFinite(audio.duration) ? audio.duration : 0;
    $('#playerDur').textContent = formatTime(dur);
    $('#playerCur').textContent = formatTime(audio.currentTime || 0);
    $('#playerProgress').value = dur ? Math.min(100, (audio.currentTime / dur) * 100) : 0;
    bar.classList.toggle('is-loading', state.playing.loading === true);
  }

  function formatTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ':' + pad2(s);
  }

  function playPoem(pid) {
    var p = state.byId.get(String(pid));
    if (!p) return;
    pid = String(pid);
    if (analysisAudioState) stopAnalysisAudio();
    if (state.playing && state.playing.pid === pid) {
      if (audio.paused) { audio.play().catch(function () {}); emitAudioEvent('play', 'recite'); } else { audio.pause(); emitAudioEvent('pause', 'recite'); }
      updatePlayerUI();
      return;
    }
    var urls = BXBridge.audioUrls(pid);
    state.playing = { pid: pid, title: p.title, urls: urls, urlIndex: 0, loading: true };
    audio.src = urls[0];
    audio.load();
    updatePlayerUI();
    emitAudioEvent('play', 'recite');
    var pr = audio.play();
    if (pr && typeof pr.catch === 'function') {
      pr.catch(function (err) {
        if (err && err.name === 'NotAllowedError') toast('浏览器阻止了播放，请再点一次播放');
      });
    }
  }

  audio.addEventListener('playing', function () {
    if (state.playing) { state.playing.loading = false; updatePlayerUI(); }
  });
  audio.addEventListener('pause', updatePlayerUI);
  audio.addEventListener('ended', updatePlayerUI);
  audio.addEventListener('timeupdate', updatePlayerUI);
  audio.addEventListener('loadedmetadata', updatePlayerUI);
  audio.addEventListener('error', function () {
    if (!state.playing) return;
    if (state.playing.urlIndex + 1 < state.playing.urls.length) {
      state.playing.urlIndex++;
      state.playing.loading = true;
      audio.src = state.playing.urls[state.playing.urlIndex];
      audio.load();
      var pr = audio.play();
      if (pr && typeof pr.catch === 'function') pr.catch(function () {});
      updatePlayerUI();
    } else {
      state.playing.loading = false;
      toast('暂时无法播放朗诵音频（可能没有网络或音频缺失）');
      updatePlayerUI();
    }
  });

  analysisAudio.addEventListener('playing', function () {
    if (analysisAudioState) { analysisAudioState.loading = false; updateAnalysisPlayUI(); }
  });
  analysisAudio.addEventListener('pause', updateAnalysisPlayUI);
  analysisAudio.addEventListener('ended', updateAnalysisPlayUI);
  analysisAudio.addEventListener('timeupdate', updateAnalysisPlayUI);
  analysisAudio.addEventListener('loadedmetadata', updateAnalysisPlayUI);
  analysisAudio.addEventListener('error', function () {
    if (!analysisAudioState) return;
    if (analysisAudioState.idx + 1 < analysisAudioState.urls.length) {
      analysisAudioState.idx++;
      analysisAudioState.loading = true;
      analysisAudio.src = analysisAudioState.urls[analysisAudioState.idx];
      analysisAudio.load();
      var pr = analysisAudio.play();
      if (pr && typeof pr.catch === 'function') pr.catch(function () {});
      updateAnalysisPlayUI();
    } else {
      analysisAudioState = null;
      toast('暂时无法播放赏析录音（可能没有网络或录音缺失）');
      updateAnalysisPlayUI();
    }
  });

  function updateMobileTab() {
    var links = $$('.mobile-tabbar a');
    if (!links.length) return;
    var current = 0, bestTop = -1;
    var pos = window.scrollY + 150;
    links.forEach(function (a, i) {
      var sec = document.querySelector(a.getAttribute('href'));
      if (sec && sec.offsetTop <= pos && sec.offsetTop >= bestTop) { bestTop = sec.offsetTop; current = i; }
    });
    links.forEach(function (a, i) { a.classList.toggle('is-active', i === current); });
  }

  function bindEvents() {
    $$('a[href="#library"]').forEach(function (a) {
      a.addEventListener('click', function () {
        if (state.theme || state.scope !== 'all' || state.genre !== 'all' || state.query || state.tune) resetFilters();
      });
    });
    $('#headerTalkBtn').addEventListener('click', function () { openFeature('talk'); });
    $('#headerOriginalBtn').addEventListener('click', function () { openFeature('home'); });
    $('#aboutOriginalBtn').addEventListener('click', function () { openFeature('home'); });
    $('#footerOriginalBtn').addEventListener('click', function () { openFeature('home'); });

    $('#searchInput').addEventListener('input', function (e) {
      var value = e.target.value;
      $('#searchClear').hidden = !value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        state.query = value.trim();
        state.visible = PAGE_SIZE;
        renderLibrary();
      }, 160);
    });
    $('#searchClear').addEventListener('click', function () {
      var inp = $('#searchInput');
      inp.value = '';
      state.query = '';
      state.visible = PAGE_SIZE;
      renderLibrary();
      inp.focus();
    });
    $('#scopeTabs').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-scope]');
      if (!btn) return;
      var next = btn.getAttribute('data-scope');
      state.scope = (state.theme && state.scope === next) ? 'all' : next;
      state.visible = PAGE_SIZE;
      renderLibrary();
    });
    $('#genreChips').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-genre]');
      if (!btn) return;
      var next = btn.getAttribute('data-genre');
      state.genre = (state.theme && state.genre === next) ? 'all' : next;
      if (state.genre !== '词牌') state.tune = null;
      state.visible = PAGE_SIZE;
      renderLibrary();
    });
    $('#tuneFilter').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-tune]');
      if (!btn) return;
      state.tune = btn.getAttribute('data-tune') || null;
      state.visible = PAGE_SIZE;
      renderLibrary();
    });
    $('#tuneSelect').addEventListener('change', function (e) {
      state.tune = e.target.value || null;
      state.visible = PAGE_SIZE;
      renderLibrary();
    });
    $('#themeGrid').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-theme]');
      if (!btn) return;
      state.theme = btn.getAttribute('data-theme');
      state.scope = 'all';
      state.genre = 'all';
      state.tune = null;
      state.query = '';
      state.sort = 'date-desc';
      var inp = $('#searchInput');
      if (inp) inp.value = '';
      var sortEl = $('#sortSelect');
      if (sortEl) sortEl.value = 'date-desc';
      state.visible = PAGE_SIZE;
      renderLibrary();
      var lib = $('#library');
      if (lib) lib.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#sortSelect').addEventListener('change', function (e) {
      state.sort = e.target.value;
      if (state.sort === 'random') state.shuffleSeed = (Date.now() % 100000000) + 1;
      state.visible = PAGE_SIZE;
      renderLibrary();
    });
    $('#activeFilters').addEventListener('click', function (e) {
      var clear = e.target.closest('[data-clear]');
      if (clear) {
        var what = clear.getAttribute('data-clear');
        if (what === 'query') { state.query = ''; var inp = $('#searchInput'); if (inp) inp.value = ''; }
        if (what === 'theme') state.theme = null;
        if (what === 'tune') state.tune = null;
        state.visible = PAGE_SIZE;
        renderLibrary();
        return;
      }
      if (e.target.closest('[data-reset-library]')) {
        resetFilters();
      }
    });
    $('#poemGrid').addEventListener('click', function (e) {
      if (e.target.closest('[data-reset-library]')) { resetFilters(); return; }
      var fav = e.target.closest('[data-fav]');
      if (fav) { e.stopPropagation(); toggleFavorite(fav.getAttribute('data-fav')); return; }
      var card = e.target.closest('.poem-card');
      if (card) openPoemById(card.getAttribute('data-pid'), state.filtered);
    });
    $('#poemGrid').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.target.closest('button')) return;
      var card = e.target.closest('.poem-card');
      if (card) { e.preventDefault(); openPoemById(card.getAttribute('data-pid'), state.filtered); }
    });
    $('#loadMoreBtn').addEventListener('click', function () {
      state.visible += PAGE_SIZE;
      renderLibrary();
    });
    $('#pickTabs').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-level]');
      if (!btn) return;
      state.pickLevel = btn.getAttribute('data-level');
      state.pickPage = 0;
      renderPicks();
    });
    $('#picksGrid').addEventListener('click', function (e) {
      var card = e.target.closest('.pick-card');
      if (card) openPoemById(card.getAttribute('data-pid'), state.currentPickPoems);
    });
    $('#picksMoreBtn').addEventListener('click', function () {
      state.pickPage += 1;
      renderPicks();
    });
    $('#picksAllBtn').addEventListener('click', function () { openFeature('youxuan'); });
    $('#servicesGrid').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-feature]');
      if (btn) openFeature(btn.getAttribute('data-feature'));
    });
    $$('.site-footer [data-footer-feature]').forEach(function (btn) {
      btn.addEventListener('click', function () { openFeature(btn.getAttribute('data-footer-feature')); });
    });

    $('#heroPlay').addEventListener('click', function () {
      var p = currentHero();
      if (p) playPoem(p.poem_id);
    });
    $('#heroAnalyze').addEventListener('click', function () {
      var p = currentHero();
      if (p) openAnalysisModal(p);
    });
    $('#heroCopy').addEventListener('click', function () {
      var p = currentHero();
      if (p) copyText(poemFullText(p), '已复制全文');
    });
    $('#heroFav').addEventListener('click', function () {
      var p = currentHero();
      if (p) toggleFavorite(p.poem_id);
    });
    $('#heroShare').addEventListener('click', function () {
      var p = currentHero();
      if (p) openShareModal(p);
    });
    $('#heroNext').addEventListener('click', function () {
      if (state.todayList.length > 1) {
        state.todayIndex = (state.todayIndex + 1) % state.todayList.length;
        renderHero();
        return;
      }
      if (!state.effective.length) return;
      var cur = currentHero();
      var idx = cur ? state.effective.findIndex(function (x) { return x.poem_id === cur.poem_id; }) : 0;
      var next = state.effective[(idx + 37) % state.effective.length];
      state.todayList = [next];
      state.todayIndex = 0;
      renderHero();
    });

    $('#poemModal').addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) { closeModal(); return; }
      var fav = e.target.closest('[data-fav]');
      if (fav) { e.stopPropagation(); toggleFavorite(fav.getAttribute('data-fav')); return; }
      var nav = e.target.closest('[data-modal-nav]');
      if (nav && !nav.disabled) { modalStep(parseInt(nav.getAttribute('data-modal-nav'), 10)); return; }
      var action = e.target.closest('[data-modal-action]');
      if (!action || !state.currentPoem) return;
      var p = state.currentPoem;
      var act = action.getAttribute('data-modal-action');
      if (act === 'play') playPoem(p.poem_id);
      else if (act === 'analyze') openAnalysisModal(p);
      else if (act === 'share') openShareModal(p);
      else if (act === 'copy') copyText(poemFullText(p), '已复制全文');
      else if (act === 'talk') { if (window.BXTalk) window.BXTalk.open({ poemId: p.poem_id, poemTitle: p.title }); }
      else if (act === 'images') openImageModal(p);
      else if (act === 'edit') openEditModal(p);
    });

    var editModal = $('#editModal');
    if (editModal) {
      editModal.addEventListener('click', function (e) {
        if (e.target.closest('[data-close-edit]')) { closeEditModal(); return; }
        if (e.target.closest('#editAuthBtn')) { doEditAuth(); return; }
        if (e.target.closest('#editSaveBtn')) { doEditSave(); return; }
        if (e.target.closest('#editCancelBtn')) { closeEditModal(); return; }
        if (e.target.closest('#editChangePwdBtn')) {
          state.editPwdOpen = !state.editPwdOpen;
          state.editPwdError = '';
          renderEditModal();
          var np = $('#editNewPwd');
          if (np) np.focus();
          return;
        }
        if (e.target.closest('#editPwdCancelBtn')) { state.editPwdOpen = false; state.editPwdError = ''; renderEditModal(); return; }
        if (e.target.closest('#editPwdSaveBtn')) { doChangeEditPassword(); return; }
      });
      editModal.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        if (e.target && e.target.id === 'editTokenInput') { e.preventDefault(); doEditAuth(); }
        else if (e.target && e.target.id === 'editNewPwd2') { e.preventDefault(); doChangeEditPassword(); }
      });
    }

    $('#analysisModal').addEventListener('click', function (e) {
      if (e.target.closest('[data-close-analysis]')) { closeAnalysisModal(); return; }
      if (e.target.closest('#analysisPlay')) playAnalysisAudio(state.analysisPoem);
    });
    $('#aiModal').addEventListener('click', function (e) {
      if (e.target.closest('[data-close-ai]')) { closeAiModal(); return; }
      if (e.target.closest('#aiGenerate')) { generateAiPoem(); return; }
      if (e.target.closest('#aiCopy')) {
        var out = $('#aiOutput');
        if (out && out.textContent.trim()) copyText(out.textContent.trim(), '已复制诗词');
      }
    });
    $('#aiModal').addEventListener('change', function (e) {
      if (e.target && e.target.id === 'aiGenre') {
        var group = $('#aiCiPaiGroup');
        if (group) group.hidden = e.target.value !== '5';
      }
    });
    var imageModal = $('#imageModal');
    if (imageModal) {
      imageModal.addEventListener('click', function (e) {
        if (e.target.closest('[data-close-image]')) closeImageModal();
      });
      imageModal.addEventListener('error', function (e) {
        var im = e.target;
        if (im && im.tagName === 'IMG') {
          var fb = im.getAttribute('data-fb');
          if (fb && im.src !== fb) im.src = fb;
        }
      }, true);
    }
    $('#shareModal').addEventListener('click', function (e) {
      if (e.target.closest('[data-close-share]')) { closeShareModal(); return; }
      var action = e.target.closest('[data-share-action]');
      if (!action || action.disabled) return;
      var act = action.getAttribute('data-share-action');
      if (act === 'copy') copyShareImage();
      else if (act === 'text') copyShareText();
      else if (act === 'save') saveShareImage();
      else if (act === 'share') systemShareImage();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var talkModal = $('#talkModal');
        if (talkModal && !talkModal.hidden) return;
        var editModal = $('#editModal');
        if (editModal && !editModal.hidden) {
          if (state.editPwdOpen) { state.editPwdOpen = false; state.editPwdError = ''; renderEditModal(); }
          else closeEditModal();
          return;
        }
        var shareModal = $('#shareModal');
        var analysisModal = $('#analysisModal');
        var aiModal = $('#aiModal');
        var imageModal = $('#imageModal');
        if (imageModal && !imageModal.hidden) closeImageModal();
        else if (shareModal && !shareModal.hidden) closeShareModal();
        else if (analysisModal && !analysisModal.hidden) closeAnalysisModal();
        else if (aiModal && !aiModal.hidden) closeAiModal();
        else if (!$('#poemModal').hidden) closeModal();
      }
    });

    $('#playerPlay').addEventListener('click', function () {
      if (!state.playing) return;
      if (audio.paused) { audio.play().catch(function () {}); emitAudioEvent('play', 'recite'); } else { audio.pause(); emitAudioEvent('pause', 'recite'); }
      updatePlayerUI();
    });
    $('#playerProgress').addEventListener('input', function (e) {
      if (!isFinite(audio.duration) || !audio.duration) return;
      audio.currentTime = (Number(e.target.value) / 100) * audio.duration;
    });
    $('#playerClose').addEventListener('click', function () {
      if (!audio.paused) emitAudioEvent('pause', 'recite');
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      state.playing = null;
      updatePlayerUI();
    });

    window.addEventListener('scroll', function () {
      $('#siteHeader').classList.toggle('is-scrolled', window.scrollY > 8);
      updateMobileTab();
    }, { passive: true });
  }

  function resetFilters() {
    state.scope = 'all';
    state.genre = 'all';
    state.theme = null;
    state.tune = null;
    state.query = '';
    state.sort = 'date-desc';
    state.visible = PAGE_SIZE;
    var inp = $('#searchInput');
    if (inp) inp.value = '';
    var sortEl = $('#sortSelect');
    if (sortEl) sortEl.value = 'date-desc';
    renderLibrary();
  }

  function setHeroByPid(pid) {
    var p = state.byId.get(String(pid));
    if (!p) return false;
    state.todayList = [p];
    state.todayIndex = 0;
    renderHero();
    return true;
  }
  function getHero() { return currentHero(); }
  function getPoem(pid) { return state.byId.get(String(pid)) || null; }
  function getSharePoem() { return state.sharePoem || null; }
  function stopAllAudio() {
    var changed = false;
    if (audio && !audio.paused) { audio.pause(); changed = true; }
    if (analysisAudio && !analysisAudio.paused) { analysisAudio.pause(); changed = true; }
    updatePlayerUI();
    if (typeof updateAnalysisPlayUI === 'function') updateAnalysisPlayUI();
    if (changed) emitAudioEvent('pause', 'stop');
  }
  window.BXApp = {
    setHero: setHeroByPid,
    getHero: getHero,
    getPoem: getPoem,
    getSharePoem: getSharePoem,
    stopAllAudio: stopAllAudio,
    resetFilters: resetFilters
  };

  function init() {
    loadFavorites();
    bindEvents();
    var data = window.BX_PROTO_DATA || { poems: [], rankings: {} };
    state.poems = Array.isArray(data.poems) ? data.poems : [];
    parseRankings(data.rankings || {});
    if (!state.poems.length) {
      $('#heroTitle').textContent = '诗库载入失败';
      $('#heroBody').textContent = '没有读取到诗词数据，请确认 data/library.js 已正确加载。';
      return;
    }
    buildEffective();
    renderAll();
    updateMobileTab();

    loadCloudEdits().then(function () {
      if (state.editsCount > 0) {
        buildEffective();
        renderAll();
      }
      if (window.BXBridge && typeof window.BXBridge.config.hooks.onDataLoaded === 'function') {
        window.BXBridge.config.hooks.onDataLoaded(state.effective, { edits: state.editsCount, source: 'prototype' });
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
