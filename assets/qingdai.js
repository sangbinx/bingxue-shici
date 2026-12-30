(function () {
  'use strict';
  var DATA = window.BX_QINGDAI || { poems: [], authors: [], genreCounts: {}, entryCount: 0 };
  var POEMS = DATA.poems || [];
  var PAGE = 60;
  var FAV_KEY = 'bx_qingdai_favorites_v1';
  var GENRES = ['诗', '词'];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  var byId = Object.create(null);
  POEMS.forEach(function (p) { byId[p.id] = p; });

  var state = {
    query: '',
    genre: 'all',
    author: 'all',
    favOnly: false,
    visible: PAGE,
    list: [],
    favorites: loadFavorites(),
    detailId: null,
    detailNav: []
  };

  function loadFavorites() {
    try {
      var raw = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      return new Set(Array.isArray(raw) ? raw.map(String) : []);
    } catch (e) {
      return new Set();
    }
  }
  function saveFavorites() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(state.favorites))); } catch (e) {}
  }
  function formatGenre(p) {
    return p.genre + (p.style && p.style !== p.genre ? ' · ' + p.style : '');
  }
  function authorCount(name) {
    for (var i = 0; i < (DATA.authors || []).length; i++) {
      if (DATA.authors[i].name === name) return DATA.authors[i].count;
    }
    return 0;
  }

  function renderStats() {
    var el = $('#qdStats');
    if (!el) return;
    el.innerHTML =
      '<span class="qd-stat"><b>' + esc(DATA.entryCount || POEMS.length) + '</b> 首</span>' +
      '<span class="qd-stat"><b>' + esc(DATA.authorCount || (DATA.authors || []).length) + '</b> 位作者</span>' +
      '<span class="qd-stat"><b>' + esc((DATA.genreCounts || {}).诗 || 0) + '</b> 诗</span>' +
      '<span class="qd-stat"><b>' + esc((DATA.genreCounts || {}).词 || 0) + '</b> 词</span>';
  }

  function renderDirectory() {
    var genreBox = $('#qdGenreChips');
    if (genreBox) {
      var genreHtml = '<button type="button" class="qd-chip" data-qd-genre="all">全部 <small>' + esc(DATA.entryCount || POEMS.length) + '</small></button>';
      GENRES.forEach(function (g) {
        genreHtml += '<button type="button" class="qd-chip" data-qd-genre="' + esc(g) + '">' + esc(g) + ' <small>' + esc((DATA.genreCounts || {})[g] || 0) + '</small></button>';
      });
      genreBox.innerHTML = genreHtml;
    }

    var authors = DATA.authors || [];
    var chips = $('#qdAuthorChips');
    if (chips) {
      var html = '<button type="button" class="qd-chip" data-qd-author="all">全部 <small>' + esc(DATA.entryCount || POEMS.length) + '</small></button>';
      authors.slice(0, 12).forEach(function (a) {
        html += '<button type="button" class="qd-chip" data-qd-author="' + esc(a.name) + '">' + esc(a.name) + ' <small>' + esc(a.count) + '</small></button>';
      });
      chips.innerHTML = html;
    }

    var index = $('#qdAuthorIndex');
    if (index) {
      index.innerHTML = authors.map(function (a) {
        return '<button type="button" class="qd-author-item" data-qd-author="' + esc(a.name) + '"><span>' + esc(a.name) + '</span><small>' + esc(a.count) + '</small></button>';
      }).join('');
    }
    var moreBtn = $('#qdAllAuthorsBtn');
    if (moreBtn) moreBtn.textContent = '全部作者（' + authors.length + '）';
  }

  function applyFilters() {
    var q = state.query.trim().toLowerCase();
    var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    state.list = POEMS.filter(function (p) {
      if (state.favOnly && !state.favorites.has(p.id)) return false;
      if (state.genre !== 'all' && p.genre !== state.genre) return false;
      if (state.author !== 'all' && p.author !== state.author) return false;
      if (tokens.length) {
        var hay = (p.id + ' ' + p.title + ' ' + p.author + ' ' + p.genre + ' ' + (p.style || '') + ' ' + (p.body || []).join(' ')).toLowerCase();
        for (var i = 0; i < tokens.length; i++) {
          if (hay.indexOf(tokens[i]) === -1) return false;
        }
      }
      return true;
    });
  }

  function syncUI() {
    var found = $('#qdFound');
    if (found) found.innerHTML = '找到 <b>' + state.list.length + '</b> 首';
    var count = $('#qdFavCount');
    if (count) count.textContent = state.favorites.size;
    var favChip = $('#qdFavChip');
    if (favChip) {
      favChip.classList.toggle('is-active', state.favOnly);
      favChip.setAttribute('aria-pressed', state.favOnly ? 'true' : 'false');
    }
    $$('[data-qd-genre]').forEach(function (btn) {
      var active = btn.getAttribute('data-qd-genre') === state.genre;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $$('[data-qd-author]').forEach(function (btn) {
      var active = btn.getAttribute('data-qd-author') === state.author;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    renderActive();
  }

  function renderActive() {
    var box = $('#qdActive');
    if (!box) return;
    var parts = [];
    if (state.query.trim()) {
      parts.push('<span class="qd-pill">搜索：' + esc(state.query.trim()) + '<button type="button" data-qd-clear="query" aria-label="清除搜索">×</button></span>');
    }
    if (state.genre !== 'all') {
      parts.push('<span class="qd-pill">体裁：' + esc(state.genre) + '<button type="button" data-qd-clear="genre" aria-label="清除体裁">×</button></span>');
    }
    if (state.author !== 'all') {
      parts.push('<span class="qd-pill">作者：' + esc(state.author) + '（' + authorCount(state.author) + ' 首）<button type="button" data-qd-clear="author" aria-label="清除作者">×</button></span>');
    }
    if (state.favOnly) {
      parts.push('<span class="qd-pill">我的收藏' + '<button type="button" data-qd-clear="fav" aria-label="清除收藏筛选">×</button></span>');
    }
    if (parts.length) {
      box.innerHTML = parts.join('') + '<button type="button" class="qd-clear-link" data-qd-clear="all">清除筛选</button>';
      box.hidden = false;
    } else {
      box.innerHTML = '';
      box.hidden = true;
    }
  }

  function renderList() {
    var grid = $('#qdList');
    if (!grid) return;
    var items = state.list.slice(0, state.visible);
    if (!items.length) {
      grid.innerHTML = '';
      var empty = $('#qdEmpty');
      if (empty) empty.hidden = false;
    } else {
      var emptyEl = $('#qdEmpty');
      if (emptyEl) emptyEl.hidden = true;
      grid.innerHTML = items.map(function (p) {
        var fav = state.favorites.has(p.id);
        var excerpt = (p.body || []).slice(0, 2).join('　');
        return '<article class="qd-item" data-id="' + esc(p.id) + '" data-genre="' + esc(p.genre) + '">' +
          '<button type="button" class="qd-item-main" data-qd-open="' + esc(p.id) + '">' +
            '<span class="qd-no">' + esc(p.id) + '</span>' +
            '<span class="qd-item-body">' +
              '<span class="qd-item-title">' + esc(p.title) + '</span>' +
              '<span class="qd-item-meta"><span class="qd-item-author">' + esc(p.author) + '</span><span class="qd-tag">' + esc(formatGenre(p)) + '</span></span>' +
              '<span class="qd-item-excerpt">' + esc(excerpt) + '</span>' +
            '</span>' +
          '</button>' +
          '<button type="button" class="qd-fav' + (fav ? ' is-on' : '') + '" data-qd-fav="' + esc(p.id) + '" aria-pressed="' + (fav ? 'true' : 'false') + '" aria-label="收藏">' + (fav ? '♥' : '♡') + '</button>' +
        '</article>';
      }).join('');
    }
    var more = $('#qdLoadMore');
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

  function toggleFavorite(id) {
    if (!byId[id]) return;
    if (state.favorites.has(id)) state.favorites.delete(id);
    else state.favorites.add(id);
    saveFavorites();
    refresh(true);
    if (state.detailId === id) renderDetail(id);
    toast(state.favorites.has(id) ? '已收藏' : '已取消收藏');
  }

  function detailNavFor(id) {
    var inList = state.list.some(function (p) { return p.id === id; });
    if (inList) return state.list.map(function (p) { return p.id; });
    return POEMS.map(function (p) { return p.id; });
  }

  function renderDetail(id) {
    var p = byId[id];
    if (!p) return;
    var body = $('#qdDetailBody');
    if (!body) return;
    var nav = state.detailNav;
    var idx = nav.indexOf(id);
    var prevId = idx > 0 ? nav[idx - 1] : null;
    var nextId = idx >= 0 && idx < nav.length - 1 ? nav[idx + 1] : null;
    var fav = state.favorites.has(id);
    var same = POEMS.filter(function (x) { return x.id !== id && x.author === p.author; });
    var sameShown = same.slice(0, 8);
    var sameHtml = '';
    if (same.length) {
      sameHtml = '<section class="qd-same">' +
        '<h3>同作者其他作品 <small>共 ' + same.length + ' 首</small></h3>' +
        '<div class="qd-same-list">' + sameShown.map(function (x) {
          return '<button type="button" class="qd-same-item" data-qd-open="' + esc(x.id) + '"><span>' + esc(x.id) + '</span>' + esc(x.title) + '</button>';
        }).join('') + '</div>' +
        (same.length > sameShown.length ? '<button type="button" class="qd-more-works" data-qd-action="author">查看 ' + esc(p.author) + ' 全部作品（' + authorCount(p.author) + ' 首）</button>' : '') +
      '</section>';
    }
    body.innerHTML =
      '<div class="qd-detail-meta"><span>第 ' + esc(p.id) + ' 首</span><span class="qd-tag">' + esc(formatGenre(p)) + '</span></div>' +
      '<h2 class="qd-detail-title" id="qdDetailTitle">' + esc(p.title) + '</h2>' +
      '<div class="qd-detail-author">作者：<b>' + esc(p.author) + '</b></div>' +
      '<div class="qd-detail-body">' + (p.body || []).map(function (line) { return '<p>' + esc(line) + '</p>'; }).join('') + '</div>' +
      '<div class="qd-detail-actions">' +
        '<button type="button" class="qd-act qd-act-copy" data-qd-action="copy">复制全文</button>' +
        '<button type="button" class="qd-act qd-act-fav' + (fav ? ' is-on' : '') + '" data-qd-action="fav">' + (fav ? '♥ 已收藏' : '♡ 收藏') + '</button>' +
      '</div>' +
      sameHtml +
      '<div class="qd-detail-nav">' +
        '<button type="button" class="qd-nav-btn" data-qd-nav="prev"' + (prevId ? ' data-qd-target="' + esc(prevId) + '"' : ' disabled') + '>← 上一篇</button>' +
        '<span class="qd-page-info">' + (idx >= 0 ? (idx + 1) : '?') + ' / ' + nav.length + '</span>' +
        '<button type="button" class="qd-nav-btn" data-qd-nav="next"' + (nextId ? ' data-qd-target="' + esc(nextId) + '"' : ' disabled') + '>下一篇 →</button>' +
      '</div>';
    var scroll = $('.qd-modal-scroll', $('#qdDetail'));
    if (scroll) scroll.scrollTop = 0;
  }

  function openDetail(id) {
    if (!byId[id]) return;
    state.detailId = id;
    state.detailNav = detailNavFor(id);
    renderDetail(id);
    var modal = $('#qdDetail');
    if (modal) modal.hidden = false;
    document.body.classList.add('qd-modal-open');
  }

  function closeDetail() {
    var modal = $('#qdDetail');
    if (modal) modal.hidden = true;
    document.body.classList.remove('qd-modal-open');
    state.detailId = null;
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
    var text = p.title + '\n' + p.author + '\n\n' + (p.body || []).join('\n');
    copyText(text).then(function (ok) { toast(ok === false ? '复制失败，请手动选择文字复制' : '已复制全文'); });
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#qdToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 1800);
  }

  function clearAll() {
    state.query = '';
    state.genre = 'all';
    state.author = 'all';
    state.favOnly = false;
    var search = $('#qdSearch');
    if (search) search.value = '';
    refresh(true);
  }

  function bindEvents() {
    var search = $('#qdSearch');
    var timer = null;
    if (search) {
      search.addEventListener('input', function () {
        var value = search.value;
        clearTimeout(timer);
        timer = setTimeout(function () { state.query = value.trim(); refresh(true); }, 120);
      });
    }

    var allBtn = $('#qdAllAuthorsBtn');
    if (allBtn) {
      allBtn.addEventListener('click', function () {
        var index = $('#qdAuthorIndex');
        if (!index) return;
        var open = index.hidden;
        index.hidden = !open;
        allBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    var favChip = $('#qdFavChip');
    if (favChip) {
      favChip.addEventListener('click', function () {
        state.favOnly = !state.favOnly;
        refresh(true);
      });
    }

    var more = $('#qdLoadMore');
    if (more) {
      more.addEventListener('click', function () {
        state.visible += PAGE;
        renderList();
      });
    }

    var emptyClear = $('#qdEmptyClear');
    if (emptyClear) emptyClear.addEventListener('click', clearAll);

    var active = $('#qdActive');
    if (active) {
      active.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest('[data-qd-clear]');
        if (!btn) return;
        var what = btn.getAttribute('data-qd-clear');
        if (what === 'all') { clearAll(); return; }
        if (what === 'query') { state.query = ''; if (search) search.value = ''; }
        if (what === 'genre') state.genre = 'all';
        if (what === 'author') state.author = 'all';
        if (what === 'fav') state.favOnly = false;
        refresh(true);
      });
    }

    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || !target.closest) return;

      if (target.closest('[data-qd-close]')) { closeDetail(); return; }

      var openBtn = target.closest('[data-qd-open]');
      if (openBtn) { openDetail(openBtn.getAttribute('data-qd-open')); return; }

      var favBtn = target.closest('[data-qd-fav]');
      if (favBtn) { toggleFavorite(favBtn.getAttribute('data-qd-fav')); return; }

      var genreBtn = target.closest('[data-qd-genre]');
      if (genreBtn) {
        state.genre = genreBtn.getAttribute('data-qd-genre');
        refresh(true);
        return;
      }

      var authorBtn = target.closest('[data-qd-author]');
      if (authorBtn) {
        state.author = authorBtn.getAttribute('data-qd-author');
        refresh(true);
        return;
      }

      var act = target.closest('[data-qd-action]');
      if (act && state.detailId) {
        var p = byId[state.detailId];
        var action = act.getAttribute('data-qd-action');
        if (action === 'copy' && p) copyPoem(p);
        else if (action === 'fav' && p) toggleFavorite(p.id);
        else if (action === 'author' && p) {
          var chosen = p;
          closeDetail();
          state.author = chosen.author;
          state.genre = 'all';
          state.favOnly = false;
          state.query = '';
          if (search) search.value = '';
          refresh(true);
          var list = $('#qdList');
          if (list) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }

      var navBtn = target.closest('[data-qd-nav]');
      if (navBtn) {
        var next = navBtn.getAttribute('data-qd-target');
        if (next) openDetail(next);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.detailId) closeDetail();
    });
  }

  function init() {
    renderStats();
    renderDirectory();
    bindEvents();
    refresh(true);
    var m = (location.hash || '').match(/^#(\d{1,4})$/);
    if (m) {
      var id = m[1].length < 3 ? ('000' + m[1]).slice(-3) : m[1];
      if (byId[id]) openDetail(id);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
