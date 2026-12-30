(function () {
  'use strict';
  var DATA = window.BX_NALAN;
  var FAV_KEY = 'bx_nalan_favorites_v1';
  var PAGE = 24;
  var TOP_AUTHORS = 10;
  var TOP_TUNES = 10;

  if (!DATA || !Array.isArray(DATA.poems) || !DATA.poems.length) {
    document.body.innerHTML = '<div style="padding:40px;text-align:center;font-family:sans-serif">纳兰词数据加载失败，请确认 data/nalan.js 已正确加载。</div>';
    return;
  }

  var POEMS = DATA.poems.slice();
  var BY_ID = new Map();
  var AUTHOR_ORDER = new Map();
  var AUTHOR_COUNT = new Map();
  var TUNE_ORDER = new Map();
  var TUNE_COUNT = new Map();
  DATA.authors.forEach(function (a, i) { AUTHOR_ORDER.set(a.name, i); AUTHOR_COUNT.set(a.name, a.count); });
  DATA.tunes.forEach(function (t, i) { TUNE_ORDER.set(t.name, i); TUNE_COUNT.set(t.name, t.count); });
  POEMS.forEach(function (p) { BY_ID.set(p.id, p); });

  var state = {
    query: '',
    tune: 'all',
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
    var el = $('#nlToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2200);
  }
  function bodyText(p) { return (p.body || []).join('\n'); }
  function audioUrls(id) {
    var enc = encodeURIComponent(String(id));
    return AUDIO_BASES.map(function (base) { return base + '/nalanci/' + enc + '_poem.mp3'; });
  }

  function applyFilters(keepVisible) {
    var q = state.query.trim().toLowerCase();
    var qnum = /^\d+$/.test(q) ? parseInt(q, 10) : null;
    state.filtered = POEMS.filter(function (p) {
      if (state.tune !== 'all' && p.tune !== state.tune) return false;
      if (state.author !== 'all' && p.author !== state.author) return false;
      if (state.favOnly && !state.favorites.has(p.id)) return false;
      if (!q) return true;
      if (qnum !== null && parseInt(p.id, 10) === qnum) return true;
      var hay = (p.id + ' ' + p.title + ' ' + p.author + ' ' + (p.tune || '') + ' ' + (p.body || []).join(' ')).toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    state.filtered.sort(function (a, b) {
      if (state.sort === 'title') return (a.tune || '').localeCompare(b.tune || '', 'zh-Hans-CN') || a.title.localeCompare(b.title, 'zh-Hans-CN') || parseInt(a.id, 10) - parseInt(b.id, 10);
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
    var el = $('#nlStats');
    if (!el) return;
    el.innerHTML =
      '<span class="nl-stat"><b>' + POEMS.length + '</b> 首</span>' +
      '<span class="nl-stat"><b>' + DATA.authorCount + '</b> 位词人</span>' +
      '<span class="nl-stat"><b>' + DATA.tuneCount + '</b> 个词牌</span>';
  }

  function topTuneNames() {
    var names = DATA.tunes.slice(0, TOP_TUNES).map(function (t) { return t.name; });
    if (state.tune !== 'all' && names.indexOf(state.tune) < 0) names.push(state.tune);
    return names;
  }
  function renderTuneChips() {
    var el = $('#nlTuneChips');
    if (!el) return;
    var html = '<button type="button" class="nl-chip' + (state.tune === 'all' ? ' is-active' : '') + '" data-tune="all">全部</button>';
    topTuneNames().forEach(function (name) {
      html += '<button type="button" class="nl-chip' + (state.tune === name ? ' is-active' : '') + '" data-tune="' + escapeHtml(name) + '">' + escapeHtml(name) + ' <small>' + (TUNE_COUNT.get(name) || 0) + '</small></button>';
    });
    el.innerHTML = html;
  }
  function renderTuneIndex() {
    var el = $('#nlTuneIndex');
    if (!el) return;
    el.innerHTML = DATA.tunes.map(function (t) {
      return '<button type="button" class="nl-author-item' + (state.tune === t.name ? ' is-active' : '') + '" data-tune="' + escapeHtml(t.name) + '"><span>' + escapeHtml(t.name) + '</span><small>' + t.count + '</small></button>';
    }).join('');
    var btn = $('#nlAllTunesBtn');
    if (btn) btn.textContent = '全部词牌（' + DATA.tunes.length + '）';
  }

  function topAuthorNames() {
    var names = DATA.authors.slice(0, TOP_AUTHORS).map(function (a) { return a.name; });
    if (state.author !== 'all' && names.indexOf(state.author) < 0) names.push(state.author);
    return names;
  }
  function renderAuthorChips() {
    var el = $('#nlAuthorChips');
    if (!el) return;
    var html = '<button type="button" class="nl-chip' + (state.author === 'all' ? ' is-active' : '') + '" data-author="all">全部</button>';
    topAuthorNames().forEach(function (name) {
      html += '<button type="button" class="nl-chip' + (state.author === name ? ' is-active' : '') + '" data-author="' + escapeHtml(name) + '">' + escapeHtml(name) + ' <small>' + (AUTHOR_COUNT.get(name) || 0) + '</small></button>';
    });
    el.innerHTML = html;
  }
  function renderAuthorIndex() {
    var el = $('#nlAuthorIndex');
    if (!el) return;
    el.innerHTML = DATA.authors.map(function (a) {
      return '<button type="button" class="nl-author-item' + (state.author === a.name ? ' is-active' : '') + '" data-author="' + escapeHtml(a.name) + '"><span>' + escapeHtml(a.name) + '</span><small>' + a.count + '</small></button>';
    }).join('');
    var btn = $('#nlAllAuthorsBtn');
    if (btn) btn.textContent = '全部词人（' + DATA.authors.length + '）';
  }

  function renderActive() {
    var el = $('#nlActive');
    if (!el) return;
    var parts = [];
    if (state.query.trim()) parts.push('<span class="nl-pill">搜索：' + escapeHtml(state.query.trim()) + ' <button type="button" data-clear="query" aria-label="清除搜索">×</button></span>');
    if (state.tune !== 'all') parts.push('<span class="nl-pill">词牌：' + escapeHtml(state.tune) + ' <button type="button" data-clear="tune" aria-label="清除词牌">×</button></span>');
    if (state.author !== 'all') parts.push('<span class="nl-pill">词人：' + escapeHtml(state.author) + ' <button type="button" data-clear="author" aria-label="清除词人">×</button></span>');
    if (state.favOnly) parts.push('<span class="nl-pill">仅看收藏 <button type="button" data-clear="fav" aria-label="清除收藏筛选">×</button></span>');
    if (!parts.length) { el.hidden = true; el.innerHTML = ''; return; }
    parts.push('<button type="button" class="nl-clear-link" data-clear="all">清除筛选</button>');
    el.hidden = false;
    el.innerHTML = '已筛选：' + parts.join('');
  }

  function cardHtml(p) {
    var preview = (p.body || []).slice(0, 2).join('\n');
    var faved = state.favorites.has(p.id);
    return '<article class="nl-card" data-genre="' + escapeHtml(p.genre) + '" data-id="' + escapeHtml(p.id) + '" tabindex="0" role="button" aria-label="品读 ' + escapeHtml(p.title) + '">' +
      '<button type="button" class="nl-fav' + (faved ? ' is-on' : '') + '" data-fav="' + escapeHtml(p.id) + '" aria-label="' + (faved ? '取消收藏' : '收藏') + '" title="' + (faved ? '取消收藏' : '收藏') + '">' + (faved ? '♥' : '♡') + '</button>' +
      '<div class="nl-card-top"><span class="nl-id">' + escapeHtml(p.id) + '</span><span class="nl-genre">' + escapeHtml(p.genre) + '</span></div>' +
      '<h3 class="nl-card-title">' + escapeHtml(p.title) + '</h3>' +
      '<div class="nl-card-author"><b>' + escapeHtml(p.author) + '</b> · 清词</div>' +
      '<div class="nl-card-body">' + escapeHtml(preview) + '</div>' +
      '<div class="nl-card-foot"><span>共 ' + (p.body || []).length + ' 句</span><span class="nl-open">品读全文 →</span></div>' +
      '</article>';
  }

  function renderGrid() {
    var grid = $('#nlGrid');
    var empty = $('#nlEmpty');
    var more = $('#nlLoadMore');
    var found = $('#nlFound');
    var favCount = $('#nlFavCount');
    if (favCount) favCount.textContent = state.favorites.size;
    var total = state.filtered.length;
    if (found) found.innerHTML = '找到 <b>' + total + '</b> 首' + (total ? '（已显示 ' + Math.min(state.visible, total) + ' 首）' : '');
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
      more.textContent = '再显示 ' + Math.min(PAGE, remain) + ' 首（还剩 ' + remain + ' 首）';
    }
  }

  function renderAll(keepVisible) {
    applyFilters(keepVisible);
    renderTuneChips();
    renderTuneIndex();
    renderAuthorChips();
    renderAuthorIndex();
    renderActive();
    renderGrid();
    var favChip = $('#nlFavChip');
    if (favChip) favChip.classList.toggle('is-active', state.favOnly);
  }

  function clearFilter(kind) {
    if (kind === 'query') { state.query = ''; var inp = $('#nlSearch'); if (inp) inp.value = ''; }
    else if (kind === 'tune') state.tune = 'all';
    else if (kind === 'author') state.author = 'all';
    else if (kind === 'fav') state.favOnly = false;
    else if (kind === 'all') {
      state.query = ''; state.tune = 'all'; state.author = 'all'; state.favOnly = false;
      var input = $('#nlSearch'); if (input) input.value = '';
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
    var modal = $('#nlDetail');
    if (modal) modal.hidden = false;
    document.body.classList.add('nl-modal-open');
    try { history.replaceState(null, '', '#' + p.id); } catch (e) {}
    var closeBtn = $('#nlDetail .nl-modal-close');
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
      '<div class="nl-detail-meta"><span class="nl-detail-id">第 ' + escapeHtml(p.id) + ' 首</span><span class="nl-detail-genre">' + escapeHtml(p.genre) + '</span><span>纳兰词全集</span></div>' +
      '<h2 class="nl-detail-title" id="nlDetailTitle">' + escapeHtml(p.title) + '</h2>' +
      '<div class="nl-detail-author">作者：<b>' + escapeHtml(p.author) + '</b></div>' +
      '<div class="nl-detail-body">' + escapeHtml(bodyText(p)) + '</div>' +
      '<div class="nl-detail-actions">' +
        '<button type="button" class="nl-btn nl-btn-primary" data-nl-act="play">▶ 听录音</button>' +
        '<button type="button" class="nl-btn nl-btn-blue" data-nl-act="analyze">赏解析</button>' +
        '<button type="button" class="nl-btn" data-nl-act="copy">复制全文</button>' +
        '<button type="button" class="nl-btn nl-btn-fav' + (faved ? ' is-on' : '') + '" data-nl-act="fav">' + (faved ? '♥ 已收藏' : '♡ 收藏') + '</button>' +
      '</div>' +
      '<div class="nl-detail-nav">' +
        '<button type="button" class="nl-btn" data-nl-act="prev"' + (prev ? '' : ' disabled') + '>← 上一首</button>' +
        '<span class="nl-detail-pos">' + (idx >= 0 ? (idx + 1) + ' / ' + state.detailList.length : '') + '</span>' +
        '<button type="button" class="nl-btn" data-nl-act="next"' + (next ? '' : ' disabled') + '>下一首 →</button>' +
      '</div>';
    var body = $('#nlDetailBody');
    if (body) { body.innerHTML = html; }
    updateAudioBtn();
  }

  function updateAudioBtn() {
    var btn = $('#nlDetail [data-nl-act="play"]');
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
    var modal = $('#nlDetail');
    if (!modal || modal.hidden) return;
    closeAnalysis();
    stopDetailAudio();
    modal.hidden = true;
    state.detailId = null;
    document.body.classList.remove('nl-modal-open');
    if (location.hash && BY_ID.has(location.hash.slice(1))) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }
  }

  function renderAnalysis() {
    var p = BY_ID.get(state.analysisId);
    if (!p) return;
    var map = window.BX_NALAN_ANALYSIS || {};
    var analysis = map[p.id] || '';
    var html =
      '<div class="nl-detail-meta"><span class="nl-detail-id">第 ' + escapeHtml(p.id) + ' 首</span><span class="nl-detail-genre">' + escapeHtml(p.genre) + '</span><span>纳兰词全集</span></div>' +
      '<h2 class="nl-detail-title" id="nlAnalysisTitle">' + escapeHtml(p.title) + '</h2>' +
      '<div class="nl-detail-author">作者：<b>' + escapeHtml(p.author) + '</b></div>' +
      '<div class="nl-analysis-label">原文</div>' +
      '<div class="nl-analysis-poem">' + escapeHtml(bodyText(p)) + '</div>' +
      '<div class="nl-analysis-label">赏析</div>' +
      (analysis
        ? '<div class="nl-analysis-text">' + escapeHtml(analysis) + '</div>'
        : '<div class="nl-analysis-text">这首纳兰词的解析内容正在整理中，稍后再来查看。</div>') +
      '<div class="nl-analysis-actions"><button type="button" class="nl-btn" data-nl-analysis-close>← 返回原文</button></div>';
    var body = $('#nlAnalysisBody');
    if (body) { body.innerHTML = html; body.scrollTop = 0; }
  }

  function openAnalysis(id) {
    var p = BY_ID.get(String(id));
    if (!p) return;
    state.analysisId = p.id;
    renderAnalysis();
    var modal = $('#nlAnalysis');
    if (modal) modal.hidden = false;
    document.body.classList.add('nl-modal-open');
    var closeBtn = modal && modal.querySelector('.nl-modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeAnalysis() {
    var modal = $('#nlAnalysis');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    state.analysisId = null;
    var btn = $('#nlDetail [data-nl-act="analyze"]');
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

  function hideIndexPair(indexSel, btnSel) {
    var idx = $(indexSel); if (idx) idx.hidden = true;
    var b = $(btnSel); if (b) b.setAttribute('aria-expanded', 'false');
  }

  function bindEvents() {
    var search = $('#nlSearch');
    var searchTimer = null;
    if (search) search.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { state.query = search.value; renderAll(); }, 120);
    });
    $('#nlTuneChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tune]'); if (!b) return;
      var v = b.getAttribute('data-tune');
      state.tune = (v === state.tune && v !== 'all') ? 'all' : v;
      renderAll();
    });
    $('#nlTuneIndex').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tune]'); if (!b) return;
      var v = b.getAttribute('data-tune');
      state.tune = (v === state.tune) ? 'all' : v;
      hideIndexPair('#nlTuneIndex', '#nlAllTunesBtn');
      renderAll();
    });
    $('#nlAllTunesBtn').addEventListener('click', function () {
      var idx = $('#nlTuneIndex');
      var open = idx.hidden;
      idx.hidden = !open;
      this.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $('#nlAuthorChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-author]'); if (!b) return;
      var v = b.getAttribute('data-author');
      state.author = (v === state.author && v !== 'all') ? 'all' : v;
      renderAll();
    });
    $('#nlAuthorIndex').addEventListener('click', function (e) {
      var b = e.target.closest('[data-author]'); if (!b) return;
      var v = b.getAttribute('data-author');
      state.author = (v === state.author) ? 'all' : v;
      hideIndexPair('#nlAuthorIndex', '#nlAllAuthorsBtn');
      renderAll();
    });
    $('#nlAllAuthorsBtn').addEventListener('click', function () {
      var idx = $('#nlAuthorIndex');
      var open = idx.hidden;
      idx.hidden = !open;
      this.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $('#nlSort').addEventListener('change', function () { state.sort = this.value; renderAll(); });
    $('#nlFavChip').addEventListener('click', function () { state.favOnly = !state.favOnly; renderAll(); });
    $('#nlLoadMore').addEventListener('click', function () { state.visible += PAGE; renderGrid(); });
    $('#nlEmptyClear').addEventListener('click', function () { clearFilter('all'); });
    $('#nlActive').addEventListener('click', function (e) {
      var b = e.target.closest('[data-clear]'); if (!b) return;
      clearFilter(b.getAttribute('data-clear'));
    });
    $('#nlRandomBtn').addEventListener('click', randomPoem);
    $('#nlGrid').addEventListener('click', function (e) {
      var fav = e.target.closest('[data-fav]');
      if (fav) { e.stopPropagation(); toggleFavorite(fav.getAttribute('data-fav')); return; }
      var card = e.target.closest('.nl-card');
      if (card) openDetail(card.getAttribute('data-id'));
    });
    $('#nlGrid').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('.nl-card');
      if (card && !e.target.closest('button')) { e.preventDefault(); openDetail(card.getAttribute('data-id')); }
    });
    $('#nlAnalysis').addEventListener('click', function (e) {
      if (e.target.closest('[data-nl-analysis-close]')) { closeAnalysis(); }
    });
    $('#nlDetail').addEventListener('click', function (e) {
      if (e.target.closest('[data-nl-close]')) { closeDetail(); return; }
      var btn = e.target.closest('[data-nl-act]');
      if (!btn || btn.disabled) return;
      var act = btn.getAttribute('data-nl-act');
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
      var analysisModal = $('#nlAnalysis');
      if (analysisModal && !analysisModal.hidden) {
        if (e.key === 'Escape') closeAnalysis();
        return;
      }
      var modal = $('#nlDetail');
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
    var placeholder = $('#nlSearch');
    if (placeholder) placeholder.placeholder = '按词号 1–' + POEMS.length + '、词牌、词题或词句搜索，如：001、浣溪沙、木兰花、人生若只如初见';
    bindEvents();
    renderAll();
    var hash = location.hash ? location.hash.slice(1) : '';
    if (hash && BY_ID.has(hash)) openDetail(hash);
  }

  init();
})();
