(function () {
  'use strict';

  var SOURCES = [
    { era: '元代', short: '元', data: window.BX_YUANDAI },
    { era: '明代', short: '明', data: window.BX_MINGDAI },
    { era: '清代', short: '清', data: window.BX_QINGDAI }
  ];
  var PAGE = 60;
  var FAV_KEY = 'bx_yuanmingqing_favorites_v1';
  var OLD_QING_FAV_KEY = 'bx_qingdai_favorites_v1';
  var FAV_MIGRATED_KEY = 'bx_yuanmingqing_fav_migrated_v1';
  var GENRES = ['诗', '词'];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  var POEMS = [];
  var ERAS = [];
  var authorSet = new Set();
  var totalShi = 0;
  var totalCi = 0;

  SOURCES.forEach(function (src) {
    var d = src.data || {};
    var authors = (d.authors || []).map(function (a) {
      authorSet.add(a.name);
      return { name: a.name, count: a.count };
    });
    var poems = (d.poems || []).map(function (p) {
      return {
        uid: src.short + '-' + p.id,
        id: p.id,
        era: src.era,
        eraShort: src.short,
        title: p.title,
        author: p.author,
        genre: p.genre,
        style: p.style || '',
        body: p.body || []
      };
    });
    var shi = 0, ci = 0;
    poems.forEach(function (p) { if (p.genre === '词') ci++; else shi++; });
    ERAS.push({
      name: src.era,
      short: src.short,
      count: poems.length,
      authorCount: authors.length,
      authors: authors,
      genreCounts: { '诗': shi, '词': ci }
    });
    totalShi += shi;
    totalCi += ci;
    POEMS = POEMS.concat(poems);
  });

  var TOTAL = POEMS.length;
  var TOTAL_AUTHORS = authorSet.size;
  var byUid = Object.create(null);
  POEMS.forEach(function (p) { byUid[p.uid] = p; });
  var eraByName = Object.create(null);
  var eraByShort = Object.create(null);
  ERAS.forEach(function (e) {
    eraByName[e.name] = e;
    eraByShort[e.short] = e;
  });

  function loadFavArray(key) {
    try {
      var raw = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(raw) ? raw.map(String) : [];
    } catch (e) {
      return [];
    }
  }
  function saveFavoritesSet(set) {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(set))); } catch (e) {}
  }
  function loadFavorites() {
    var set = new Set(loadFavArray(FAV_KEY));
    var migrated = null;
    try { migrated = localStorage.getItem(FAV_MIGRATED_KEY); } catch (e) {}
    if (migrated !== '1') {
      var old = loadFavArray(OLD_QING_FAV_KEY);
      if (old.length) {
        old.forEach(function (id) { set.add('清-' + id); });
        saveFavoritesSet(set);
      }
      try { localStorage.setItem(FAV_MIGRATED_KEY, '1'); } catch (e) {}
    }
    return set;
  }
  function saveFavorites() {
    saveFavoritesSet(state.favorites);
  }

  var state = {
    query: '',
    era: 'all',
    genre: 'all',
    author: 'all',
    favOnly: false,
    visible: PAGE,
    list: [],
    favorites: loadFavorites(),
    detailUid: null,
    detailNav: []
  };

  function formatGenre(p) {
    return p.genre + (p.style && p.style !== p.genre ? ' · ' + p.style : '');
  }
  function eraAuthorCount(eraName, authorName) {
    var era = eraByName[eraName];
    if (!era) return 0;
    for (var i = 0; i < (era.authors || []).length; i++) {
      if (era.authors[i].name === authorName) return era.authors[i].count;
    }
    return 0;
  }
  function pairedBodyText(p) {
    var lines = p.body || [];
    var rows = [];
    for (var i = 0; i < lines.length; i += 2) {
      rows.push(lines[i] + (i + 1 < lines.length ? lines[i + 1] : ''));
    }
    return rows.join('\n');
  }
  function pairedBodyHtml(p) {
    var lines = p.body || [];
    var rows = [];
    for (var i = 0; i < lines.length; i += 2) {
      rows.push(lines[i] + (i + 1 < lines.length ? lines[i + 1] : ''));
    }
    return rows.map(function (row) { return '<p>' + esc(row) + '</p>'; }).join('');
  }

  function renderStats() {
    var el = $('#ymqStats');
    if (!el) return;
    el.innerHTML =
      '<span class="ymq-stat"><b>' + esc(TOTAL) + '</b> 首</span>' +
      '<span class="ymq-stat"><b>' + esc(ERAS.length) + '</b> 个朝代</span>' +
      '<span class="ymq-stat"><b>' + esc(TOTAL_AUTHORS) + '</b> 位作者</span>' +
      '<span class="ymq-stat"><b>' + esc(totalShi) + '</b> 诗</span>' +
      '<span class="ymq-stat"><b>' + esc(totalCi) + '</b> 词</span>';
  }

  function renderGenreChips() {
    var box = $('#ymqGenreChips');
    if (!box) return;
    var html = '<button type="button" class="ymq-chip" data-ymq-genre="all">全部 <small>' + esc(TOTAL) + '</small></button>';
    GENRES.forEach(function (g) {
      html += '<button type="button" class="ymq-chip" data-ymq-genre="' + esc(g) + '">' + esc(g) + ' <small>' + esc(g === '诗' ? totalShi : totalCi) + '</small></button>';
    });
    box.innerHTML = html;
  }

  function renderEraDirectory() {
    var grid = $('#ymqEraGrid');
    if (!grid) return;
    var html = '<button type="button" class="ymq-era-card ymq-era-all" data-ymq-era="all">' +
      '<span class="ymq-era-name">全部朝代</span>' +
      '<span class="ymq-era-meta">' + esc(TOTAL) + ' 首 · ' + ERAS.length + ' 个朝代</span>' +
      '</button>';
    html += ERAS.map(function (e) {
      return '<button type="button" class="ymq-era-card" data-ymq-era="' + esc(e.name) + '">' +
        '<span class="ymq-era-name">' + esc(e.name) + '</span>' +
        '<span class="ymq-era-meta">' + esc(e.count) + ' 首 · ' + esc(e.authorCount) + ' 位作者</span>' +
        '</button>';
    }).join('');
    grid.innerHTML = html;
  }

  function renderAuthorPanel() {
    var panel = $('#ymqAuthorPanel');
    var head = $('#ymqAuthorHead');
    var grid = $('#ymqAuthorGrid');
    if (!panel || !head || !grid) return;
    if (state.era === 'all' || !eraByName[state.era]) {
      panel.hidden = true;
      head.innerHTML = '';
      grid.innerHTML = '';
      return;
    }
    var era = eraByName[state.era];
    panel.hidden = false;
    head.innerHTML = '<strong>' + esc(era.name) + '</strong><span>' + esc(era.count) + ' 首 · ' + esc(era.authorCount) + ' 位作者</span>';
    var html = '<button type="button" class="ymq-author-item" data-ymq-author="all"><span>全部作者</span><small>' + esc(era.count) + '</small></button>';
    html += (era.authors || []).map(function (a) {
      return '<button type="button" class="ymq-author-item" data-ymq-author="' + esc(a.name) + '"><span>' + esc(a.name) + '</span><small>' + esc(a.count) + '</small></button>';
    }).join('');
    grid.innerHTML = html;
  }

  function applyFilters() {
    var q = state.query.trim().toLowerCase();
    var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    // 纯数字（可带朝代词）按原书序号精确匹配，避免 001 搜出一串 1001/2001。
    var idMatch = q.match(/^(?:(元代|明代|清代|元|明|清)\s*)?(\d{1,5})$/);
    var exactEra = null;
    var exactId = null;
    if (idMatch) {
      exactId = idMatch[2].length < 3 ? ('000' + idMatch[2]).slice(-3) : idMatch[2];
      if (idMatch[1]) exactEra = (eraByName[idMatch[1]] || eraByShort[idMatch[1]] || {}).name || null;
    }
    state.list = POEMS.filter(function (p) {
      if (state.favOnly && !state.favorites.has(p.uid)) return false;
      if (state.era !== 'all' && p.era !== state.era) return false;
      if (state.era !== 'all' && state.author !== 'all' && p.author !== state.author) return false;
      if (state.genre !== 'all' && p.genre !== state.genre) return false;
      if (exactId) {
        return p.id === exactId && (!exactEra || p.era === exactEra);
      }
      if (tokens.length) {
        var hay = (p.era + ' ' + p.eraShort + ' ' + p.id + ' ' + p.eraShort + '-' + p.id + ' ' + p.title + ' ' + p.author + ' ' + p.genre + ' ' + (p.style || '') + ' ' + (p.body || []).join(' ')).toLowerCase();
        for (var i = 0; i < tokens.length; i++) {
          if (hay.indexOf(tokens[i]) === -1) return false;
        }
      }
      return true;
    });
  }

  function syncUI() {
    var found = $('#ymqFound');
    if (found) found.innerHTML = '找到 <b>' + state.list.length + '</b> 首';
    var count = $('#ymqFavCount');
    if (count) count.textContent = state.favorites.size;
    var favChip = $('#ymqFavChip');
    if (favChip) {
      favChip.classList.toggle('is-active', state.favOnly);
      favChip.setAttribute('aria-pressed', state.favOnly ? 'true' : 'false');
    }
    $$('[data-ymq-genre]').forEach(function (btn) {
      var active = btn.getAttribute('data-ymq-genre') === state.genre;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $$('[data-ymq-era]').forEach(function (btn) {
      var active = btn.getAttribute('data-ymq-era') === state.era;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $$('[data-ymq-author]').forEach(function (btn) {
      var active = state.era !== 'all' && btn.getAttribute('data-ymq-author') === state.author;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    renderActive();
  }

  function renderActive() {
    var box = $('#ymqActive');
    if (!box) return;
    var parts = [];
    if (state.query.trim()) {
      parts.push('<span class="ymq-pill">搜索：' + esc(state.query.trim()) + '<button type="button" data-ymq-clear="query" aria-label="清除搜索">×</button></span>');
    }
    if (state.era !== 'all') {
      parts.push('<span class="ymq-pill">朝代：' + esc(state.era) + '<button type="button" data-ymq-clear="era" aria-label="清除朝代">×</button></span>');
    }
    if (state.genre !== 'all') {
      parts.push('<span class="ymq-pill">体裁：' + esc(state.genre) + '<button type="button" data-ymq-clear="genre" aria-label="清除体裁">×</button></span>');
    }
    if (state.era !== 'all' && state.author !== 'all') {
      parts.push('<span class="ymq-pill">作者：' + esc(state.author) + '（' + eraAuthorCount(state.era, state.author) + ' 首）<button type="button" data-ymq-clear="author" aria-label="清除作者">×</button></span>');
    }
    if (state.favOnly) {
      parts.push('<span class="ymq-pill">我的收藏<button type="button" data-ymq-clear="fav" aria-label="清除收藏筛选">×</button></span>');
    }
    if (parts.length) {
      box.innerHTML = parts.join('') + '<button type="button" class="ymq-clear-link" data-ymq-clear="all">清除筛选</button>';
      box.hidden = false;
    } else {
      box.innerHTML = '';
      box.hidden = true;
    }
  }

  function renderList() {
    var grid = $('#ymqList');
    if (!grid) return;
    var items = state.list.slice(0, state.visible);
    var emptyEl = $('#ymqEmpty');
    if (!items.length) {
      grid.innerHTML = '';
      if (emptyEl) emptyEl.hidden = false;
    } else {
      if (emptyEl) emptyEl.hidden = true;
      grid.innerHTML = items.map(function (p) {
        var fav = state.favorites.has(p.uid);
        var excerpt = (p.body || []).slice(0, 2).join('　');
        return '<article class="ymq-item" data-uid="' + esc(p.uid) + '" data-era="' + esc(p.era) + '" data-genre="' + esc(p.genre) + '">' +
          '<button type="button" class="ymq-item-main" data-ymq-open="' + esc(p.uid) + '">' +
            '<span class="ymq-no">' + esc(p.id) + '</span>' +
            '<span class="ymq-item-body">' +
              '<span class="ymq-item-title">' + esc(p.title) + '</span>' +
              '<span class="ymq-item-meta"><span class="ymq-item-author">' + esc(p.author) + '</span><span class="ymq-item-era">' + esc(p.era) + '</span><span class="ymq-tag">' + esc(formatGenre(p)) + '</span></span>' +
              '<span class="ymq-item-excerpt">' + esc(excerpt) + '</span>' +
            '</span>' +
          '</button>' +
          '<button type="button" class="ymq-fav' + (fav ? ' is-on' : '') + '" data-ymq-fav="' + esc(p.uid) + '" aria-pressed="' + (fav ? 'true' : 'false') + '" aria-label="收藏">' + (fav ? '♥' : '♡') + '</button>' +
        '</article>';
      }).join('');
    }
    var more = $('#ymqLoadMore');
    if (more) {
      var left = state.list.length - state.visible;
      more.hidden = left <= 0;
      more.textContent = '再看 60 首' + (left > 0 ? '（还剩 ' + left + ' 首）' : '');
    }
  }

  function refresh(resetVisible) {
    if (resetVisible !== false) state.visible = PAGE;
    applyFilters();
    syncUI();
    renderList();
  }

  function toggleFavorite(uid) {
    if (!byUid[uid]) return;
    if (state.favorites.has(uid)) state.favorites.delete(uid);
    else state.favorites.add(uid);
    saveFavorites();
    refresh(true);
    if (state.detailUid === uid) renderDetail(uid);
    toast(state.favorites.has(uid) ? '已收藏' : '已取消收藏');
  }

  function detailNavFor(uid) {
    var inList = state.list.some(function (p) { return p.uid === uid; });
    if (inList) return state.list.map(function (p) { return p.uid; });
    return POEMS.map(function (p) { return p.uid; });
  }

  function renderDetail(uid) {
    var p = byUid[uid];
    if (!p) return;
    var body = $('#ymqDetailBody');
    if (!body) return;
    var nav = state.detailNav;
    var idx = nav.indexOf(uid);
    var prevId = idx > 0 ? nav[idx - 1] : null;
    var nextId = idx >= 0 && idx < nav.length - 1 ? nav[idx + 1] : null;
    var fav = state.favorites.has(uid);
    var same = POEMS.filter(function (x) { return x.uid !== uid && x.author === p.author && x.era === p.era; });
    var sameShown = same.slice(0, 8);
    var sameHtml = '';
    if (same.length) {
      sameHtml = '<section class="ymq-same">' +
        '<h3>同时代同作者其他作品 <small>共 ' + same.length + ' 首</small></h3>' +
        '<div class="ymq-same-list">' + sameShown.map(function (x) {
          return '<button type="button" class="ymq-same-item" data-ymq-open="' + esc(x.uid) + '"><span>' + esc(x.id) + '</span>' + esc(x.title) + '</button>';
        }).join('') + '</div>' +
        (same.length > sameShown.length ? '<button type="button" class="ymq-more-works" data-ymq-action="author">查看 ' + esc(p.author) + ' 在' + esc(p.era) + '的全部作品（' + (same.length + 1) + ' 首）</button>' : '') +
      '</section>';
    }
    body.innerHTML =
      '<div class="ymq-detail-meta"><span>第 ' + esc(p.id) + ' 首</span><span class="ymq-tag" data-era="' + esc(p.era) + '">' + esc(p.era) + '</span><span class="ymq-tag" data-genre="' + esc(p.genre) + '">' + esc(formatGenre(p)) + '</span></div>' +
      '<h2 class="ymq-detail-title" id="ymqDetailTitle">' + esc(p.title) + '</h2>' +
      '<div class="ymq-detail-author">作者：<b>' + esc(p.author) + '</b></div>' +
      '<div class="ymq-detail-body">' + pairedBodyHtml(p) + '</div>' +
      '<div class="ymq-detail-actions">' +
        '<button type="button" class="ymq-act ymq-act-copy" data-ymq-action="copy">复制全文</button>' +
        '<button type="button" class="ymq-act ymq-act-fav' + (fav ? ' is-on' : '') + '" data-ymq-action="fav">' + (fav ? '♥ 已收藏' : '♡ 收藏') + '</button>' +
      '</div>' +
      sameHtml +
      '<div class="ymq-detail-nav">' +
        '<button type="button" class="ymq-nav-btn" data-ymq-nav="prev"' + (prevId ? ' data-ymq-target="' + esc(prevId) + '"' : ' disabled') + '>← 上一首</button>' +
        '<span class="ymq-page-info">' + (idx >= 0 ? (idx + 1) : '?') + ' / ' + nav.length + '</span>' +
        '<button type="button" class="ymq-nav-btn" data-ymq-nav="next"' + (nextId ? ' data-ymq-target="' + esc(nextId) + '"' : ' disabled') + '>下一首 →</button>' +
      '</div>';
    var scroll = $('.ymq-modal-scroll', $('#ymqDetail'));
    if (scroll) scroll.scrollTop = 0;
  }

  function openDetail(uid) {
    if (!byUid[uid]) return;
    state.detailUid = uid;
    state.detailNav = detailNavFor(uid);
    renderDetail(uid);
    var modal = $('#ymqDetail');
    if (modal) modal.hidden = false;
    document.body.classList.add('ymq-modal-open');
  }

  function closeDetail() {
    var modal = $('#ymqDetail');
    if (modal) modal.hidden = true;
    document.body.classList.remove('ymq-modal-open');
    state.detailUid = null;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function copyPoem(p) {
    var text = p.title + '\n' + p.author + '\n\n' + pairedBodyText(p);
    copyText(text).then(function (ok) { toast(ok === false ? '复制失败，请手动选择文字复制' : '已复制全文'); });
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#ymqToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 1800);
  }

  function clearAll() {
    state.query = '';
    state.era = 'all';
    state.genre = 'all';
    state.author = 'all';
    state.favOnly = false;
    var search = $('#ymqSearch');
    if (search) search.value = '';
    renderAuthorPanel();
    refresh(true);
  }

  function readEraParam() {
    try {
      var raw = new URLSearchParams(location.search).get('era');
      if (raw) {
        raw = raw.trim();
        if (eraByName[raw]) return raw;
        if (eraByShort[raw]) return eraByShort[raw].name;
      }
    } catch (e) {}
    return 'all';
  }

  function readHashUid() {
    var raw = location.hash || '';
    try { raw = decodeURIComponent(raw); } catch (e) {}
    var m = raw.match(/^#(元|明|清)-(\d{1,5})$/);
    if (!m) return null;
    var id = m[2].length < 3 ? ('000' + m[2]).slice(-3) : m[2];
    var uid = m[1] + '-' + id;
    return byUid[uid] ? uid : null;
  }

  function bindEvents() {
    var search = $('#ymqSearch');
    var timer = null;
    if (search) {
      search.addEventListener('input', function () {
        var value = search.value;
        clearTimeout(timer);
        timer = setTimeout(function () { state.query = value.trim(); refresh(true); }, 120);
      });
    }

    var favChip = $('#ymqFavChip');
    if (favChip) {
      favChip.addEventListener('click', function () {
        state.favOnly = !state.favOnly;
        refresh(true);
      });
    }

    var more = $('#ymqLoadMore');
    if (more) {
      more.addEventListener('click', function () {
        state.visible += PAGE;
        renderList();
      });
    }

    var emptyClear = $('#ymqEmptyClear');
    if (emptyClear) emptyClear.addEventListener('click', clearAll);

    var active = $('#ymqActive');
    if (active) {
      active.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest('[data-ymq-clear]');
        if (!btn) return;
        var what = btn.getAttribute('data-ymq-clear');
        if (what === 'all') { clearAll(); return; }
        if (what === 'query') { state.query = ''; if (search) search.value = ''; }
        if (what === 'era') { state.era = 'all'; state.author = 'all'; renderAuthorPanel(); }
        if (what === 'genre') state.genre = 'all';
        if (what === 'author') state.author = 'all';
        if (what === 'fav') state.favOnly = false;
        refresh(true);
      });
    }

    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || !target.closest) return;

      if (target.closest('[data-ymq-close]')) { closeDetail(); return; }

      var openBtn = target.closest('[data-ymq-open]');
      if (openBtn) { openDetail(openBtn.getAttribute('data-ymq-open')); return; }

      var favBtn = target.closest('[data-ymq-fav]');
      if (favBtn) { toggleFavorite(favBtn.getAttribute('data-ymq-fav')); return; }

      var eraBtn = target.closest('[data-ymq-era]');
      if (eraBtn) {
        state.era = eraBtn.getAttribute('data-ymq-era');
        state.author = 'all';
        renderAuthorPanel();
        refresh(true);
        return;
      }

      var authorBtn = target.closest('[data-ymq-author]');
      if (authorBtn) {
        state.author = authorBtn.getAttribute('data-ymq-author');
        refresh(true);
        return;
      }

      var genreBtn = target.closest('[data-ymq-genre]');
      if (genreBtn) {
        state.genre = genreBtn.getAttribute('data-ymq-genre');
        refresh(true);
        return;
      }

      var act = target.closest('[data-ymq-action]');
      if (act && state.detailUid) {
        var p = byUid[state.detailUid];
        var action = act.getAttribute('data-ymq-action');
        if (action === 'copy' && p) copyPoem(p);
        else if (action === 'fav' && p) toggleFavorite(p.uid);
        else if (action === 'author' && p) {
          closeDetail();
          state.era = p.era;
          state.author = p.author;
          state.genre = 'all';
          state.favOnly = false;
          state.query = '';
          if (search) search.value = '';
          renderAuthorPanel();
          refresh(true);
          var list = $('#ymqList');
          if (list) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }

      var navBtn = target.closest('[data-ymq-nav]');
      if (navBtn) {
        var next = navBtn.getAttribute('data-ymq-target');
        if (next) openDetail(next);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.detailUid) closeDetail();
    });
  }

  function init() {
    renderStats();
    renderGenreChips();
    renderEraDirectory();
    state.era = readEraParam();
    renderAuthorPanel();
    bindEvents();
    refresh(true);
    var uid = readHashUid();
    if (uid) openDetail(uid);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
