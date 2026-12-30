(function () {
  'use strict';

  var API = window.BX_TALK_API_BASE || 'https://talk-api.bingxue2026.com';
  var TAGS = ['每日一诗', '同题诗', '格律探讨', '朗诵配图', '诗友问答', '随心聊'];
  var KEY_CLIENT = 'bx_talk_client_id_v1';
  var KEY_NICK = 'bx_talk_nick_v1';
  var KEY_ADMIN = 'bx_talk_admin_token_v1';
  var MAX_IMAGES = 9;
  var MEDIA_CUSTOM_BASE = 'https://audio.bingxue2026.com';
  var MEDIA_FALLBACK_BASE = 'https://pub-1f89bdd823e748d3b468bb1566f0c2a5.r2.dev';

  function fallbackUrl(url) {
    var s = String(url || '');
    if (s.indexOf(MEDIA_CUSTOM_BASE) === 0) return MEDIA_FALLBACK_BASE + s.slice(MEDIA_CUSTOM_BASE.length);
    return '';
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function formatSec(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + pad2(s);
  }

  function relTime(iso) {
    var t = new Date(iso).getTime();
    if (!isFinite(t)) return '';
    var diff = Date.now() - t;
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前';
    var d = new Date(t);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function avatarColor(name) {
    var colors = ['#2e7d32', '#2563c9', '#b23a4a', '#9a6410', '#6b3fa0', '#147a7a', '#a05a1c', '#4d7a14'];
    var s = String(name || '');
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return colors[h % colors.length];
  }

  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 2800);
  }

  function makeId() {
    try {
      if (window.crypto && crypto.randomUUID) return crypto.randomUUID().replace(/-/g, '');
    } catch (e) {}
    return 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
  }

  function getClientId() {
    var id = '';
    try { id = localStorage.getItem(KEY_CLIENT) || ''; } catch (e) {}
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(id)) {
      id = makeId();
      try { localStorage.setItem(KEY_CLIENT, id); } catch (e) {}
    }
    return id;
  }

  function getNick() {
    try { return (localStorage.getItem(KEY_NICK) || '').trim(); } catch (e) { return ''; }
  }

  function saveNick(v) {
    try { localStorage.setItem(KEY_NICK, String(v || '').trim()); } catch (e) {}
  }

  function getAdminToken() {
    try { return (sessionStorage.getItem(KEY_ADMIN) || '').trim(); } catch (e) { return ''; }
  }

  function newPending() {
    return { images: [], audioBlob: null, audioName: '', audioUrl: '', audioSec: 0, recording: false, recorder: null, stream: null, timerId: null, chunks: [], tags: [] };
  }

  var state = {
    open: false,
    view: 'feed',
    scope: 'all',
    sort: 'latest',
    tag: '',
    poemFilter: { id: '', title: '' },
    composePoem: { id: '', title: '' },
    offset: 0,
    items: [],
    total: 0,
    hasMore: false,
    loading: false,
    feedToken: 0,
    pending: newPending(),
    expanded: {},
    comments: {},
    report: { type: '', id: 0 },
    lightbox: '',
    admin: { token: getAdminToken(), data: null, loading: false, tab: 'pending', error: '', replyOpen: 0, pwdOpen: false, pwdError: '' }
  };

  function api(path, opts) {
    opts = opts || {};
    var headers = {};
    if (opts.headers) {
      Object.keys(opts.headers).forEach(function (k) { headers[k] = opts.headers[k]; });
    }
    headers['X-Client-Id'] = getClientId();
    if (opts.admin && state.admin.token) headers['X-Admin-Token'] = state.admin.token;
    var init = { method: opts.method || 'GET', headers: headers };
    if (opts.json !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.json);
    }
    if (opts.form) init.body = opts.form;
    return fetch(API + path, init).then(function (r) {
      return r.text().then(function (txt) {
        var data;
        try { data = txt ? JSON.parse(txt) : {}; } catch (e) { data = { ok: false, error: '服务器返回异常' }; }
        data._status = r.status;
        if (!r.ok) {
          data.ok = false;
          if (!data.error) data.error = '请求失败（' + r.status + '）';
        }
        return data;
      });
    });
  }

  function shellHtml() {
    var nick = esc(getNick());
    return '<div class="modal-backdrop" data-talk-close></div>' +
      '<div class="talk-modal" role="dialog" aria-modal="true" aria-labelledby="talkTitle">' +
        '<div class="talk-head">' +
          '<div class="talk-head-title"><div class="modal-kicker">BINGXUE TALK</div><h2 id="talkTitle">诗词交流区</h2></div>' +
          '<div class="talk-head-actions">' +
            '<button type="button" class="talk-mini-btn" id="talkRefreshBtn">刷新</button>' +
            '<button type="button" class="talk-mini-btn" id="talkAdminBtn">管理</button>' +
            '<button type="button" class="modal-close talk-close" data-talk-close aria-label="关闭">✕</button>' +
          '</div>' +
        '</div>' +
        '<div class="talk-body" id="talkBody">' +
          '<div id="talkFeedView">' +
            '<div class="talk-poem-banner" id="talkPoemBanner" hidden></div>' +
            '<section class="talk-composer">' +
              '<div class="talk-compose-context" id="talkComposeContext" hidden></div>' +
              '<div class="talk-composer-top">' +
                '<input class="talk-input talk-nick" id="talkNick" maxlength="20" placeholder="你的昵称（必填）" value="' + nick + '">' +
              '</div>' +
              '<textarea class="talk-textarea" id="talkContent" maxlength="2000" placeholder="写下你的读诗感悟或留言；也可以直接录音发送语音…"></textarea>' +
              '<div class="talk-previews" id="talkPreviews" hidden></div>' +
              '<div class="talk-compose-actions">' +
                '<label class="talk-file-btn">🖼 图片<input type="file" id="talkImageInput" accept="image/*" multiple hidden></label>' +
                '<button type="button" class="talk-rec-btn" id="talkRecBtn">🎤 语音</button>' +
                '<button type="button" class="talk-primary" id="talkSubmit">发布</button>' +
              '</div>' +
              '<div class="talk-audio-row" id="talkAudioRow" hidden></div>' +
            '</section>' +
            '<div class="talk-toolbar">' +
              '<div class="talk-tabs" id="talkScopeTabs">' +
                '<button type="button" class="talk-tab" data-talk-scope="all">全部诗友</button>' +
                '<button type="button" class="talk-tab" data-talk-scope="poem">诗词留言</button>' +
                '<button type="button" class="talk-tab" data-talk-scope="talk">自由交流</button>' +
              '</div>' +
              '<div class="talk-tabs">' +
                '<button type="button" class="talk-tab" data-talk-sort="latest">最新</button>' +
                '<button type="button" class="talk-tab" data-talk-sort="hot">热门</button>' +
                '<button type="button" class="talk-tab" data-talk-sort="featured">精选</button>' +
              '</div>' +
            '</div>' +
            '<div class="talk-feed" id="talkFeed"></div>' +
            '<div class="talk-more-wrap"><button type="button" class="talk-more-btn" id="talkMoreBtn" hidden>加载更多</button></div>' +
          '</div>' +
          '<div id="talkAdminView" hidden></div>' +
        '</div>' +
        '<div class="talk-report-box" id="talkReportBox" hidden>' +
          '<div class="talk-report-head"><strong>举报内容</strong><button type="button" class="talk-mini-btn" data-talk-report-cancel>取消</button></div>' +
          '<input class="talk-input" id="talkReportReason" maxlength="120" placeholder="请填写举报原因（如广告、不友善、抄袭等）">' +
          '<button type="button" class="talk-primary" id="talkReportSend">提交举报</button>' +
        '</div>' +
        '<div class="talk-lightbox" id="talkLightbox" hidden data-talk-lightbox-close><img id="talkLightboxImg" alt="配图预览" referrerpolicy="no-referrer"></div>' +
      '</div>';
  }

  function renderComposeTags() {
    var box = document.getElementById('talkComposeTags');
    if (!box) return;
    box.innerHTML = TAGS.map(function (t) {
      var on = state.pending.tags.indexOf(t) >= 0;
      return '<button type="button" class="talk-tag-chip' + (on ? ' is-on' : '') + '" data-compose-tag="' + esc(t) + '">#' + esc(t) + '</button>';
    }).join('');
  }

  function updateTabs() {
    $$('#talkScopeTabs [data-talk-scope]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-talk-scope') === state.scope);
    });
    $$('[data-talk-sort]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-talk-sort') === state.sort);
    });
    var box = document.getElementById('talkFilterTags');
    if (box) {
      box.innerHTML = '<button type="button" class="talk-tag-chip' + (state.tag === '' ? ' is-on' : '') + '" data-talk-tag="">全部话题</button>' +
        TAGS.map(function (t) {
          return '<button type="button" class="talk-tag-chip' + (state.tag === t ? ' is-on' : '') + '" data-talk-tag="' + esc(t) + '">#' + esc(t) + '</button>';
        }).join('');
    }
    var banner = document.getElementById('talkPoemBanner');
    if (banner) {
      if (state.poemFilter.id) {
        banner.hidden = false;
        banner.innerHTML = '<span>只看《' + esc(state.poemFilter.title || ('第' + state.poemFilter.id + '首')) + '》的留言</span>' +
          '<button type="button" class="talk-link-btn" id="talkPoemClearBtn">查看全部交流</button>';
      } else {
        banner.hidden = true;
        banner.innerHTML = '';
      }
    }
    var ctx = document.getElementById('talkComposeContext');
    if (ctx) {
      if (state.composePoem.id) {
        ctx.hidden = false;
        ctx.innerHTML = '<span>为《' + esc(state.composePoem.title || ('第' + state.composePoem.id + '首')) + '》留言</span>' +
          '<button type="button" class="talk-link-btn" id="talkComposePoemClear">改为自由交流</button>';
      } else {
        ctx.hidden = true;
        ctx.innerHTML = '';
      }
    }
  }

  function updatePreviews() {
    var box = document.getElementById('talkPreviews');
    if (!box) return;
    var imgs = state.pending.images;
    if (!imgs.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = imgs.map(function (it, i) {
      return '<div class="talk-preview-item"><img src="' + esc(it.url) + '" alt="待上传图片">' +
        '<button type="button" class="talk-preview-remove" data-talk-img-remove="' + i + '" aria-label="移除">✕</button></div>';
    }).join('');
  }

  function updateAudioRow() {
    var row = document.getElementById('talkAudioRow');
    var btn = document.getElementById('talkRecBtn');
    if (btn) {
      btn.textContent = state.pending.recording ? '■ 停止录音' : '🎤 语音';
      btn.classList.toggle('is-recording', state.pending.recording);
    }
    if (!row) return;
    if (state.pending.recording) {
      row.hidden = false;
      row.innerHTML = '<span class="talk-rec-dot"></span><span>录音中… ' + formatSec(state.pending.audioSec) + '</span>' +
        '<button type="button" class="talk-mini-btn" id="talkRecStopBtn">停止</button>';
    } else if (state.pending.audioBlob) {
      row.hidden = false;
      row.innerHTML = '<audio controls src="' + esc(state.pending.audioUrl) + '"></audio>' +
        '<span class="talk-audio-meta">语音 ' + formatSec(state.pending.audioSec) + ' · ' + Math.max(1, Math.round(state.pending.audioBlob.size / 1024)) + ' KB</span>' +
        '<button type="button" class="talk-primary talk-send-audio" id="talkVoiceSend">发送语音</button>' +
        '<button type="button" class="talk-mini-btn" id="talkAudioDelete">删除</button>';
    } else {
      row.hidden = true;
      row.innerHTML = '';
    }
  }

  function audioExt(type) {
    type = String(type || '').split(';')[0].toLowerCase();
    if (type === 'audio/mp4' || type === 'audio/x-m4a') return 'm4a';
    if (type === 'audio/mpeg') return 'mp3';
    if (type === 'audio/ogg') return 'ogg';
    if (type === 'audio/wav' || type === 'audio/x-wav') return 'wav';
    return 'webm';
  }

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !file.type || file.type.indexOf('image/') !== 0) { reject(new Error('不是图片文件')); return; }
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var maxDim = 1400;
          var ratio = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          var w = Math.max(1, Math.round((img.width || 1) * ratio));
          var h = Math.max(1, Math.round((img.height || 1) * ratio));
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(function (blob) {
            if (!blob) { reject(new Error('图片处理失败')); return; }
            if (blob.size > 8 * 1024 * 1024) { reject(new Error('图片过大（压缩后仍超过8MB）')); return; }
            resolve(blob);
          }, 'image/jpeg', 0.82);
        };
        img.onerror = function () { reject(new Error('无法读取图片')); };
        img.src = reader.result;
      };
      reader.onerror = function () { reject(new Error('读取图片失败')); };
      reader.readAsDataURL(file);
    });
  }

  function loadFeed(reset, done) {
    if (!reset && state.loading) { if (done) done(); return; }
    var token = ++state.feedToken;
    state.loading = true;
    if (reset) { state.offset = 0; state.items = []; state.total = 0; state.hasMore = false; }
    var feed = document.getElementById('talkFeed');
    if (feed && !state.items.length) feed.innerHTML = '<div class="talk-empty">正在加载交流内容…</div>';
    var params = ['sort=' + encodeURIComponent(state.sort), 'limit=20', 'offset=' + state.offset];
    if (state.scope === 'poem') params.push('kind=poem');
    else if (state.scope === 'talk') params.push('kind=talk');
    if (state.poemFilter.id) params.push('poem_id=' + encodeURIComponent(state.poemFilter.id));
    if (state.tag) params.push('tag=' + encodeURIComponent(state.tag));
    api('/api/posts?' + params.join('&')).then(function (res) {
      if (token !== state.feedToken) return;
      state.loading = false;
      if (!res.ok) {
        if (feed) feed.innerHTML = '<div class="talk-empty">加载失败：' + esc(res.error || '请稍后再试') + '</div>';
        if (done) done();
        return;
      }
      var items = res.items || [];
      if (reset) state.items = items; else state.items = state.items.concat(items);
      state.total = res.total || 0;
      state.hasMore = !!res.hasMore;
      state.offset += items.length;
      renderFeed();
      if (done) done();
    }).catch(function (err) {
      if (token !== state.feedToken) return;
      state.loading = false;
      if (feed) feed.innerHTML = '<div class="talk-empty">网络开小差：' + esc(err && err.message ? err.message : '加载失败') + '</div>';
      if (done) done();
    });
  }

  function refreshFeed(keepScroll) {
    var body = document.getElementById('talkBody');
    var top = body ? body.scrollTop : 0;
    loadFeed(true, function () { if (keepScroll && body) body.scrollTop = top; });
  }

  function renderFeed() {
    var feed = document.getElementById('talkFeed');
    if (!feed) return;
    if (!state.items.length) {
      feed.innerHTML = '<div class="talk-empty">还没有人留言，来写第一条吧。</div>';
      var more = document.getElementById('talkMoreBtn');
      if (more) more.hidden = true;
      return;
    }
    feed.innerHTML = state.items.map(postCardHtml).join('');
    var moreBtn = document.getElementById('talkMoreBtn');
    if (moreBtn) {
      moreBtn.hidden = !state.hasMore;
      moreBtn.textContent = '加载更多（已显示 ' + state.items.length + ' / ' + state.total + '）';
    }
  }

  function commentLineHtml(c) {
    return '<div class="talk-comment-line' + (c.is_admin ? ' is-admin' : '') + '">' +
      '<b>' + esc(c.nickname || '诗友') + (c.is_admin ? '（管理员）' : '') + '：</b>' + esc(c.content) +
      '<span class="talk-comment-actions">' +
        '<button type="button" class="talk-link-btn' + (c.liked ? ' is-on' : '') + '" data-comment-like="' + c.id + '" data-post-id="' + c.post_id + '">' + (c.liked ? '♥' : '♡') + ' ' + (c.like_count || 0) + '</button>' +
      '</span></div>';
  }

  function commentsBlockHtml(p) {
    var data = state.comments[p.id];
    var html = '<div class="talk-comments-full">';
    if (!data || (data.loading && !data.loaded)) html += '<div class="talk-comments-loading">正在加载评论…</div>';
    else if (data.error) html += '<div class="talk-comments-loading">' + esc(data.error) + '</div>';
    else if (data.items && data.items.length) html += data.items.map(commentLineHtml).join('');
    else html += '<div class="talk-comments-empty">还没有评论，来聊两句。</div>';
    html += '<div class="talk-comment-form" data-comment-form="' + p.id + '">' +
      '<input class="talk-input talk-comment-nick" maxlength="20" placeholder="昵称" value="' + esc(getNick()) + '">' +
      '<textarea class="talk-comment-input" maxlength="800" rows="2" placeholder="写评论…"></textarea>' +
      '<button type="button" class="talk-primary talk-comment-send" data-comment-send="' + p.id + '">发送</button>' +
    '</div></div>';
    return html;
  }

  function postCardHtml(p) {
    var mine = p.client_id === getClientId();
    var kindLabel = p.kind === 'poem' ? '诗词留言' : (p.kind === 'guestbook' ? '留言板' : '自由交流');
    var tags = (p.tags || []).map(function (t) {
      return '<button type="button" class="talk-tag-inline" data-talk-tag="' + esc(t) + '">#' + esc(t) + '</button>';
    }).join('');
    var images = '';
    if (p.images && p.images.length) {
      images = '<div class="talk-card-images" data-count="' + p.images.length + '">' + p.images.map(function (u, i) {
        return '<button type="button" class="talk-img-btn" data-talk-img="' + esc(u) + '">' +
          '<img src="' + esc(u) + '" alt="配图 ' + (i + 1) + '" loading="lazy" referrerpolicy="no-referrer" data-fallback="' + esc(fallbackUrl(u)) + '"></button>';
      }).join('') + '</div>';
    }
    var audio = p.audio_url ? '<div class="talk-card-audio"><audio controls preload="metadata" src="' + esc(p.audio_url) + '" referrerpolicy="no-referrer" data-fallback="' + esc(fallbackUrl(p.audio_url)) + '"></audio></div>' : '';
    var poem = p.poem_id ? '<button type="button" class="talk-poem-link" data-talk-poem="' + esc(p.poem_id) + '" data-talk-poem-title="' + esc(p.poem_title || '') + '">《' + esc(p.poem_title || ('第 ' + p.poem_id + ' 首')) + '》</button>' : '';
    var previewComments = '';
    if (!state.expanded[p.id] && p.comments_preview && p.comments_preview.length) {
      previewComments = '<div class="talk-comment-preview">' + p.comments_preview.map(commentLineHtml).join('') +
        (p.comment_count > p.comments_preview.length ? '<button type="button" class="talk-comments-more" data-talk-comments-toggle="' + p.id + '">查看全部 ' + p.comment_count + ' 条评论</button>' : '') +
        '</div>';
    }
    var commentBlock = state.expanded[p.id] ? commentsBlockHtml(p) : previewComments;
    return '<article class="talk-card" data-post-id="' + p.id + '">' +
      '<div class="talk-card-head">' +
        '<span class="talk-avatar" style="background:' + avatarColor(p.nickname) + '">' + esc((p.nickname || '诗友').slice(0, 1)) + '</span>' +
        '<div class="talk-who"><div class="talk-nick-line"><b>' + esc(p.nickname || '诗友') + '</b>' +
          (mine ? '<span class="talk-mine-badge">我</span>' : '') +
          (p.featured ? '<span class="talk-feature-badge">精选</span>' : '') +
          (p.pinned ? '<span class="talk-feature-badge">置顶</span>' : '') +
        '</div><div class="talk-meta-line">' + esc(kindLabel) + (p.poem_id ? ' · ' + poem : '') + ' · ' + esc(relTime(p.created_at)) + '</div></div>' +
      '</div>' +
      '<div class="talk-card-body">' +
        (p.title ? '<h3 class="talk-card-title">' + esc(p.title) + '</h3>' : '') +
        '<div class="talk-card-text">' + esc(p.content) + '</div>' +
        (tags ? '<div class="talk-card-tags">' + tags + '</div>' : '') +
        images + audio +
      '</div>' +
      '<div class="talk-card-actions">' +
        '<button type="button" class="talk-act' + (p.liked ? ' is-on' : '') + '" data-talk-like="' + p.id + '">' + (p.liked ? '♥' : '♡') + ' ' + (p.like_count || 0) + '</button>' +
        '<button type="button" class="talk-act' + (p.favorited ? ' is-on' : '') + '" data-talk-fav="' + p.id + '">' + (p.favorited ? '★' : '☆') + ' ' + (p.favorite_count || 0) + '</button>' +
        '<button type="button" class="talk-act' + (state.expanded[p.id] ? ' is-on' : '') + '" data-talk-comments-toggle="' + p.id + '">💬 ' + (p.comment_count || 0) + '</button>' +
      '</div>' +
      commentBlock +
    '</article>';
  }

  function toggleComments(postId) {
    postId = String(postId);
    if (state.expanded[postId]) { delete state.expanded[postId]; renderFeed(); return; }
    state.expanded[postId] = true;
    if (!state.comments[postId] || !state.comments[postId].loaded) {
      state.comments[postId] = { loading: true, loaded: false, items: [] };
      renderFeed();
      api('/api/posts/' + postId + '/comments').then(function (res) {
        if (res.ok) state.comments[postId] = { loading: false, loaded: true, items: res.items || [] };
        else state.comments[postId] = { loading: false, loaded: true, items: [], error: res.error || '评论加载失败' };
        renderFeed();
      }).catch(function () {
        state.comments[postId] = { loading: false, loaded: true, items: [], error: '网络异常，评论加载失败' };
        renderFeed();
      });
    } else {
      renderFeed();
    }
  }

  function likePost(id) {
    api('/api/posts/' + id + '/like', { method: 'POST', json: {} }).then(function (res) {
      if (!res.ok) { toast(res.error || '操作失败'); return; }
      state.items.forEach(function (p) {
        if (String(p.id) === String(id)) { p.liked = !!res.liked; p.like_count = res.count || 0; }
      });
      renderFeed();
    }).catch(function (err) { toast('网络异常：' + (err && err.message ? err.message : '操作失败')); });
  }

  function favPost(id) {
    api('/api/posts/' + id + '/favorite', { method: 'POST', json: {} }).then(function (res) {
      if (!res.ok) { toast(res.error || '操作失败'); return; }
      state.items.forEach(function (p) {
        if (String(p.id) === String(id)) { p.favorited = !!res.favorited; p.favorite_count = res.count || 0; }
      });
      renderFeed();
    }).catch(function (err) { toast('网络异常：' + (err && err.message ? err.message : '操作失败')); });
  }

  function likeComment(commentId, postId) {
    api('/api/comments/' + commentId + '/like', { method: 'POST', json: {} }).then(function (res) {
      if (!res.ok) { toast(res.error || '操作失败'); return; }
      var data = state.comments[postId];
      if (data && data.items) {
        data.items.forEach(function (c) {
          if (String(c.id) === String(commentId)) { c.liked = !!res.liked; c.like_count = res.count || 0; }
        });
      }
      renderFeed();
    }).catch(function (err) { toast('网络异常：' + (err && err.message ? err.message : '操作失败')); });
  }

  function sendComment(postId) {
    var form = document.querySelector('[data-comment-form="' + postId + '"]');
    if (!form) return;
    var nickEl = form.querySelector('.talk-comment-nick');
    var inputEl = form.querySelector('.talk-comment-input');
    var nickname = (nickEl && nickEl.value || '').trim();
    var content = (inputEl && inputEl.value || '').trim();
    if (!nickname) { toast('请先填写昵称'); if (nickEl) nickEl.focus(); return; }
    if (!content) { toast('请输入评论内容'); if (inputEl) inputEl.focus(); return; }
    saveNick(nickname);
    api('/api/posts/' + postId + '/comments', { method: 'POST', json: { client_id: getClientId(), nickname: nickname, content: content } }).then(function (res) {
      if (!res.ok) { toast(res.error || '评论失败'); return; }
      toast(res.message || '评论已发布');
      state.comments[postId] = { loading: true, loaded: false, items: [] };
      var body = document.getElementById('talkBody');
      var top = body ? body.scrollTop : 0;
      loadFeed(true, function () { if (body) body.scrollTop = top; });
      api('/api/posts/' + postId + '/comments').then(function (r2) {
        if (r2.ok) state.comments[postId] = { loading: false, loaded: true, items: r2.items || [] };
        renderFeed();
      }).catch(function (err) {
        state.comments[postId] = { loading: false, loaded: true, items: [] };
        renderFeed();
        toast('评论加载失败：' + (err && err.message ? err.message : '网络异常'));
      });
    }).catch(function (err) { toast('网络异常：' + (err && err.message ? err.message : '评论失败')); });
  }

  function emitAuthError(res) {
    if (res && res._status === 401) {
      state.admin.token = '';
      try { sessionStorage.removeItem(KEY_ADMIN); } catch (e) {}
      state.admin.data = null;
      state.admin.error = '管理口令不正确';
      renderAdmin();
      return true;
    }
    return false;
  }

  function loadAdmin() {
    state.admin.loading = true;
    state.admin.error = '';
    renderAdmin();
    api('/api/admin/data', { admin: true }).then(function (res) {
      state.admin.loading = false;
      if (!res.ok) {
        if (!emitAuthError(res)) {
          state.admin.error = res.error || '加载后台失败';
          renderAdmin();
        }
        return;
      }
      state.admin.data = res;
      renderAdmin();
    }).catch(function (err) {
      state.admin.loading = false;
      state.admin.error = '网络异常：' + (err && err.message ? err.message : '');
      renderAdmin();
    });
  }

  function statusLabel(s) {
    if (s === 'pending') return '待审核';
    if (s === 'published') return '已发布';
    if (s === 'hidden') return '已隐藏';
    if (s === 'deleted') return '已删除';
    return s || '';
  }

  function adminPostHtml(p) {
    var actions = '';
    var base = 'data-admin-action="post" data-id="' + p.id + '"';
    if (p.status !== 'published') actions += '<button type="button" class="talk-mini-btn" ' + base + ' data-admin-act="approve">通过</button>';
    if (p.status !== 'hidden') actions += '<button type="button" class="talk-mini-btn" ' + base + ' data-admin-act="hide">隐藏</button>';
    actions += '<button type="button" class="talk-mini-btn danger" ' + base + ' data-admin-act="delete">删除</button>';
    actions += '<button type="button" class="talk-mini-btn' + (p.pinned ? ' is-on' : '') + '" ' + base + ' data-admin-act="' + (p.pinned ? 'unpin' : 'pin') + '">' + (p.pinned ? '取消置顶' : '置顶') + '</button>';
    actions += '<button type="button" class="talk-mini-btn' + (p.featured ? ' is-on' : '') + '" ' + base + ' data-admin-act="' + (p.featured ? 'unfeature' : 'feature') + '">' + (p.featured ? '取消加精' : '加精') + '</button>';
    actions += '<button type="button" class="talk-mini-btn" data-admin-reply-open="' + p.id + '">管理员回复</button>';
    var reply = '';
    if (state.admin.replyOpen === p.id) {
      reply = '<div class="talk-admin-reply"><textarea class="talk-comment-input" id="adminReplyInput" rows="2" maxlength="500" placeholder="以管理员身份回复这条留言…"></textarea>' +
        '<div class="talk-admin-reply-actions"><button type="button" class="talk-primary" data-admin-reply-send="' + p.id + '">发送回复</button>' +
        '<button type="button" class="talk-mini-btn" data-admin-reply-cancel>取消</button></div></div>';
    }
    var imgs = (p.images || []).length ? '<div class="talk-admin-thumbs">' + p.images.slice(0, 3).map(function (u) {
      return '<img src="' + esc(u) + '" alt="" referrerpolicy="no-referrer" data-fallback="' + esc(fallbackUrl(u)) + '">';
    }).join('') + (p.images.length > 3 ? '<span>+' + (p.images.length - 3) + '</span>' : '') + '</div>' : '';
    return '<div class="talk-admin-card"><div class="talk-admin-row"><span class="talk-admin-status status-' + esc(p.status) + '">' + esc(statusLabel(p.status)) + '</span><b>' + esc(p.nickname || '诗友') + '</b><span class="talk-admin-id">#' + p.id + '</span><span class="talk-admin-date">' + esc(relTime(p.created_at)) + '</span></div>' +
      (p.title ? '<div class="talk-admin-title">' + esc(p.title) + '</div>' : '') +
      '<div class="talk-admin-content">' + esc(p.content) + '</div>' +
      (p.poem_id ? '<div class="talk-admin-meta">关联诗词：' + esc(p.poem_title || ('第 ' + p.poem_id + ' 首')) + '</div>' : '') +
      imgs + (p.audio_url ? '<audio controls preload="metadata" src="' + esc(p.audio_url) + '" referrerpolicy="no-referrer" data-fallback="' + esc(fallbackUrl(p.audio_url)) + '"></audio>' : '') +
      '<div class="talk-admin-actions">' + actions + '</div>' + reply + '</div>';
  }

  function adminCommentHtml(c) {
    var base = 'data-admin-action="comment" data-id="' + c.id + '"';
    var actions = '';
    if (c.status !== 'published') actions += '<button type="button" class="talk-mini-btn" ' + base + ' data-admin-act="approve">通过</button>';
    if (c.status !== 'hidden') actions += '<button type="button" class="talk-mini-btn" ' + base + ' data-admin-act="hide">隐藏</button>';
    actions += '<button type="button" class="talk-mini-btn danger" ' + base + ' data-admin-act="delete">删除</button>';
    return '<div class="talk-admin-card"><div class="talk-admin-row"><span class="talk-admin-status status-' + esc(c.status) + '">' + esc(statusLabel(c.status)) + '</span><b>' + esc(c.nickname || '诗友') + '</b><span class="talk-admin-id">#' + c.id + '</span><span class="talk-admin-date">' + esc(relTime(c.created_at)) + '</span></div>' +
      '<div class="talk-admin-meta">所属：' + esc(c.post_title || c.post_poem_title || ('帖子 #' + c.post_id)) + '</div>' +
      '<div class="talk-admin-content">' + esc(c.content) + '</div>' +
      '<div class="talk-admin-actions">' + actions + '</div></div>';
  }

  function adminReportHtml(r) {
    var label = r.target_type === 'post' ? '帖子' : '评论';
    var actBtns = r.status === 'open'
      ? '<button type="button" class="talk-mini-btn" data-admin-action="report" data-id="' + r.id + '" data-admin-act="resolve">已处理</button>' +
        '<button type="button" class="talk-mini-btn" data-admin-action="report" data-id="' + r.id + '" data-admin-act="dismiss">驳回</button>'
      : '<span class="talk-admin-id">' + (r.status === 'resolved' ? '已处理' : '已驳回') + '</span>';
    return '<div class="talk-admin-card"><div class="talk-admin-row"><span class="talk-admin-status">举报</span><b>' + label + ' #' + r.target_id + '</b><span class="talk-admin-date">' + esc(relTime(r.created_at)) + '</span></div>' +
      '<div class="talk-admin-content">原因：' + esc(r.reason || '') + '</div>' +
      '<div class="talk-admin-actions">' + actBtns + '</div></div>';
  }

  function adminUserHtml(u) {
    return '<div class="talk-admin-card"><div class="talk-admin-row"><span class="talk-admin-status' + (u.banned ? ' status-deleted' : '') + '">' + (u.banned ? '已禁言' : '正常') + '</span><b>' + esc(u.nickname || '未留昵称') + '</b><span class="talk-admin-date">' + esc(relTime(u.last_seen)) + '</span></div>' +
      '<div class="talk-admin-meta">访客标识：' + esc(u.client_id) + '</div>' +
      '<div class="talk-admin-actions"><button type="button" class="talk-mini-btn' + (u.banned ? '' : ' danger') + '" data-admin-action="user" data-admin-client="' + esc(u.client_id) + '" data-admin-act="' + (u.banned ? 'unban' : 'ban') + '">' + (u.banned ? '解除禁言' : '禁言') + '</button></div></div>';
  }

  function renderAdmin() {
    var feedView = document.getElementById('talkFeedView');
    var adminView = document.getElementById('talkAdminView');
    if (!feedView || !adminView) return;
    var isAdmin = state.view === 'admin';
    feedView.hidden = isAdmin;
    adminView.hidden = !isAdmin;
    var adminBtn = document.getElementById('talkAdminBtn');
    if (adminBtn) adminBtn.textContent = isAdmin ? '返回交流' : '管理';
    if (!isAdmin) return;
    if (!state.admin.token) {
      adminView.innerHTML = '<div class="talk-admin-login"><div class="talk-admin-kicker">管理后台</div><h3>审核与留言管理</h3><p>请输入管理口令进入后台。</p>' +
        '<input type="password" class="talk-input" id="adminTokenInput" placeholder="管理口令" autocomplete="current-password">' +
        '<button type="button" class="talk-primary" id="adminLoginBtn">进入后台</button>' +
        '<div class="talk-admin-error">' + esc(state.admin.error || '') + '</div></div>';
      return;
    }
    var d = state.admin.data;
    if (state.admin.loading && !d) { adminView.innerHTML = '<div class="talk-empty">正在加载后台数据…</div>'; return; }
    if (!d) {
      adminView.innerHTML = '<div class="talk-empty">' + esc(state.admin.error || '还没有后台数据') + '<br><button type="button" class="talk-mini-btn" id="adminReloadBtn">重新加载</button></div>';
      return;
    }
    var posts = d.posts || [];
    var comments = d.comments || [];
    var reports = d.reports || [];
    var users = d.users || [];
    var pendingPosts = posts.filter(function (p) { return p.status === 'pending'; });
    var pendingComments = comments.filter(function (c) { return c.status === 'pending'; });
    var t = state.admin.tab;
    var tabs = [
      ['pending', '待审核 (' + (pendingPosts.length + pendingComments.length) + ')'],
      ['posts', '全部帖子 (' + posts.length + ')'],
      ['comments', '评论 (' + comments.length + ')'],
      ['reports', '举报 (' + reports.length + ')'],
      ['users', '用户 (' + users.length + ')']
    ];
    var html = '<div class="talk-admin-head"><div class="talk-admin-stats"><span>帖子 ' + (d.stats && d.stats.posts || 0) + '</span><span>待审核 ' + (d.stats && d.stats.pending || 0) + '</span><span>待处理举报 ' + (d.stats && d.stats.reports_open || 0) + '</span><span>用户 ' + (d.stats && d.stats.users || 0) + '</span></div>' +
      '<span class="talk-admin-head-actions"><button type="button" class="talk-mini-btn" id="adminPwdBtn">修改口令</button><button type="button" class="talk-mini-btn" id="adminLogoutBtn">退出管理</button></span></div>';
    if (state.admin.pwdOpen) {
      html += '<div class="talk-admin-password-card"><div class="talk-admin-password-title">修改管理口令</div>' +
        '<input type="password" class="talk-input" id="adminNewPwd" placeholder="新口令（8–64 位）" autocomplete="new-password">' +
        '<input type="password" class="talk-input" id="adminNewPwd2" placeholder="再次输入新口令" autocomplete="new-password">' +
        '<div class="talk-admin-password-actions"><button type="button" class="talk-primary" id="adminPwdSaveBtn">保存新口令</button><button type="button" class="talk-mini-btn" id="adminPwdCancelBtn">取消</button></div>' +
        '<div class="talk-admin-error">' + esc(state.admin.pwdError || '') + '</div></div>';
    }
    html += '<div class="talk-admin-tabs">' + tabs.map(function (tab) {
      return '<button type="button" class="talk-tab' + (t === tab[0] ? ' is-active' : '') + '" data-admin-tab="' + tab[0] + '">' + tab[1] + '</button>';
    }).join('') + '</div>';
    if (t === 'pending') {
      html += '<div class="talk-admin-section"><h4>待审核帖子</h4>' + (pendingPosts.length ? pendingPosts.map(adminPostHtml).join('') : '<div class="talk-admin-empty">暂无待审核帖子</div>') + '</div>';
      html += '<div class="talk-admin-section"><h4>待审核评论</h4>' + (pendingComments.length ? pendingComments.map(adminCommentHtml).join('') : '<div class="talk-admin-empty">暂无待审核评论</div>') + '</div>';
    } else if (t === 'posts') {
      html += '<div class="talk-admin-section">' + (posts.length ? posts.map(adminPostHtml).join('') : '<div class="talk-admin-empty">暂无帖子</div>') + '</div>';
    } else if (t === 'comments') {
      html += '<div class="talk-admin-section">' + (comments.length ? comments.map(adminCommentHtml).join('') : '<div class="talk-admin-empty">暂无评论</div>') + '</div>';
    } else if (t === 'reports') {
      html += '<div class="talk-admin-section">' + (reports.length ? reports.map(adminReportHtml).join('') : '<div class="talk-admin-empty">暂无举报</div>') + '</div>';
    } else if (t === 'users') {
      html += '<div class="talk-admin-section">' + (users.length ? users.map(adminUserHtml).join('') : '<div class="talk-admin-empty">暂无用户</div>') + '</div>';
    }
    adminView.innerHTML = html;
  }

  function handleAdminAction(btn) {
    var type = btn.getAttribute('data-admin-action');
    var action = btn.getAttribute('data-admin-act');
    var payload = { type: type, action: action };
    if (type === 'user') payload.client_id = btn.getAttribute('data-admin-client') || '';
    else payload.id = parseInt(btn.getAttribute('data-id'), 10);
    api('/api/admin/action', { method: 'POST', admin: true, json: payload }).then(function (res) {
      if (!res.ok) {
        if (!emitAuthError(res)) toast(res.error || '操作失败');
        return;
      }
      toast('操作成功');
      state.admin.replyOpen = 0;
      loadAdmin();
    }).catch(function (err) { toast('网络异常：' + (err && err.message ? err.message : '操作失败')); });
  }

  function sendAdminReply(id) {
    var input = document.getElementById('adminReplyInput');
    var content = (input && input.value || '').trim();
    if (!content) { toast('请输入回复内容'); if (input) input.focus(); return; }
    api('/api/admin/reply', { method: 'POST', admin: true, json: { post_id: Number(id), content: content } }).then(function (res) {
      if (!res.ok) {
        if (!emitAuthError(res)) toast(res.error || '回复失败');
        return;
      }
      toast('已回复');
      state.admin.replyOpen = 0;
      loadAdmin();
    }).catch(function (err) { toast('网络异常：' + (err && err.message ? err.message : '回复失败')); });
  }

  function saveAdminPassword() {
    var p1 = document.getElementById('adminNewPwd');
    var p2 = document.getElementById('adminNewPwd2');
    var pwd = p1 ? p1.value : '';
    var confirmPwd = p2 ? p2.value : '';
    if (pwd.length < 8 || pwd.length > 64) { state.admin.pwdError = '口令长度需为 8–64 位'; renderAdmin(); return; }
    if (pwd !== confirmPwd) { state.admin.pwdError = '两次输入的新口令不一致'; renderAdmin(); return; }
    api('/api/admin/password', { method: 'POST', admin: true, json: { new_password: pwd } }).then(function (res) {
      if (!res.ok) {
        if (res._status === 401) { emitAuthError(res); return; }
        state.admin.pwdError = res.error || '修改口令失败';
        renderAdmin();
        return;
      }
      state.admin.token = pwd;
      try { sessionStorage.setItem(KEY_ADMIN, pwd); } catch (e) {}
      state.admin.pwdOpen = false;
      state.admin.pwdError = '';
      toast('管理口令已修改');
      renderAdmin();
    }).catch(function (err) {
      state.admin.pwdError = '网络异常：' + (err && err.message ? err.message : '修改失败');
      renderAdmin();
    });
  }

  function toggleAdmin() {
    if (state.view === 'admin') {
      state.view = 'feed';
      state.admin.pwdOpen = false;
      state.admin.pwdError = '';
      renderAdmin();
      loadFeed(true);
      return;
    }
    state.view = 'admin';
    state.admin.error = '';
    state.admin.data = null;
    renderAdmin();
    if (state.admin.token) loadAdmin();
  }

  function startRecording() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast('当前浏览器不支持录音，请改用系统录音或换浏览器');
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      try {
        var options = {};
        var preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
        for (var i = 0; i < preferred.length; i++) {
          if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(preferred[i])) { options.mimeType = preferred[i]; break; }
        }
        var rec = options.mimeType ? new MediaRecorder(stream, options) : new MediaRecorder(stream);
        var chunks = [];
        state.pending.chunks = chunks;
        rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
        rec.onstop = function () {
          if (state.pending.timerId) { clearInterval(state.pending.timerId); state.pending.timerId = null; }
          try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
          var type = (rec.mimeType || 'audio/webm').split(';')[0];
          var blob = new Blob(chunks, { type: type });
          state.pending.recorder = null;
          state.pending.recording = false;
          state.pending.stream = null;
          if (!blob.size) { toast('没有录到声音，请重试'); updateAudioRow(); return; }
          if (blob.size > 12 * 1024 * 1024) { toast('语音不能超过 12MB'); updateAudioRow(); return; }
          if (state.pending.audioUrl) { try { URL.revokeObjectURL(state.pending.audioUrl); } catch (e) {} }
          state.pending.audioBlob = blob;
          state.pending.audioUrl = URL.createObjectURL(blob);
          state.pending.audioName = 'voice.' + audioExt(type);
          updateAudioRow();
        };
        state.pending.recorder = rec;
        state.pending.stream = stream;
        state.pending.recording = true;
        state.pending.audioSec = 0;
        rec.start(250);
        state.pending.timerId = setInterval(function () {
          state.pending.audioSec += 1;
          if (state.pending.audioSec > 180) { stopRecording(); return; }
          if (state.pending.recorder === rec) updateAudioRow();
        }, 1000);
        updateAudioRow();
      } catch (err) {
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        toast('无法开始录音：' + (err && err.message ? err.message : '录音不可用'));
      }
    }).catch(function (err) {
      var msg = '无法使用麦克风';
      if (err && err.name === 'NotAllowedError') msg = '麦克风权限被拒绝，请在地址栏允许麦克风后重试';
      else if (err && err.name === 'NotFoundError') msg = '没有找到可用的麦克风';
      toast(msg);
    });
  }

  function stopRecording() {
    var rec = state.pending.recorder;
    if (rec && rec.state !== 'inactive') { try { rec.stop(); } catch (e) {} }
    if (state.pending.timerId) { clearInterval(state.pending.timerId); state.pending.timerId = null; }
  }

  function toggleRecording() {
    if (state.pending.recording) stopRecording(); else startRecording();
  }

  function clearPendingUploads() {
    state.pending.images.forEach(function (it) { try { URL.revokeObjectURL(it.url); } catch (e) {} });
    state.pending.images = [];
    if (state.pending.audioUrl) { try { URL.revokeObjectURL(state.pending.audioUrl); } catch (e) {} }
    state.pending.audioBlob = null;
    state.pending.audioUrl = '';
    state.pending.audioName = '';
    state.pending.audioSec = 0;
  }

  function submitPost() {
    var nickEl = document.getElementById('talkNick');
    var contentEl = document.getElementById('talkContent');
    var nickname = (nickEl && nickEl.value || '').trim();
    var title = '';
    var content = (contentEl && contentEl.value || '').trim();
    if (!nickname) { toast('请先填写昵称'); if (nickEl) nickEl.focus(); return; }
    if (nickname.length > 20) nickname = nickname.slice(0, 20);
    var hasAudio = !!state.pending.audioBlob;
    if (!content && !hasAudio) { toast('请写下内容或录制语音再发布'); if (contentEl) contentEl.focus(); return; }
    if (!content && hasAudio) content = '语音留言';
    saveNick(nickname);
    var btn = document.getElementById('talkSubmit');
    var voiceBtn = document.getElementById('talkVoiceSend');
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    btn.textContent = '上传中…';
    if (voiceBtn) { voiceBtn.disabled = true; voiceBtn.textContent = '上传中…'; }
    var images = [];
    var audioUrl = '';
    var chain = Promise.resolve();
    state.pending.images.forEach(function (it) {
      chain = chain.then(function () {
        var fd = new FormData();
        fd.append('kind', 'image');
        fd.append('file', it.blob, 'image.jpg');
        return api('/api/upload', { method: 'POST', form: fd }).then(function (res) {
          if (!res.ok) throw new Error(res.error || '图片上传失败');
          images.push(res.url);
        });
      });
    });
    if (state.pending.audioBlob) {
      chain = chain.then(function () {
        var fd = new FormData();
        fd.append('kind', 'audio');
        fd.append('file', state.pending.audioBlob, state.pending.audioName || ('voice.' + audioExt(state.pending.audioBlob.type)));
        return api('/api/upload', { method: 'POST', form: fd }).then(function (res) {
          if (!res.ok) throw new Error(res.error || '语音上传失败');
          audioUrl = res.url;
        });
      });
    }
    chain.then(function () {
      var payload = {
        client_id: getClientId(),
        nickname: nickname,
        title: title,
        content: content,
        tags: state.pending.tags.slice(),
        images: images,
        audio_url: audioUrl
      };
      if (state.composePoem.id) {
        payload.poem_id = state.composePoem.id;
        payload.poem_title = state.composePoem.title;
      }
      return api('/api/posts', { method: 'POST', json: payload });
    }).then(function (res) {
      btn.disabled = false;
      btn.textContent = '发布';
      if (voiceBtn) { voiceBtn.disabled = false; voiceBtn.textContent = '发送语音'; }
      if (!res.ok) { toast(res.error || '发布失败'); return; }
      toast(res.message || (res.status === 'pending' ? '已提交，审核后展示' : '已发布'));
      if (contentEl) contentEl.value = '';
      clearPendingUploads();
      state.pending.tags = [];
      renderComposeTags();
      updatePreviews();
      updateAudioRow();
      refreshFeed(false);
    }).catch(function (err) {
      btn.disabled = false;
      btn.textContent = '发布';
      if (voiceBtn) { voiceBtn.disabled = false; voiceBtn.textContent = '发送语音'; }
      toast(err && err.message ? err.message : '发布失败');
    });
  }

  function showReportBox(type, id) {
    state.report.type = type;
    state.report.id = Number(id);
    var box = document.getElementById('talkReportBox');
    var input = document.getElementById('talkReportReason');
    if (box) box.hidden = false;
    if (input) { input.value = ''; setTimeout(function () { input.focus(); }, 30); }
  }

  function hideReportBox() {
    var box = document.getElementById('talkReportBox');
    if (box) box.hidden = true;
    state.report = { type: '', id: 0 };
  }

  function sendReport() {
    var input = document.getElementById('talkReportReason');
    var reason = (input && input.value || '').trim();
    if (!reason) { toast('请填写举报原因'); if (input) input.focus(); return; }
    if (!state.report.id) return;
    api('/api/reports', {
      method: 'POST',
      json: { client_id: getClientId(), target_type: state.report.type, target_id: state.report.id, reason: reason }
    }).then(function (res) {
      if (!res.ok) { toast(res.error || '提交失败'); return; }
      toast(res.message || '已收到举报');
      hideReportBox();
    }).catch(function (err) { toast('网络异常：' + (err && err.message ? err.message : '提交失败')); });
  }

  function openLightbox(url) {
    state.lightbox = url || '';
    var box = document.getElementById('talkLightbox');
    var img = document.getElementById('talkLightboxImg');
    if (!box || !img) return;
    img.src = url;
    box.hidden = false;
  }

  function closeLightbox() {
    state.lightbox = '';
    var box = document.getElementById('talkLightbox');
    if (box) box.hidden = true;
  }

  function cleanupRecording() {
    if (state.pending.timerId) { clearInterval(state.pending.timerId); state.pending.timerId = null; }
    var rec = state.pending.recorder;
    if (rec) {
      rec.onstop = null;
      if (rec.state !== 'inactive') { try { rec.stop(); } catch (e) {} }
    }
    if (state.pending.stream) {
      try { state.pending.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    }
    state.pending.recorder = null;
    state.pending.stream = null;
    state.pending.recording = false;
  }

  function closeModal() {
    var modal = document.getElementById('talkModal');
    if (!modal) return;
    cleanupRecording();
    state.pending.images.forEach(function (it) { try { URL.revokeObjectURL(it.url); } catch (e) {} });
    if (state.pending.audioUrl) { try { URL.revokeObjectURL(state.pending.audioUrl); } catch (e) {} }
    state.pending = newPending();
    if (state.lightbox) closeLightbox();
    hideReportBox();
    state.open = false;
    state.feedToken += 1;
    modal.hidden = true;
    modal.innerHTML = '';
    state.items = [];
    state.total = 0;
    state.offset = 0;
    state.hasMore = false;
    state.loading = false;
    state.admin.data = null;
    state.admin.replyOpen = 0;
    state.admin.error = '';
    var anyOpen = false;
    $$('.modal-root').forEach(function (m) { if (!m.hidden) anyOpen = true; });
    if (!anyOpen) document.body.classList.remove('modal-open');
  }

  function onModalClick(e) {
    var t = e.target;
    if (t.closest('[data-talk-close]')) { closeModal(); return; }
    if (t.closest('[data-talk-lightbox-close]')) { closeLightbox(); return; }
    if (t.closest('[data-talk-report-cancel]')) { hideReportBox(); return; }
    if (t.closest('#talkReportSend')) { sendReport(); return; }
    if (t.closest('#talkAdminBtn')) { toggleAdmin(); return; }
    if (t.closest('#talkRefreshBtn')) { if (state.view === 'admin') loadAdmin(); else loadFeed(true); return; }
    if (t.closest('#talkBackFeedBtn')) { state.view = 'feed'; renderAdmin(); loadFeed(true); return; }
    if (t.closest('#adminReloadBtn')) { loadAdmin(); return; }
    if (t.closest('#adminPwdBtn')) {
      state.admin.pwdOpen = !state.admin.pwdOpen;
      state.admin.pwdError = '';
      renderAdmin();
      var np = document.getElementById('adminNewPwd');
      if (np) np.focus();
      return;
    }
    if (t.closest('#adminPwdCancelBtn')) { state.admin.pwdOpen = false; state.admin.pwdError = ''; renderAdmin(); return; }
    if (t.closest('#adminPwdSaveBtn')) { saveAdminPassword(); return; }
    if (t.closest('#adminLoginBtn')) {
      var ti = document.getElementById('adminTokenInput');
      var token = (ti && ti.value || '').trim();
      if (!token) { state.admin.error = '请输入管理口令'; renderAdmin(); return; }
      state.admin.token = token;
      try { sessionStorage.setItem(KEY_ADMIN, token); } catch (e) {}
      state.admin.error = '';
      loadAdmin();
      return;
    }
    if (t.closest('#adminLogoutBtn')) {
      state.admin.token = '';
      try { sessionStorage.removeItem(KEY_ADMIN); } catch (e) {}
      state.admin.data = null;
      state.admin.replyOpen = 0;
      state.admin.pwdOpen = false;
      state.admin.pwdError = '';
      renderAdmin();
      return;
    }
    var tab = t.closest('[data-admin-tab]');
    if (tab) { state.admin.tab = tab.getAttribute('data-admin-tab'); state.admin.replyOpen = 0; renderAdmin(); return; }
    var adminBtn = t.closest('[data-admin-action]');
    if (adminBtn) { handleAdminAction(adminBtn); return; }
    var replyOpen = t.closest('[data-admin-reply-open]');
    if (replyOpen) {
      var rid = Number(replyOpen.getAttribute('data-admin-reply-open'));
      state.admin.replyOpen = state.admin.replyOpen === rid ? 0 : rid;
      renderAdmin();
      var ri = document.getElementById('adminReplyInput');
      if (ri) ri.focus();
      return;
    }
    var replySend = t.closest('[data-admin-reply-send]');
    if (replySend) { sendAdminReply(replySend.getAttribute('data-admin-reply-send')); return; }
    if (t.closest('[data-admin-reply-cancel]')) { state.admin.replyOpen = 0; renderAdmin(); return; }
    if (t.closest('#talkPoemClearBtn')) { state.poemFilter = { id: '', title: '' }; state.scope = 'all'; updateTabs(); loadFeed(true); return; }
    if (t.closest('#talkComposePoemClear')) { state.composePoem = { id: '', title: '' }; updateTabs(); return; }
    var scopeBtn = t.closest('[data-talk-scope]');
    if (scopeBtn) {
      state.scope = scopeBtn.getAttribute('data-talk-scope');
      state.poemFilter = { id: '', title: '' };
      updateTabs();
      loadFeed(true);
      return;
    }
    var sortBtn = t.closest('[data-talk-sort]');
    if (sortBtn) { state.sort = sortBtn.getAttribute('data-talk-sort'); updateTabs(); loadFeed(true); return; }
    var composeTag = t.closest('[data-compose-tag]');
    if (composeTag) {
      var ct = composeTag.getAttribute('data-compose-tag');
      var idx = state.pending.tags.indexOf(ct);
      if (idx >= 0) state.pending.tags.splice(idx, 1);
      else if (state.pending.tags.length >= 3) toast('最多选择 3 个话题');
      else state.pending.tags.push(ct);
      renderComposeTags();
      return;
    }
    var tagBtn = t.closest('[data-talk-tag]');
    if (tagBtn) { state.tag = tagBtn.getAttribute('data-talk-tag') || ''; updateTabs(); loadFeed(true); return; }
    var removeImg = t.closest('[data-talk-img-remove]');
    if (removeImg) {
      var ri2 = parseInt(removeImg.getAttribute('data-talk-img-remove'), 10);
      if (ri2 >= 0 && state.pending.images[ri2]) {
        try { URL.revokeObjectURL(state.pending.images[ri2].url); } catch (e) {}
        state.pending.images.splice(ri2, 1);
        updatePreviews();
      }
      return;
    }
    if (t.closest('#talkRecBtn') || t.closest('#talkRecStopBtn')) { toggleRecording(); return; }
    if (t.closest('#talkVoiceSend')) { submitPost(); return; }
    if (t.closest('#talkAudioDelete')) {
      if (state.pending.audioUrl) { try { URL.revokeObjectURL(state.pending.audioUrl); } catch (e) {} }
      state.pending.audioBlob = null; state.pending.audioUrl = ''; state.pending.audioName = ''; state.pending.audioSec = 0;
      updateAudioRow();
      return;
    }
    if (t.closest('#talkSubmit')) { submitPost(); return; }
    if (t.closest('#talkMoreBtn')) { loadFeed(false); return; }
    var likeBtn = t.closest('[data-talk-like]');
    if (likeBtn) { likePost(likeBtn.getAttribute('data-talk-like')); return; }
    var favBtn = t.closest('[data-talk-fav]');
    if (favBtn) { favPost(favBtn.getAttribute('data-talk-fav')); return; }
    var commentLike = t.closest('[data-comment-like]');
    if (commentLike) { likeComment(commentLike.getAttribute('data-comment-like'), commentLike.getAttribute('data-post-id')); return; }
    var commentSend = t.closest('[data-comment-send]');
    if (commentSend) { sendComment(commentSend.getAttribute('data-comment-send')); return; }
    var toggle = t.closest('[data-talk-comments-toggle]');
    if (toggle) { toggleComments(toggle.getAttribute('data-talk-comments-toggle')); return; }
    var poemLink = t.closest('[data-talk-poem]');
    if (poemLink) {
      state.poemFilter = { id: poemLink.getAttribute('data-talk-poem'), title: poemLink.getAttribute('data-talk-poem-title') || '' };
      state.scope = 'poem';
      updateTabs();
      loadFeed(true);
      var body = document.getElementById('talkBody');
      if (body) body.scrollTop = 0;
      return;
    }
    var imgBtn = t.closest('[data-talk-img]');
    if (imgBtn) { openLightbox(imgBtn.getAttribute('data-talk-img')); return; }
    var reportBtn = t.closest('[data-talk-report]');
    if (reportBtn) { showReportBox(reportBtn.getAttribute('data-report-type') || 'post', reportBtn.getAttribute('data-talk-report')); return; }
  }

  function onModalChange(e) {
    if (e.target && e.target.id === 'talkImageInput') {
      var files = Array.prototype.slice.call(e.target.files || []);
      e.target.value = '';
      if (!files.length) return;
      var remain = MAX_IMAGES - state.pending.images.length;
      if (remain <= 0) { toast('最多上传 ' + MAX_IMAGES + ' 张图片'); return; }
      if (files.length > remain) { toast('最多上传 ' + MAX_IMAGES + ' 张图片，只保留前 ' + remain + ' 张'); files = files.slice(0, remain); }
      var pendingRef = state.pending;
      Promise.all(files.map(function (f) {
        return compressImage(f).then(function (blob) {
          return { blob: blob, url: URL.createObjectURL(blob) };
        }).catch(function (err) {
          toast(err.message || '图片处理失败');
          return null;
        });
      })).then(function (results) {
        if (!state.open || state.pending !== pendingRef) {
          results.forEach(function (r) { if (r) { try { URL.revokeObjectURL(r.url); } catch (e) {} } });
          return;
        }
        results.forEach(function (r) { if (r) state.pending.images.push(r); });
        updatePreviews();
      });
    }
  }

  var bound = false;
  function bindOnce() {
    if (bound) return;
    var modal = document.getElementById('talkModal');
    if (!modal) return;
    modal.addEventListener('click', onModalClick);
    modal.addEventListener('change', onModalChange);
    modal.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || !e.target) return;
      if (e.target.id === 'adminNewPwd2') { e.preventDefault(); saveAdminPassword(); }
    });
    modal.addEventListener('error', function (e) {
      var el = e && e.target;
      if (!el || !el.getAttribute) return;
      var fb = el.getAttribute('data-fallback');
      if (fb && !el.__talkFb) {
        el.__talkFb = true;
        el.setAttribute('src', fb);
      }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !state.open) return;
      if (state.lightbox) { closeLightbox(); e.stopPropagation(); return; }
      if (state.report.id) { hideReportBox(); e.stopPropagation(); return; }
      closeModal();
      e.stopPropagation();
    }, true);
    bound = true;
  }

  function open(opts) {
    opts = opts || {};
    bindOnce();
    var modal = document.getElementById('talkModal');
    if (!modal) { toast('交流区容器缺失'); return; }
    state.poemFilter = { id: '', title: '' };
    state.composePoem = { id: '', title: '' };
    if (opts.poemId) {
      var pid = String(opts.poemId);
      var ptitle = String(opts.poemTitle || '');
      state.poemFilter = { id: pid, title: ptitle };
      state.composePoem = { id: pid, title: ptitle };
      state.scope = 'poem';
    } else {
      state.scope = 'all';
    }
    state.sort = 'latest';
    state.tag = '';
    state.offset = 0;
    state.items = [];
    state.total = 0;
    state.hasMore = false;
    state.loading = false;
    state.view = 'feed';
    state.expanded = {};
    state.comments = {};
    state.pending = newPending();
    state.report = { type: '', id: 0 };
    state.lightbox = '';
    state.admin.tab = 'pending';
    state.admin.replyOpen = 0;
    state.admin.error = '';
    state.admin.pwdOpen = false;
    state.admin.pwdError = '';
    state.admin.data = null;
    modal.innerHTML = shellHtml();
    modal.hidden = false;
    state.open = true;
    document.body.classList.add('modal-open');
    updateTabs();
    renderComposeTags();
    updatePreviews();
    updateAudioRow();
    loadFeed(true);
  }

  window.BXTalk = { open: open, close: closeModal };
})();
