(function () {
  'use strict';
  var DATA = window.BX_HONGLOUMENG;
  var FAV_KEY = 'bx_hongloumeng_favorites_v1';
  var PAGE = 24;
  var GENRE_ORDER = [];
  var TOP_AUTHORS = 10;

  if (!DATA || !Array.isArray(DATA.poems) || !DATA.poems.length) {
    document.body.innerHTML = '<div style="padding:40px;text-align:center;font-family:sans-serif">诗词数据加载失败，请确认 data/tangshi.js 已正确加载。</div>';
    return;
  }

  var POEMS = DATA.poems.slice();
  var BY_ID = new Map();
  var AUTHOR_ORDER = new Map();
  var AUTHOR_COUNT = new Map();
  DATA.authors.forEach(function (a, i) { AUTHOR_ORDER.set(a.name, i); AUTHOR_COUNT.set(a.name, a.count); });
  POEMS.forEach(function (p) { BY_ID.set(p.id, p); });

  var state = {
    query: '',
    genre: 'all',
    author: 'all',
    sort: 'id',
    favOnly: false,
    visible: PAGE,
    favorites: loadFavs(),
    filtered: [],
    detailId: null,
    detailList: [],
    analysisId: null,
    playingId: null,
    audioLoading: null
  };

  var AUDIO_BASES = [
    'https://audio.bingxue2026.com',
    'https://pub-1f89bdd823e748d3b468bb1566f0c2a5.r2.dev'
  ];
  var detailAudio = new Audio();
  detailAudio.preload = 'none';
  var audioReq = 0;

  var $ = function (s, root) { return (root || document).querySelector(s); };
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  var toastTimer = null;

  function loadFavs() {
    try {
      var raw = localStorage.getItem(FAV_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (e) { return new Set(); }
  }
  function saveFavs() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(state.favorites))); } catch (e) {}
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function toast(msg) {
    var el = $('#hlmToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2200);
  }
  function padId(id) { return String(id); }
  function bodyText(p) { return (p.body || []).join('\n'); }
  function audioUrls(id) {
    var enc = encodeURIComponent(String(id));
    return AUDIO_BASES.map(function (base) { return base + '/hongloumeng/' + enc + '_poem.mp3'; });
  }
  function containsSquare(p) { return bodyText(p).indexOf('□') >= 0; }

  function applyFilters(keepVisible) {
    var q = state.query.trim().toLowerCase();
    var qnum = /^\d+$/.test(q) ? parseInt(q, 10) : null;
    state.filtered = POEMS.filter(function (p) {
      if (state.genre !== 'all' && p.genre !== state.genre) return false;
      if (state.author !== 'all' && p.author !== state.author) return false;
      if (state.favOnly && !state.favorites.has(p.id)) return false;
      if (!q) return true;
      if (qnum !== null && parseInt(p.id, 10) === qnum) return true;
      var hay = (p.id + ' ' + p.title + ' ' + p.author + ' ' + p.genre + ' ' + (p.body || []).join(' ')).toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    state.filtered.sort(function (a, b) {
      if (state.sort === 'title') return a.title.localeCompare(b.title, 'zh-Hans-CN');
      if (state.sort === 'author') {
        var oa = AUTHOR_ORDER.has(a.author) ? AUTHOR_ORDER.get(a.author) : 9999;
        var ob = AUTHOR_ORDER.has(b.author) ? AUTHOR_ORDER.get(b.author) : 9999;
        if (oa !== ob) return oa - ob;
        return parseInt(a.id, 10) - parseInt(b.id, 10);
      }
      return parseInt(a.id, 10) - parseInt(b.id, 10);
    });
    if (!keepVisible) state.visible = PAGE;
  }

  function renderStats() {
    var el = $('#hlmStats');
    if (!el) return;
    var anaMap = window.BX_HONGLOUMENG_ANALYSIS || {};
    var anaCount = Object.keys(anaMap).length;
    var parts = ['<span class="hlm-stat"><b>' + POEMS.length + '</b> 篇</span>',
      '<span class="hlm-stat"><b>' + DATA.authorCount + '</b> 位作者</span>',
      '<span class="hlm-stat"><b>' + anaCount + '</b> 篇赏析</span>',
      '<span class="hlm-stat"><b>' + POEMS.length + '</b> 条朗读</span>'];
    el.innerHTML = parts.join('');
  }

  function renderGenreChips() {
    var el = $('#hlmGenreChips');
    if (!el) return;
    var html = '<button type="button" class="hlm-chip' + (state.genre === 'all' ? ' is-active' : '') + '" data-genre="all">全部 <small>' + POEMS.length + '</small></button>';
    GENRE_ORDER.forEach(function (g) {
      var n = DATA.genres[g] || 0;
      html += '<button type="button" class="hlm-chip' + (state.genre === g ? ' is-active' : '') + '" data-genre="' + escapeHtml(g) + '">' + escapeHtml(g) + ' <small>' + n + '</small></button>';
    });
    el.innerHTML = html;
  }

  function topAuthorNames() {
    var names = DATA.authors.slice(0, TOP_AUTHORS).map(function (a) { return a.name; });
    if (state.author !== 'all' && names.indexOf(state.author) < 0) names.push(state.author);
    return names;
  }

  function renderAuthorChips() {
    var el = $('#hlmAuthorChips');
    if (!el) return;
    var html = '<button type="button" class="hlm-chip' + (state.author === 'all' ? ' is-active' : '') + '" data-author="all">全部</button>';
    topAuthorNames().forEach(function (name) {
      html += '<button type="button" class="hlm-chip' + (state.author === name ? ' is-active' : '') + '" data-author="' + escapeHtml(name) + '">' + escapeHtml(name) + ' <small>' + (AUTHOR_COUNT.get(name) || 0) + '</small></button>';
    });
    el.innerHTML = html;
  }

  function renderAuthorIndex() {
    var el = $('#hlmAuthorIndex');
    if (!el) return;
    el.innerHTML = DATA.authors.map(function (a) {
      return '<button type="button" class="hlm-author-item' + (state.author === a.name ? ' is-active' : '') + '" data-author="' + escapeHtml(a.name) + '"><span>' + escapeHtml(a.name) + '</span><small>' + a.count + '</small></button>';
    }).join('');
    var btn = $('#hlmAllAuthorsBtn');
    if (btn) btn.textContent = '全部作者（' + DATA.authors.length + '）';
  }

  function renderActive() {
    var el = $('#hlmActive');
    if (!el) return;
    var parts = [];
    if (state.query.trim()) parts.push('<span class="hlm-pill">搜索：' + escapeHtml(state.query.trim()) + ' <button type="button" data-clear="query" aria-label="清除搜索">×</button></span>');
    if (state.genre !== 'all') parts.push('<span class="hlm-pill">体裁：' + escapeHtml(state.genre) + ' <button type="button" data-clear="genre" aria-label="清除体裁">×</button></span>');
    if (state.author !== 'all') parts.push('<span class="hlm-pill">作者：' + escapeHtml(state.author) + ' <button type="button" data-clear="author" aria-label="清除作者">×</button></span>');
    if (state.favOnly) parts.push('<span class="hlm-pill">仅看收藏 <button type="button" data-clear="fav" aria-label="清除收藏筛选">×</button></span>');
    if (!parts.length) { el.hidden = true; el.innerHTML = ''; return; }
    parts.push('<button type="button" class="hlm-clear-link" data-clear="all">清除筛选</button>');
    el.hidden = false;
    el.innerHTML = '已筛选：' + parts.join('');
  }

  function cardHtml(p) {
    var body = (p.body || []).slice(0, 2).join('\n');
    var faved = state.favorites.has(p.id);
    return '<article class="hlm-card" data-genre="' + escapeHtml(p.genre) + '" data-id="' + escapeHtml(p.id) + '" tabindex="0" role="button" aria-label="品读 ' + escapeHtml(p.title) + '">' +
      '<button type="button" class="hlm-fav' + (faved ? ' is-on' : '') + '" data-fav="' + escapeHtml(p.id) + '" aria-label="' + (faved ? '取消收藏' : '收藏') + '" title="' + (faved ? '取消收藏' : '收藏') + '">' + (faved ? '♥' : '♡') + '</button>' +
      '<div class="hlm-card-top"><span class="hlm-id">' + escapeHtml(p.id) + '</span><span class="hlm-genre">' + escapeHtml(p.genre) + '</span></div>' +
      '<h3 class="hlm-card-title">' + escapeHtml(p.title) + '</h3>' +
      '<div class="hlm-card-author"><b>' + escapeHtml(p.author) + '</b> · 红楼梦诗词</div>' +
      '<div class="hlm-card-body">' + escapeHtml(body) + '</div>' +
      '<div class="hlm-card-foot"><span>共 ' + (p.body || []).length + ' 行</span><span class="hlm-open">品读全文 →</span></div>' +
      '</article>';
  }

  function renderGrid() {
    var grid = $('#hlmGrid');
    var empty = $('#hlmEmpty');
    var more = $('#hlmLoadMore');
    var found = $('#hlmFound');
    var favCount = $('#hlmFavCount');
    if (favCount) favCount.textContent = state.favorites.size;
    var total = state.filtered.length;
    if (found) found.innerHTML = '找到 <b>' + total + '</b> 篇' + (total ? '（已显示 ' + Math.min(state.visible, total) + ' 篇）' : '');
    if (!total) {
      grid.innerHTML = '';
      if (empty) empty.hidden = false;
      if (more) more.hidden = true;
      return;
    }
    if (empty) empty.hidden = true;
    var slice = state.filtered.slice(0, state.visible);
    grid.innerHTML = slice.map(cardHtml).join('');
    if (more) {
      more.hidden = state.visible >= total;
      var remain = Math.max(0, total - state.visible);
      more.textContent = '再显示 ' + Math.min(PAGE, remain) + ' 篇（还剩 ' + remain + ' 篇）';
    }
  }

  function renderAll(keepVisible) {
    applyFilters(keepVisible);
    renderGenreChips();
    renderAuthorChips();
    renderAuthorIndex();
    renderActive();
    renderGrid();
    var favChip = $('#hlmFavChip');
    if (favChip) favChip.classList.toggle('is-active', state.favOnly);
  }

  function clearFilter(kind) {
    if (kind === 'query') { state.query = ''; var inp = $('#hlmSearch'); if (inp) inp.value = ''; }
    else if (kind === 'genre') state.genre = 'all';
    else if (kind === 'author') state.author = 'all';
    else if (kind === 'fav') state.favOnly = false;
    else if (kind === 'all') {
      state.query = ''; state.genre = 'all'; state.author = 'all'; state.favOnly = false;
      var input = $('#hlmSearch'); if (input) input.value = '';
    }
    renderAll();
  }

  function openDetail(id) {
    var p = BY_ID.get(String(id));
    if (!p) return;
    var list = state.filtered.length && state.filtered.some(function (x) { return x.id === p.id; }) ? state.filtered : POEMS;
    stopDetailAudio();
    state.detailList = list;
    state.detailId = p.id;
    renderDetail();
    var modal = $('#hlmDetail');
    if (modal) modal.hidden = false;
    document.body.classList.add('hlm-modal-open');
    try { history.replaceState(null, '', '#' + p.id); } catch (e) {}
    var closeBtn = $('#hlmDetail .hlm-modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function renderDetail() {
    var p = BY_ID.get(state.detailId);
    if (!p) return;
    var idx = state.detailList.findIndex(function (x) { return x.id === p.id; });
    var prev = idx > 0 ? state.detailList[idx - 1] : null;
    var next = idx >= 0 && idx < state.detailList.length - 1 ? state.detailList[idx + 1] : null;
    var faved = state.favorites.has(p.id);
    var html =
      '<div class="hlm-detail-meta"><span class="hlm-detail-id">第 ' + escapeHtml(p.id) + ' 篇</span><span class="hlm-detail-genre">' + escapeHtml(p.genre) + '</span><span>红楼梦诗词</span></div>' +
      '<h2 class="hlm-detail-title" id="hlmDetailTitle">' + escapeHtml(p.title) + '</h2>' +
      '<div class="hlm-detail-author">作者：<b>' + escapeHtml(p.author) + '</b></div>' +
      '<div class="hlm-detail-body">' + escapeHtml(bodyText(p)) + '</div>' +
      (containsSquare(p) ? '<div class="hlm-note">原文此处有一字空缺（□），按源文件《红楼梦诗词曲赋全集》原样保留。</div>' : '') +
      '<div class="hlm-detail-actions">' +
        '<button type="button" class="hlm-btn hlm-btn-primary" data-hlm-act="play">▶ 听录音</button>' +
        '<button type="button" class="hlm-btn hlm-btn-blue" data-hlm-act="analyze">赏解析</button>' +
        '<button type="button" class="hlm-btn" data-hlm-act="copy">复制全文</button>' +
        '<button type="button" class="hlm-btn hlm-btn-fav' + (faved ? ' is-on' : '') + '" data-hlm-act="fav">' + (faved ? '♥ 已收藏' : '♡ 收藏') + '</button>' +
      '</div>' +
      '<div class="hlm-detail-nav">' +
        '<button type="button" class="hlm-btn" data-hlm-act="prev"' + (prev ? '' : ' disabled') + '>← 上一篇</button>' +
        '<span class="hlm-detail-pos">' + (idx >= 0 ? (idx + 1) + ' / ' + state.detailList.length : '') + '</span>' +
        '<button type="button" class="hlm-btn" data-hlm-act="next"' + (next ? '' : ' disabled') + '>下一篇 →</button>' +
      '</div>';
    var body = $('#hlmDetailBody');
    if (body) body.innerHTML = html;
    updateAudioBtn();
  }

  function updateAudioBtn() {
    var btn = $('#hlmDetail [data-hlm-act="play"]');
    if (!btn) return;
    var p = BY_ID.get(state.detailId);
    if (!p) return;
    var playing = state.playingId === p.id && !detailAudio.paused;
    btn.textContent = state.audioLoading === p.id ? '加载中…' : (playing ? '⏸ 暂停' : '▶ 听录音');
  }

  function stopDetailAudio() {
    audioReq++;
    try { detailAudio.pause(); detailAudio.removeAttribute('src'); detailAudio.load(); } catch (e) {}
    detailAudio.onerror = null;
    detailAudio.onplaying = null;
    detailAudio.onended = null;
    state.playingId = null;
    state.audioLoading = null;
    updateAudioBtn();
  }

  function playRecording(id) {
    var p = BY_ID.get(String(id));
    if (!p) return;
    if (state.playingId === p.id && !detailAudio.paused) { detailAudio.pause(); updateAudioBtn(); return; }
    stopDetailAudio();
    var token = ++audioReq;
    var urls = audioUrls(p.id);
    var idx = 0;
    var loadingUrl = '';
    state.playingId = p.id;
    state.audioLoading = p.id;
    updateAudioBtn();
    function fail(msg) {
      if (token !== audioReq) return;
      state.playingId = null;
      state.audioLoading = null;
      updateAudioBtn();
      toast(msg || '录音加载失败，请稍后再试');
    }
    function tryNext() {
      if (token !== audioReq) return;
      if (idx >= urls.length) { fail('录音加载失败，请稍后再试'); return; }
      loadingUrl = urls[idx++];
      detailAudio.onerror = function () { if (token === audioReq) { loadingUrl = ''; tryNext(); } };
      detailAudio.onplaying = function () { if (token !== audioReq) return; loadingUrl = ''; state.audioLoading = null; updateAudioBtn(); };
      detailAudio.onended = function () { if (token !== audioReq) return; loadingUrl = ''; state.playingId = null; state.audioLoading = null; updateAudioBtn(); };
      detailAudio.src = loadingUrl;
      detailAudio.load();
      var pr;
      try { pr = detailAudio.play(); } catch (e) { loadingUrl = ''; tryNext(); return; }
      if (pr && pr.catch) pr.catch(function () { if (token === audioReq && loadingUrl) { loadingUrl = ''; tryNext(); } });
    }
    tryNext();
  }

  function closeDetail() {
    var modal = $('#hlmDetail');
    if (!modal || modal.hidden) return;
    closeAnalysis();
    stopDetailAudio();
    modal.hidden = true;
    state.detailId = null;
    document.body.classList.remove('hlm-modal-open');
    if (location.hash && BY_ID.has(location.hash.slice(1))) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }
  }

  function renderAnalysis() {
    var p = BY_ID.get(state.analysisId);
    if (!p) return;
    var map = window.BX_HONGLOUMENG_ANALYSIS || {};
    var analysis = map[p.id] || '';
    var html =
      '<div class="hlm-detail-meta"><span class="hlm-detail-id">第 ' + escapeHtml(p.id) + ' 篇</span><span class="hlm-detail-genre">' + escapeHtml(p.genre) + '</span><span>红楼梦诗词</span></div>' +
      '<h2 class="hlm-detail-title" id="hlmAnalysisTitle">' + escapeHtml(p.title) + '</h2>' +
      '<div class="hlm-detail-author">作者：<b>' + escapeHtml(p.author) + '</b></div>' +
      '<div class="hlm-analysis-label">原文</div>' +
      '<div class="hlm-analysis-poem">' + escapeHtml(bodyText(p)) + '</div>' +
      '<div class="hlm-analysis-label">赏析</div>' +
      (analysis
        ? '<div class="hlm-analysis-text">' + escapeHtml(analysis) + '</div>'
        : '<div class="hlm-analysis-text">这篇红楼梦诗词的解析内容正在整理中，稍后再来查看。</div>') +
      '<div class="hlm-analysis-actions"><button type="button" class="hlm-btn" data-hlm-analysis-close>← 返回原文</button></div>';
    var body = $('#hlmAnalysisBody');
    if (body) { body.innerHTML = html; body.scrollTop = 0; }
  }

  function openAnalysis(id) {
    var p = BY_ID.get(String(id));
    if (!p) return;
    state.analysisId = p.id;
    renderAnalysis();
    var modal = $('#hlmAnalysis');
    if (modal) modal.hidden = false;
    document.body.classList.add('hlm-modal-open');
    var closeBtn = modal && modal.querySelector('.hlm-modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeAnalysis() {
    var modal = $('#hlmAnalysis');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    state.analysisId = null;
    var btn = $('#hlmDetail [data-hlm-act="analyze"]');
    if (btn) btn.focus();
  }

  function toggleFavorite(id) {
    if (!id) return;
    if (state.favorites.has(id)) { state.favorites.delete(id); toast('已取消收藏'); }
    else { state.favorites.add(id); toast('已收藏'); }
    saveFavs();
    renderAll(true);
    if (state.detailId === id) renderDetail();
  }

  function copyPoem(id) {
    var p = BY_ID.get(String(id));
    if (!p) return;
    var text = p.title + '\n' + p.author + '\n\n' + bodyText(p);
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        toast(ok ? '已复制全文' : '复制失败，请长按诗句手动复制');
      } catch (e) { toast('复制失败，请长按诗句手动复制'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制全文'); }).catch(fallback);
    } else fallback();
  }

  function randomPoem() {
    var list = state.filtered.length ? state.filtered : POEMS;
    var p = list[Math.floor(Math.random() * list.length)];
    if (p) openDetail(p.id);
  }

  function bindEvents() {
    var search = $('#hlmSearch');
    var searchTimer = null;
    if (search) search.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { state.query = search.value; renderAll(); }, 120);
    });
    $('#hlmGenreChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-genre]'); if (!b) return;
      state.genre = b.getAttribute('data-genre'); renderAll();
    });
    $('#hlmAuthorChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-author]'); if (!b) return;
      var v = b.getAttribute('data-author');
      state.author = (v === state.author && v !== 'all') ? 'all' : v;
      renderAll();
    });
    $('#hlmAuthorIndex').addEventListener('click', function (e) {
      var b = e.target.closest('[data-author]'); if (!b) return;
      var v = b.getAttribute('data-author');
      state.author = (v === state.author) ? 'all' : v;
      var idx = $('#hlmAuthorIndex');
      if (idx) idx.hidden = true;
      var ab = $('#hlmAllAuthorsBtn');
      if (ab) ab.setAttribute('aria-expanded', 'false');
      renderAll();
    });
    $('#hlmAllAuthorsBtn').addEventListener('click', function () {
      var idx = $('#hlmAuthorIndex');
      var open = idx.hidden;
      idx.hidden = !open;
      this.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $('#hlmSort').addEventListener('change', function () { state.sort = this.value; renderAll(); });
    $('#hlmFavChip').addEventListener('click', function () { state.favOnly = !state.favOnly; renderAll(); });
    $('#hlmLoadMore').addEventListener('click', function () { state.visible += PAGE; renderGrid(); });
    $('#hlmEmptyClear').addEventListener('click', function () { clearFilter('all'); });
    $('#hlmActive').addEventListener('click', function (e) {
      var b = e.target.closest('[data-clear]'); if (!b) return;
      clearFilter(b.getAttribute('data-clear'));
    });
    $('#hlmRandomBtn').addEventListener('click', randomPoem);
    $('#hlmGrid').addEventListener('click', function (e) {
      var fav = e.target.closest('[data-fav]');
      if (fav) { e.stopPropagation(); toggleFavorite(fav.getAttribute('data-fav')); return; }
      var card = e.target.closest('.hlm-card');
      if (card) openDetail(card.getAttribute('data-id'));
    });
    $('#hlmGrid').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('.hlm-card');
      if (card && !e.target.closest('button')) { e.preventDefault(); openDetail(card.getAttribute('data-id')); }
    });
    $('#hlmAnalysis').addEventListener('click', function (e) {
      if (e.target.closest('[data-hlm-analysis-close]')) { closeAnalysis(); }
    });
    $('#hlmDetail').addEventListener('click', function (e) {
      if (e.target.closest('[data-hlm-close]')) { closeDetail(); return; }
      var btn = e.target.closest('[data-hlm-act]');
      if (!btn || btn.disabled) return;
      var act = btn.getAttribute('data-hlm-act');
      if (act === 'copy') copyPoem(state.detailId);
      else if (act === 'fav') toggleFavorite(state.detailId);
      else if (act === 'play') playRecording(state.detailId);
      else if (act === 'analyze') openAnalysis(state.detailId);
      else if (act === 'prev' || act === 'next') {
        var idx = state.detailList.findIndex(function (x) { return x.id === state.detailId; });
        var np = act === 'prev' ? state.detailList[idx - 1] : state.detailList[idx + 1];
        if (np) { stopDetailAudio(); state.detailId = np.id; renderDetail(); try { history.replaceState(null, '', '#' + np.id); } catch (e) {} }
      }
    });
    document.addEventListener('keydown', function (e) {
      var analysisModal = $('#hlmAnalysis');
      if (analysisModal && !analysisModal.hidden) {
        if (e.key === 'Escape') closeAnalysis();
        return;
      }
      var modal = $('#hlmDetail');
      if (!modal || modal.hidden) return;
      if (e.key === 'Escape') closeDetail();
      else if (e.key === 'ArrowLeft' && state.detailList.length) {
        var idx = state.detailList.findIndex(function (x) { return x.id === state.detailId; });
        if (idx > 0) { stopDetailAudio(); state.detailId = state.detailList[idx - 1].id; renderDetail(); try { history.replaceState(null, '', '#' + state.detailId); } catch (e2) {} }
      } else if (e.key === 'ArrowRight' && state.detailList.length) {
        var idx2 = state.detailList.findIndex(function (x) { return x.id === state.detailId; });
        if (idx2 >= 0 && idx2 < state.detailList.length - 1) { stopDetailAudio(); state.detailId = state.detailList[idx2 + 1].id; renderDetail(); try { history.replaceState(null, '', '#' + state.detailId); } catch (e2) {} }
      }
    });
  }

  function init() {
    renderStats();
    var placeholder = $('#hlmSearch');
    if (placeholder) placeholder.placeholder = '按篇号 1–' + POEMS.length + '、标题、作者或诗句搜索，如：001、黛玉、葬花吟、满纸荒唐言';
    bindEvents();
    renderAll();
    var hash = location.hash ? location.hash.slice(1) : '';
    if (hash && BY_ID.has(hash)) openDetail(hash);
  }

  init();
})();
