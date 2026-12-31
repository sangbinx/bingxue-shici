(function () {
  'use strict';

  var defaults = {
    originalOrigin: 'https://old.bingxue2026.com',
    editWorkerUrl: 'https://poem-edit.bingxue2026.com',
    aiWorkerUrl: 'https://poem.bingxue2026.com',
    r2Base: 'https://audio.bingxue2026.com',
    r2FallbackBase: 'https://pub-1f89bdd823e748d3b468bb1566f0c2a5.r2.dev',
    routes: {
      home: '/',
      youxuan: '/youxuan.html',
      poems: '/poems.html',
      player: '/player.html',
      study: 'https://study.bingxue2026.com/',
      poemPage: '/poem/{pid}.html',
      edit: '/?edit=1'
    },
    hooks: {
      openPoem: null,
      openFeature: null,
      openEditor: null,
      navigate: null,
      onDataLoaded: null
    }
  };

  var userCfg = window.BX_PROTO_CONFIG || {};
  var cfg = Object.assign({}, defaults, userCfg);
  cfg.routes = Object.assign({}, defaults.routes, userCfg.routes || {});
  cfg.hooks = Object.assign({}, defaults.hooks, userCfg.hooks || {});

  function abs(path) {
    if (!path) return cfg.originalOrigin.replace(/\/+$/, '') + '/';
    if (/^https?:\/\//i.test(path)) return path;
    return cfg.originalOrigin.replace(/\/+$/, '') + '/' + String(path).replace(/^\/+/, '');
  }

  function fillRoute(name, params) {
    var r = cfg.routes[name];
    if (!r) return null;
    var s = String(r);
    if (params) {
      Object.keys(params).forEach(function (k) {
        s = s.replace('{' + k + '}', encodeURIComponent(String(params[k])));
      });
    }
    return abs(s);
  }

  function openUrl(url, opts) {
    opts = opts || {};
    if (typeof cfg.hooks.navigate === 'function') {
      var handled = cfg.hooks.navigate(url, opts);
      if (handled !== false) return true;
    }
    if (opts.sameTab) {
      window.location.href = url;
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    return true;
  }

  function editRequest(path, opts) {
    opts = opts || {};
    var headers = { 'Accept': 'application/json' };
    if (opts.token) headers['Authorization'] = 'Bearer ' + opts.token;
    var init = { method: opts.method || 'GET', headers: headers, cache: 'no-store' };
    if (opts.json !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.json);
    }
    var url = cfg.editWorkerUrl.replace(/\/+$/, '') + path;
    return fetch(url, init).then(function (res) {
      return res.text().then(function (txt) {
        var data = {};
        try { data = txt ? JSON.parse(txt) : {}; } catch (e) { data = { error: '服务器返回异常' }; }
        data._status = res.status;
        if (!res.ok) { data.ok = false; if (!data.error) data.error = '请求失败（' + res.status + '）'; }
        return data;
      });
    });
  }

  function r2Bases() {
    return [cfg.r2Base, cfg.r2FallbackBase].map(function (b) {
      return String(b || '').replace(/\/+$/, '');
    }).filter(function (b, i, arr) { return b && arr.indexOf(b) === i; });
  }

  var Bridge = {
    version: '1.3.0',
    editTokenKey: 'bx_poem_edit_token_v1',
    config: cfg,
    urlFor: function (name, params) {
      return fillRoute(name, params);
    },
    openUrl: openUrl,
    openFeature: function (name, opts) {
      opts = opts || {};
      var url = fillRoute(name, opts.params);
      if (!url) return false;
      if (name === 'edit' && typeof cfg.hooks.openEditor === 'function') {
        return cfg.hooks.openEditor(opts.pid || null, url);
      }
      if (typeof cfg.hooks.openFeature === 'function') {
        var res = cfg.hooks.openFeature(name, url, opts);
        if (res !== false) return true;
      }
      return openUrl(url, opts);
    },
    openPoem: function (pid, opts) {
      var id = String(pid);
      if (typeof cfg.hooks.openPoem === 'function') {
        var res = cfg.hooks.openPoem(id, opts || {});
        if (res !== false) return true;
      }
      return openUrl(fillRoute('poemPage', { pid: id }), opts || {});
    },
    openEdit: function (pid, opts) {
      var id = pid ? String(pid) : '';
      if (typeof cfg.hooks.openEditor === 'function') {
        return cfg.hooks.openEditor(id || null, abs('/?edit=' + (id ? encodeURIComponent(id) : '1')));
      }
      var url = abs('/?edit=' + (id ? encodeURIComponent(id) : '1'));
      return openUrl(url, opts || {});
    },
    audioUrls: function (pid) {
      var id = encodeURIComponent(String(pid));
      var bases = r2Bases();
      var paths = ['/recite_user/' + id + '_poem.mp3', '/recite/' + id + '_poem.mp3'];
      var out = [];
      bases.forEach(function (base) {
        paths.forEach(function (p) { out.push(base + p); });
      });
      return out;
    },
    analysisUrls: function (pid) {
      var id = encodeURIComponent(String(pid));
      return r2Bases().map(function (base) {
        return base + '/recite/' + id + '_analysis.txt';
      });
    },
    analysisAudioUrls: function (pid) {
      var id = encodeURIComponent(String(pid));
      return r2Bases().map(function (base) {
        return base + '/recite/' + id + '_analysis.mp3';
      });
    },
    fetchAnalysis: function (pid, timeoutMs) {
      var urls = Bridge.analysisUrls(pid);
      var perTry = timeoutMs || 6000;
      var idx = 0;
      function attempt() {
        if (idx >= urls.length) return Promise.reject(new Error('no-analysis'));
        var url = urls[idx++];
        var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, perTry) : null;
        return fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
          .then(function (res) {
            if (timer) clearTimeout(timer);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
          })
          .then(function (text) {
            var clean = String(text || '').replace(/\r\n?/g, '\n').trim();
            if (!clean) throw new Error('empty-analysis');
            return clean;
          })
          .catch(function () {
            if (timer) clearTimeout(timer);
            return attempt();
          });
      }
      return attempt();
    },
    fetchCloudEdits: function (timeoutMs) {
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || 4000) : null;
      var url = cfg.editWorkerUrl.replace(/\/+$/, '') + '/';
      return fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          if (timer) clearTimeout(timer);
          return Array.isArray(data && data.edits) ? data.edits : [];
        })
        .catch(function (err) {
          if (timer) clearTimeout(timer);
          throw err;
        });
    },
    editAuth: function (password) {
      return editRequest('/auth', { token: String(password || '').trim() });
    },
    saveCloudEdit: function (pid, edited, token) {
      return editRequest('/edit', {
        method: 'POST',
        token: token,
        json: { poem_id: String(pid), edited_body: JSON.stringify(edited || {}) }
      });
    },
    changeEditPassword: function (token, newPassword) {
      return editRequest('/change-password', {
        method: 'POST',
        token: token,
        json: { new_password: String(newPassword || '') }
      });
    }
  };

  window.BXBridge = Bridge;
})();
