(function () {
  'use strict';
  var data = window.BX_PROTO_DATA || {};
  var poems = Array.isArray(data.poems) ? data.poems : [];
  var rankings = data.rankings || {};
  var poemById = Object.create(null);
  poems.forEach(function (p) {
    if (p && p.poem_id != null) poemById[String(p.poem_id)] = p;
  });

  var premiumIds = [], excellentIds = [];
  var seenP = Object.create(null), seenE = Object.create(null);
  var infoById = Object.create(null);
  Object.keys(rankings).forEach(function (k) {
    if (k.charAt(0) === '_') return;
    var group = rankings[k] || {};
    (Array.isArray(group.premium) ? group.premium : []).forEach(function (x) {
      var id = String(x);
      if (!poemById[id]) return;
      if (!infoById[id]) infoById[id] = { key: k, level: 'premium' };
      if (!seenP[id]) { seenP[id] = true; premiumIds.push(id); }
    });
    (Array.isArray(group.excellent) ? group.excellent : []).forEach(function (x) {
      var id = String(x);
      if (!poemById[id]) return;
      if (!seenE[id] && !seenP[id]) {
        seenE[id] = true;
        if (!infoById[id]) infoById[id] = { key: k, level: 'excellent' };
        excellentIds.push(id);
      }
    });
  });

  var entries = [];
  premiumIds.forEach(function (id, idx) {
    entries.push({ id: id, level: 'premium', key: infoById[id].key, order: idx, p: poemById[id] });
  });
  excellentIds.forEach(function (id, idx) {
    entries.push({ id: id, level: 'excellent', key: infoById[id].key, order: premiumIds.length + idx, p: poemById[id] });
  });

  var dates = poems.map(function (p) { return String(p.date || '').trim(); }).filter(Boolean).sort();
  var firstDate = dates[0] || '', lastDate = dates[dates.length - 1] || '';

  function setText(id, val) {
    var el = document.getElementById(id);
    if (el) el.textContent = val;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function $(id) { return document.getElementById(id); }

  setText('yxHeroTotal', entries.length);
  setText('yxPremium', premiumIds.length);
  setText('yxExcellent', excellentIds.length);
  setText('yxTotal', entries.length);
  setText('yxAll', poems.length);
  var updated = $('yxUpdated');
  if (updated) {
    updated.textContent = '原创库 ' + poems.length + ' 首 · 创作日期 ' + firstDate + ' — ' + lastDate;
  }

  var tabs = Array.prototype.slice.call(document.querySelectorAll('#yxLevelTabs .yx-tab'));
  tabs.forEach(function (b) {
    var level = b.getAttribute('data-level');
    var small = b.querySelector('small');
    if (!small) return;
    var n = level === 'premium' ? premiumIds.length : (level === 'excellent' ? excellentIds.length : entries.length);
    small.textContent = String(n);
  });

  var genreSelect = $('yxGenre');
  if (genreSelect) {
    var genreSet = Object.create(null);
    entries.forEach(function (e) { if (e.p.genre) genreSet[e.p.genre] = (genreSet[e.p.genre] || 0) + 1; });
    Object.keys(genreSet).forEach(function (g) {
      var opt = document.createElement('option');
      opt.value = g;
      opt.textContent = g + '（' + genreSet[g] + '）';
      genreSelect.appendChild(opt);
    });
  }

  var state = { level: 'all', genre: '', query: '', sort: 'rank', limit: 24 };
  var grid = $('yxGrid'), empty = $('yxEmpty'), more = $('yxMore'), found = $('yxFound');

  function excerpt(body) {
    var lines = String(body || '').replace(/\r\n?/g, '\n').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    var text = lines.slice(0, 3).join('\n');
    if (text.length > 80) text = text.slice(0, 80) + '…';
    return text;
  }

  function filtered() {
    var q = state.query.trim().toLowerCase();
    var list = entries.filter(function (e) {
      if (state.level !== 'all' && e.level !== state.level) return false;
      if (state.genre && e.p.genre !== state.genre) return false;
      if (q) {
        var hay = (e.id + ' ' + (e.p.title || '') + ' ' + (e.p.body || '') + ' ' + (e.p.genre || '')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    if (state.sort === 'date') {
      list.sort(function (a, b) {
        if (a.p.date === b.p.date) return Number(a.id) - Number(b.id);
        return a.p.date < b.p.date ? 1 : -1;
      });
    } else if (state.sort === 'id') {
      list.sort(function (a, b) { return Number(a.id) - Number(b.id); });
    } else {
      list.sort(function (a, b) { return a.order - b.order; });
    }
    return list;
  }

  function render(resetLimit) {
    if (resetLimit) state.limit = 24;
    var list = filtered();
    if (found) found.textContent = '找到 ' + list.length + ' 首' + (list.length > state.limit ? '（已显示 ' + Math.min(list.length, state.limit) + ' 首）' : '');
    if (!list.length) {
      grid.innerHTML = '';
      grid.hidden = true;
      if (empty) empty.hidden = false;
      if (more) more.hidden = true;
      return;
    }
    if (empty) empty.hidden = true;
    grid.hidden = false;
    var shown = list.slice(0, state.limit);
    grid.innerHTML = shown.map(function (e) {
      var p = e.p;
      var label = e.level === 'premium' ? '精品' : '优秀';
      return '<article class="yx-card' + (e.level === 'excellent' ? ' is-excellent' : '') + '" data-id="' + esc(e.id) + '">' +
        '<div class="yx-card-top"><span class="yx-badge' + (e.level === 'excellent' ? ' excellent' : '') + '">' + label + '</span><span class="yx-id">第 ' + esc(e.id) + ' 首</span></div>' +
        '<h3><a href="#" data-action="open" data-id="' + esc(e.id) + '">' + esc(p.title || '') + '</a></h3>' +
        '<p class="yx-card-meta">' + esc(p.date || '') + ' · ' + esc(p.genre || '') + '</p>' +
        '<p class="yx-card-body">' + esc(excerpt(p.body)) + '</p>' +
        '<div class="yx-card-foot"><span class="yx-key">' + esc(String(e.key || '').replace('|', ' · ')) + '</span><button type="button" class="yx-btn" data-action="open" data-id="' + esc(e.id) + '">欣赏</button></div>' +
        '</article>';
    }).join('');
    if (more) {
      var rest = list.length - shown.length;
      more.hidden = rest <= 0;
      more.textContent = '再显示 ' + Math.min(24, rest) + ' 首（还剩 ' + rest + ' 首）';
    }
  }

  var audio = null, audioBaseIdx = 0, audioId = null;
  var AUDIO_BASES = ['https://audio.bingxue2026.com', 'https://pub-1f89bdd823e748d3b468bb1566f0c2a5.r2.dev'];
  var playBtn = $('yxPlay'), analyzeBtn = $('yxAnalyze'), analysisBox = $('yxAnalysis');
  var current = null;

  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'yx-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('is-show'); });
    setTimeout(function () {
      t.classList.remove('is-show');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 260);
    }, 1800);
  }

  function stopAudio() {
    if (audio) {
      try { audio.pause(); audio.onerror = null; audio.src = ''; } catch (e) {}
      audio = null;
    }
    audioId = null;
    if (playBtn) playBtn.textContent = '▶ 听朗诵';
  }

  function togglePlay(id) {
    if (audio && audioId === id && !audio.paused) { stopAudio(); return; }
    stopAudio();
    audioId = id;
    audioBaseIdx = 0;
    audio = new Audio(AUDIO_BASES[0] + '/recite/' + encodeURIComponent(id) + '_poem.mp3');
    playBtn.textContent = '⏸ 暂停';
    audio.onended = function () { stopAudio(); };
    audio.onerror = function () {
      if (audio && audioBaseIdx === 0) {
        audioBaseIdx = 1;
        audio.src = AUDIO_BASES[1] + '/recite/' + encodeURIComponent(id) + '_poem.mp3';
        audio.play().catch(function () { stopAudio(); toast('朗诵音频暂时无法播放'); });
      } else {
        stopAudio();
        toast('朗诵音频暂时无法播放');
      }
    };
    audio.play().catch(function () { stopAudio(); toast('朗诵音频暂时无法播放'); });
  }

  function isAnalysisMissing(id) {
    var mi = window.BX_MEDIA_INDEX;
    var arr = mi && Array.isArray(mi.analysis_missing) ? mi.analysis_missing : null;
    if (!arr) return false;
    return arr.map(String).indexOf(String(id)) >= 0;
  }

  function fetchFirst(path) {
    var i = 0;
    function next() {
      if (i >= AUDIO_BASES.length) return Promise.reject(new Error('not found'));
      var url = AUDIO_BASES[i++] + '/' + path;
      return fetch(url, { cache: 'no-store' }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      }).catch(next);
    }
    return next();
  }

  function toggleAnalysis(id) {
    if (!analysisBox) return;
    if (!analysisBox.hidden && analysisBox.getAttribute('data-id') === String(id)) { analysisBox.hidden = true; return; }
    analysisBox.hidden = false;
    analysisBox.setAttribute('data-id', String(id));
    if (isAnalysisMissing(id)) {
      analysisBox.textContent = '这首诗词的赏析正在整理中，稍后再来查看。';
      return;
    }
    analysisBox.textContent = '正在加载赏析…';
    fetchFirst('recite/' + encodeURIComponent(id) + '_analysis.txt').then(function (txt) {
      if (!analysisBox || analysisBox.getAttribute('data-id') !== String(id)) return;
      var t = String(txt || '').trim();
      analysisBox.textContent = t || '暂无赏析内容。';
    }).catch(function () {
      if (analysisBox && analysisBox.getAttribute('data-id') === String(id)) {
        analysisBox.textContent = '这首诗词的赏析正在整理中，稍后再来查看。';
      }
    });
  }

  function openModal(id) {
    var p = poemById[String(id)];
    if (!p) { toast('没有找到这首诗词'); return; }
    current = p;
    var info = infoById[String(id)] || { level: '', key: '' };
    var label = info.level === 'premium' ? '精品' : (info.level === 'excellent' ? '优秀' : '');
    stopAudio();
    if (analysisBox) { analysisBox.hidden = true; analysisBox.textContent = ''; analysisBox.removeAttribute('data-id'); }
    var meta = $('yxModalMeta');
    if (meta) meta.textContent = '第 ' + p.poem_id + ' 首 · ' + (p.genre || '') + (label ? ' · ' + label : '') + (info.key ? ' · ' + String(info.key).replace('|', ' / ') : '');
    setText('yxModalTitle', p.title || '');
    setText('yxModalSub', '文 / 冰雪 · 创作于 ' + (p.date || '') + ' · 每天一首 · 诗画古今');
    setText('yxModalBody', p.body || '');
    var pageLink = $('yxPageLink');
    if (pageLink) pageLink.href = 'poem/' + encodeURIComponent(p.poem_id) + '.html';
    var modal = $('yxModal');
    if (modal) modal.hidden = false;
    document.body.classList.add('yx-modal-open');
  }

  function closeModal() {
    var modal = $('yxModal');
    if (modal) modal.hidden = true;
    document.body.classList.remove('yx-modal-open');
    stopAudio();
  }

  if (grid) {
    grid.addEventListener('click', function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest('[data-action="open"]') : null;
      if (target) {
        ev.preventDefault();
        openModal(target.getAttribute('data-id'));
      }
    });
  }
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      state.level = b.getAttribute('data-level') || 'all';
      tabs.forEach(function (x) {
        var on = x === b;
        x.classList.toggle('is-active', on);
        x.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      render(true);
    });
  });
  var search = $('yxSearch');
  if (search) {
    var timer = null;
    search.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { state.query = search.value || ''; render(true); }, 120);
    });
  }
  if (genreSelect) genreSelect.addEventListener('change', function () { state.genre = genreSelect.value; render(true); });
  var sortSel = $('yxSort');
  if (sortSel) sortSel.addEventListener('change', function () { state.sort = sortSel.value; render(true); });
  if (more) more.addEventListener('click', function () { state.limit += 24; render(false); });
  var resetBtn = $('yxResetBtn');
  if (resetBtn) resetBtn.addEventListener('click', function () {
    state.level = 'all'; state.genre = ''; state.query = ''; state.sort = 'rank';
    if (search) search.value = '';
    if (genreSelect) genreSelect.value = '';
    if (sortSel) sortSel.value = 'rank';
    tabs.forEach(function (x) {
      var on = x.getAttribute('data-level') === 'all';
      x.classList.toggle('is-active', on);
      x.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    render(true);
  });

  if (playBtn) playBtn.addEventListener('click', function () { if (current) togglePlay(current.poem_id); });
  if (analyzeBtn) analyzeBtn.addEventListener('click', function () { if (current) toggleAnalysis(current.poem_id); });
  var copyBtn = $('yxCopy');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    if (!current) return;
    var text = (current.title || '') + '\n' + (current.body || '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制全文'); }, function () { toast('复制失败，请手动选择'); });
    } else {
      toast('复制失败，请手动选择');
    }
  });

  var modal = $('yxModal');
  if (modal) {
    modal.addEventListener('click', function (ev) {
      if (ev.target === modal || (ev.target && ev.target.getAttribute && ev.target.getAttribute('data-yx-close') !== null)) closeModal();
    });
  }
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && modal && !modal.hidden) closeModal();
  });

  render(true);
})();
