(function () {
  'use strict';
  var DATA = window.BX_TANGQIAN || { poems: [], eras: [], entryCount: 0 };
  var POEMS = DATA.poems || [];
  var ERAS = DATA.eras || [];
  var PAGE = 60;
  var FAV_KEY = 'bx_tangqian_favorites_v1';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  var byId = Object.create(null);
  POEMS.forEach(function (p) { byId[p.id] = p; });
  var eraByName = Object.create(null);
  ERAS.forEach(function (e) { eraByName[e.name] = e; });

  var state = {
    query: '',
    era: 'all',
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
    var el = $('#tqStats');
    if (!el) return;
    el.innerHTML =
      '<span class="tq-stat"><b>' + esc(DATA.entryCount || POEMS.length) + '</b> 首</span>' +
      '<span class="tq-stat"><b>' + esc(DATA.eraCount || ERAS.length) + '</b> 个时代</span>' +
      '<span class="tq-stat"><b>' + esc(DATA.authorCount || 0) + '</b> 位署名</span>';
  }

  function renderEraDirectory() {
    var grid = $('#tqEraGrid');
    if (!grid) return;
    var allCount = DATA.entryCount || POEMS.length;
    var html = '<button type="button" class="tq-era-card tq-era-all" data-tq-era="all">' +
      '<span class="tq-era-name">全部时代</span>' +
      '<span class="tq-era-meta">' + esc(allCount) + ' 首 · ' + ERAS.length + ' 个时代</span>' +
      '</button>';
    html += ERAS.map(function (e) {
      return '<button type="button" class="tq-era-card" data-tq-era="' + esc(e.name) + '">' +
        '<span class="tq-era-name">' + esc(e.name) + '</span>' +
        '<span class="tq-era-meta">' + esc(e.count) + ' 首 · ' + esc(e.authorCount) + ' 位作者</span>' +
        '</button>';
    }).join('');
    grid.innerHTML = html;
  }

  function renderAuthorPanel() {
    var panel = $('#tqAuthorPanel');
    var head = $('#tqAuthorHead');
    var grid = $('#tqAuthorGrid');
    if (!panel || !head || !grid) return;
    if (state.era === 'all') {
      panel.hidden = true;
      head.innerHTML = '';
      grid.innerHTML = '';
      return;
    }
    var era = eraByName[state.era];
    if (!era) {
      panel.hidden = true;
      return;
    }
    panel.hidden = false;
    head.innerHTML = '<strong>' + esc(era.name) + '</strong><span>' + esc(era.count) + ' 首 · ' + esc(era.authorCount) + ' 位作者</span>';
    var html = '<button type="button" class="tq-author-item" data-tq-author="all"><span>全部作者</span><small>' + esc(era.count) + '</small></button>';
    html += (era.authors || []).map(function (a) {
      return '<button type="button" class="tq-author-item" data-tq-author="' + esc(a.name) + '"><span>' + esc(a.name) + '</span><small>' + esc(a.count) + '</small></button>';
    }).join('');
    grid.innerHTML = html;
  }

  function applyFilters() {
    var q = state.query.trim().toLowerCase();
    var tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    state.list = POEMS.filter(function (p) {
      if (state.favOnly && !state.favorites.has(p.id)) return false;
      if (state.era !== 'all' && p.era !== state.era) return false;
      if (state.era !== 'all' && state.author !== 'all' && p.author !== state.author) return false;
      if (tokens.length) {
        var hay = (p.id + ' ' + p.title + ' ' + p.author + ' ' + p.era + ' ' + (p.style || '') + ' ' + (p.body || []).join(' ')).toLowerCase();
        for (var i = 0; i < tokens.length; i++) {
          if (hay.indexOf(tokens[i]) === -1) return false;
        }
      }
      return true;
    });
  }

  function syncUI() {
    var found = $('#tqFound');
    if (found) found.innerHTML = '找到 <b>' + state.list.length + '</b> 首';
    var count = $('#tqFavCount');
    if (count) count.textContent = state.favorites.size;
    var favChip = $('#tqFavChip');
    if (favChip) {
      favChip.classList.toggle('is-active', state.favOnly);
      favChip.setAttribute('aria-pressed', state.favOnly ? 'true' : 'false');
    }
    $$('[data-tq-era]').forEach(function (btn) {
      var active = btn.getAttribute('data-tq-era') === state.era;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    $$('[data-tq-author]').forEach(function (btn) {
      var active = state.era !== 'all' && btn.getAttribute('data-tq-author') === state.author;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    renderActive();
  }

  function renderActive() {
    var box = $('#tqActive');
    if (!box) return;
    var parts = [];
    if (state.query.trim()) {
      parts.push('<span class="tq-pill">搜索：' + esc(state.query.trim()) + '<button type="button" data-tq-clear="query" aria-label="清除搜索">×</button></span>');
    }
    if (state.era !== 'all') {
      parts.push('<span class="tq-pill">时代：' + esc(state.era) + '<button type="button" data-tq-clear="era" aria-label="清除时代">×</button></span>');
    }
    if (state.era !== 'all' && state.author !== 'all') {
      parts.push('<span class="tq-pill">作者：' + esc(state.author) + '（' + eraAuthorCount(state.era, state.author) + ' 首）<button type="button" data-tq-clear="author" aria-label="清除作者">×</button></span>');
    }
    if (state.favOnly) {
      parts.push('<span class="tq-pill">我的收藏<button type="button" data-tq-clear="fav" aria-label="清除收藏筛选">×</button></span>');
    }
    if (parts.length) {
      box.innerHTML = parts.join('') + '<button type="button" class="tq-clear-link" data-tq-clear="all">清除筛选</button>';
      box.hidden = false;
    } else {
      box.innerHTML = '';
      box.hidden = true;
    }
  }

  function renderList() {
    var grid = $('#tqList');
    if (!grid) return;
    var items = state.list.slice(0, state.visible);
    var emptyEl = $('#tqEmpty');
    if (!items.length) {
      grid.innerHTML = '';
      if (emptyEl) emptyEl.hidden = false;
    } else {
      if (emptyEl) emptyEl.hidden = true;
      grid.innerHTML = items.map(function (p) {
        var fav = state.favorites.has(p.id);
        var excerpt = (p.body || []).slice(0, 2).join('　');
        return '<article class="tq-item" data-id="' + esc(p.id) + '" data-era="' + esc(p.era) + '">' +
          '<button type="button" class="tq-item-main" data-tq-open="' + esc(p.id) + '">' +
            '<span class="tq-no">' + esc(p.id) + '</span>' +
            '<span class="tq-item-body">' +
              '<span class="tq-item-title">' + esc(p.title) + '</span>' +
              '<span class="tq-item-meta"><span class="tq-item-author">' + esc(p.author) + '</span><span class="tq-item-era">' + esc(p.era) + '</span><span class="tq-tag">' + esc(p.style || p.genre || '') + '</span></span>' +
              '<span class="tq-item-excerpt">' + esc(excerpt) + '</span>' +
            '</span>' +
          '</button>' +
          '<button type="button" class="tq-fav' + (fav ? ' is-on' : '') + '" data-tq-fav="' + esc(p.id) + '" aria-pressed="' + (fav ? 'true' : 'false') + '" aria-label="收藏">' + (fav ? '♥' : '♡') + '</button>' +
        '</article>';
      }).join('');
    }
    var more = $('#tqLoadMore');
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
    var body = $('#tqDetailBody');
    if (!body) return;
    var nav = state.detailNav;
    var idx = nav.indexOf(id);
    var prevId = idx > 0 ? nav[idx - 1] : null;
    var nextId = idx >= 0 && idx < nav.length - 1 ? nav[idx + 1] : null;
    var fav = state.favorites.has(id);
    var same = POEMS.filter(function (x) { return x.id !== id && x.author === p.author && x.era === p.era; });
    var sameShown = same.slice(0, 8);
    var sameHtml = '';
    if (same.length) {
      sameHtml = '<section class="tq-same">' +
        '<h3>同时代同作者其他作品 <small>共 ' + same.length + ' 首</small></h3>' +
        '<div class="tq-same-list">' + sameShown.map(function (x) {
          return '<button type="button" class="tq-same-item" data-tq-open="' + esc(x.id) + '"><span>' + esc(x.id) + '</span>' + esc(x.title) + '</button>';
        }).join('') + '</div>' +
        (same.length > sameShown.length ? '<button type="button" class="tq-more-works" data-tq-action="author">查看 ' + esc(p.author) + ' 在' + esc(p.era) + '的全部作品（' + (same.length + 1) + ' 首）</button>' : '') +
      '</section>';
    }
    body.innerHTML =
      '<div class="tq-detail-meta"><span>第 ' + esc(p.id) + ' 首</span><span class="tq-tag">' + esc(p.era) + (p.style ? ' · ' + esc(p.style) : '') + '</span></div>' +
      '<h2 class="tq-detail-title" id="tqDetailTitle">' + esc(p.title) + '</h2>' +
      '<div class="tq-detail-author">作者：<b>' + esc(p.author) + '</b></div>' +
      '<div class="tq-detail-body">' + pairedBodyHtml(p) + '</div>' +
      '<div class="tq-detail-actions">' +
        '<button type="button" class="tq-act tq-act-copy" data-tq-action="copy">复制全文</button>' +
        '<button type="button" class="tq-act tq-act-fav' + (fav ? ' is-on' : '') + '" data-tq-action="fav">' + (fav ? '♥ 已收藏' : '♡ 收藏') + '</button>' +
      '</div>' +
      sameHtml +
      '<div class="tq-detail-nav">' +
        '<button type="button" class="tq-nav-btn" data-tq-nav="prev"' + (prevId ? ' data-tq-target="' + esc(prevId) + '"' : ' disabled') + '>← 上一篇</button>' +
        '<span class="tq-page-info">' + (idx >= 0 ? (idx + 1) : '?') + ' / ' + nav.length + '</span>' +
        '<button type="button" class="tq-nav-btn" data-tq-nav="next"' + (nextId ? ' data-tq-target="' + esc(nextId) + '"' : ' disabled') + '>下一篇 →</button>' +
      '</div>';
    var scroll = $('.tq-modal-scroll', $('#tqDetail'));
    if (scroll) scroll.scrollTop = 0;
  }

  function openDetail(id) {
    if (!byId[id]) return;
    state.detailId = id;
    state.detailNav = detailNavFor(id);
    renderDetail(id);
    var modal = $('#tqDetail');
    if (modal) modal.hidden = false;
    document.body.classList.add('tq-modal-open');
  }

  function closeDetail() {
    var modal = $('#tqDetail');
    if (modal) modal.hidden = true;
    document.body.classList.remove('tq-modal-open');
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
    var text = p.title + '\n' + p.author + '\n\n' + pairedBodyText(p);
    copyText(text).then(function (ok) { toast(ok === false ? '复制失败，请手动选择文字复制' : '已复制全文'); });
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#tqToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 1800);
  }

  function clearAll() {
    state.query = '';
    state.era = 'all';
    state.author = 'all';
    state.favOnly = false;
    var search = $('#tqSearch');
    if (search) search.value = '';
    renderAuthorPanel();
    refresh(true);
  }

  function bindEvents() {
    var search = $('#tqSearch');
    var timer = null;
    if (search) {
      search.addEventListener('input', function () {
        var value = search.value;
        clearTimeout(timer);
        timer = setTimeout(function () { state.query = value.trim(); refresh(true); }, 120);
      });
    }

    var favChip = $('#tqFavChip');
    if (favChip) {
      favChip.addEventListener('click', function () {
        state.favOnly = !state.favOnly;
        refresh(true);
      });
    }

    var more = $('#tqLoadMore');
    if (more) {
      more.addEventListener('click', function () {
        state.visible += PAGE;
        renderList();
      });
    }

    var emptyClear = $('#tqEmptyClear');
    if (emptyClear) emptyClear.addEventListener('click', clearAll);

    var active = $('#tqActive');
    if (active) {
      active.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest('[data-tq-clear]');
        if (!btn) return;
        var what = btn.getAttribute('data-tq-clear');
        if (what === 'all') { clearAll(); return; }
        if (what === 'query') { state.query = ''; if (search) search.value = ''; }
        if (what === 'era') { state.era = 'all'; state.author = 'all'; renderAuthorPanel(); }
        if (what === 'author') state.author = 'all';
        if (what === 'fav') state.favOnly = false;
        refresh(true);
      });
    }

    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || !target.closest) return;

      if (target.closest('[data-tq-close]')) { closeDetail(); return; }

      var openBtn = target.closest('[data-tq-open]');
      if (openBtn) { openDetail(openBtn.getAttribute('data-tq-open')); return; }

      var favBtn = target.closest('[data-tq-fav]');
      if (favBtn) { toggleFavorite(favBtn.getAttribute('data-tq-fav')); return; }

      var eraBtn = target.closest('[data-tq-era]');
      if (eraBtn) {
        state.era = eraBtn.getAttribute('data-tq-era');
        state.author = 'all';
        renderAuthorPanel();
        refresh(true);
        return;
      }

      var authorBtn = target.closest('[data-tq-author]');
      if (authorBtn) {
        state.author = authorBtn.getAttribute('data-tq-author');
        refresh(true);
        return;
      }

      var act = target.closest('[data-tq-action]');
      if (act && state.detailId) {
        var p = byId[state.detailId];
        var action = act.getAttribute('data-tq-action');
        if (action === 'copy' && p) copyPoem(p);
        else if (action === 'fav' && p) toggleFavorite(p.id);
        else if (action === 'author' && p) {
          var chosen = p;
          closeDetail();
          state.era = chosen.era;
          state.author = chosen.author;
          state.favOnly = false;
          state.query = '';
          if (search) search.value = '';
          renderAuthorPanel();
          refresh(true);
          var list = $('#tqList');
          if (list) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }

      var navBtn = target.closest('[data-tq-nav]');
      if (navBtn) {
        var next = navBtn.getAttribute('data-tq-target');
        if (next) openDetail(next);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.detailId) closeDetail();
    });
  }

  function init() {
    renderStats();
    renderEraDirectory();
    renderAuthorPanel();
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
