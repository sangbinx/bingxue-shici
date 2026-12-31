/* 挑战古诗词：合并学习中心小学/初中古诗词题库，每轮 10 题。独立模块，不影响主诗库逻辑。 */
(function () {
  'use strict';

  var QUIZ_SIZE = 10;
  var DATA_SCRIPT = 'data/poemQuiz.js';
  var DECK_KEY = 'bx_poem_quiz_deck_v1';
  var HISTORY_KEY = 'bx_poem_quiz_history_v1';
  var TTS_BASE = 'https://audio.bingxue2026.com/TTS/';
  var TTS_FALLBACK_BASE = 'https://pub-1f89bdd823e748d3b468bb1566f0c2a5.r2.dev/TTS/';
  var TTS_VOICE = 'edge-zh-CN-XiaoxiaoNeural';

  var state = {
    raw: null,
    questions: [],
    deck: [],
    round: [],
    idx: 0,
    score: 0,
    answers: [],
    answered: false,
    selected: -1,
    opts: [],
    loading: false,
    finished: false,
    totalHint: 0,
    best: null,
    openToken: 0
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function storeGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function storeSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function normalize(raw) {
    var qs = [];
    var list = (raw && Array.isArray(raw.q)) ? raw.q : [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (!Array.isArray(r) || r.length < 5) continue;
      var wrong = Array.isArray(r[3]) ? r[3].slice(0, 2) : [];
      if (!r[1] || !r[2] || wrong.length !== 2) continue;
      qs.push({ tag: String(r[0] || ''), prompt: String(r[1]), answer: String(r[2]), wrong: wrong.map(String), explain: String(r[4] || ''), uid: String(r[5] || ('q' + i)) });
    }
    return qs;
  }

  function loadDeck(n) {
    var raw = storeGet(DECK_KEY, []);
    var arr = Array.isArray(raw) ? raw.filter(function (x) { return Number.isInteger(x) && x >= 0 && x < n; }) : [];
    var seen = new Set();
    arr = arr.filter(function (x) { if (seen.has(x)) return false; seen.add(x); return true; });
    return arr;
  }

  function pickDiverse(cands, n) {
    var byTag = new Map();
    cands.forEach(function (i) {
      var t = state.questions[i].tag;
      if (!byTag.has(t)) byTag.set(t, []);
      byTag.get(t).push(i);
    });
    byTag.forEach(function (v) { shuffle(v); });
    var tags = shuffle(Array.from(byTag.keys()));
    var out = [];
    var guard = 0;
    while (out.length < n && guard++ < 5000) {
      var moved = false;
      for (var j = 0; j < tags.length; j++) {
        if (out.length >= n) break;
        var arr = byTag.get(tags[j]);
        if (arr && arr.length) { out.push(arr.shift()); moved = true; }
      }
      if (!moved) break;
    }
    return out.slice(0, n);
  }

  function drawRound() {
    var n = state.questions.length;
    var deck = loadDeck(n);
    if (deck.length < QUIZ_SIZE) {
      var rest = deck.slice();
      var restSet = new Set(rest);
      var all = [];
      for (var i = 0; i < n; i++) if (!restSet.has(i)) all.push(i);
      shuffle(all);
      deck = rest.concat(all);
    }
    var windowLen = Math.min(deck.length, Math.max(QUIZ_SIZE * 3, QUIZ_SIZE + 6));
    var picked = pickDiverse(deck.slice(0, windowLen), QUIZ_SIZE);
    if (picked.length < QUIZ_SIZE) {
      for (var k = 0; k < deck.length && picked.length < QUIZ_SIZE; k++) {
        if (picked.indexOf(deck[k]) < 0) picked.push(deck[k]);
      }
    }
    var pickedSet = new Set(picked);
    storeSet(DECK_KEY, deck.filter(function (x) { return !pickedSet.has(x); }));
    return picked;
  }

  function loadData() {
    if (window.BX_POEM_QUIZ && Array.isArray(window.BX_POEM_QUIZ.q)) return Promise.resolve(window.BX_POEM_QUIZ);
    if (state.loading) {
      return new Promise(function (resolve, reject) {
        var tries = 0;
        var timer = setInterval(function () {
          tries++;
          if (window.BX_POEM_QUIZ && Array.isArray(window.BX_POEM_QUIZ.q)) { clearInterval(timer); resolve(window.BX_POEM_QUIZ); }
          else if (tries > 300) { clearInterval(timer); reject(new Error('timeout')); }
        }, 50);
      });
    }
    state.loading = true;
    return new Promise(function (resolve, reject) {
      var old = document.getElementById('bxPoemQuizData');
      if (old) old.parentNode.removeChild(old);
      var s = document.createElement('script');
      s.id = 'bxPoemQuizData';
      s.src = DATA_SCRIPT;
      s.async = true;
      s.onload = function () {
        state.loading = false;
        if (window.BX_POEM_QUIZ && Array.isArray(window.BX_POEM_QUIZ.q)) resolve(window.BX_POEM_QUIZ);
        else reject(new Error('bad-data'));
      };
      s.onerror = function () { state.loading = false; reject(new Error('load-error')); };
      document.body.appendChild(s);
    });
  }

  function modalEl() { return $('#quizModal'); }
  function syncBody() {
    var any = Array.prototype.slice.call(document.querySelectorAll('.modal-root')).some(function (m) { return m && !m.hidden; });
    document.body.classList.toggle('modal-open', any);
  }
  function speechClean(t) {
    return String(t || '')
      .replace(/[_□]+/g, '，')
      .replace(/[“”"『』「」《》〈〉（）()\[\]【】]/g, ' ')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n+/g, '。')
      .trim();
  }
  function fnv1a64hex(str) {
    var bytes = new TextEncoder().encode(String(str));
    var h = 0xcbf29ce484222325n;
    var p = 0x100000001b3n;
    for (var i = 0; i < bytes.length; i++) {
      h ^= BigInt(bytes[i]);
      h = (h * p) & 0xffffffffffffffffn;
    }
    return h.toString(16).padStart(16, '0');
  }
  function ttsUrls(text, lang) {
    var clean = speechClean(text);
    var path = lang + '/' + fnv1a64hex(TTS_VOICE + '|' + lang + '|' + clean) + '.mp3';
    return [TTS_BASE + path, TTS_FALLBACK_BASE + path];
  }
  var tts = { token: 0, audio: null, playing: false };
  function updateSpeakBtn() {
    var b = document.getElementById('quizSpeakBtn');
    if (!b) return;
    b.classList.toggle('is-playing', tts.playing);
    b.textContent = tts.playing ? '⏹ 停止' : '🔊 读题';
  }
  function stopSpeech() {
    tts.token++;
    if (tts.audio) {
      try { tts.audio.onended = tts.audio.onerror = null; tts.audio.pause(); } catch (e) {}
      tts.audio = null;
    }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    tts.playing = false;
    updateSpeakBtn();
  }
  function speakText(text) {
    stopSpeech();
    var my = tts.token;
    var clean = speechClean(text);
    if (!clean) return;
    var lang = /[\u4e00-\u9fa5]/.test(text) ? 'zh' : 'en';
    var urls = ttsUrls(text, lang);
    var idx = 0;
    tts.playing = true;
    updateSpeakBtn();
    function finish() {
      if (my !== tts.token) return;
      tts.token++;
      tts.audio = null;
      tts.playing = false;
      updateSpeakBtn();
    }
    function fallback() {
      if (my !== tts.token) return;
      try {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { finish(); return; }
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(clean);
        u.lang = lang === 'en' ? 'en-US' : 'zh-CN';
        u.rate = 0.95;
        u.onend = finish;
        u.onerror = finish;
        window.speechSynthesis.speak(u);
      } catch (e) { finish(); }
    }
    function next() {
      if (my !== tts.token) return;
      if (idx >= urls.length) { fallback(); return; }
      var a = new Audio();
      tts.audio = a;
      var done = false;
      var fail = function () {
        if (done || my !== tts.token) return;
        done = true;
        try { a.onended = a.onerror = null; a.pause(); } catch (e) {}
        tts.audio = null;
        next();
      };
      a.onended = function () {
        if (done || my !== tts.token) return;
        done = true;
        tts.audio = null;
        finish();
      };
      a.onerror = fail;
      a.src = urls[idx++];
      var pr = a.play();
      if (pr && pr.catch) pr.catch(fail);
      setTimeout(function () { if (!done && my === tts.token && a.readyState < 2) fail(); }, 6000);
    }
    next();
  }
  function speakAnswer(ok, answer) {
    try {
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(ok ? '回答正确。' : '回答错误。正确答案是：' + answer);
      u.lang = 'zh-CN';
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function closeQuiz() {
    var modal = modalEl();
    if (!modal || modal.hidden) return;
    state.openToken += 1;
    stopSpeech();
    modal.hidden = true;
    modal.innerHTML = '';
    syncBody();
    if (location.hash === '#challenge' && history.replaceState) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }

  function headerHtml() {
    var q = state.round[state.idx];
    var total = state.questions.length ? state.questions.length : state.totalHint;
    var sub = (total ? '共 ' + total + ' 题' : '') + ' · 每轮 ' + QUIZ_SIZE + ' 题';
    var progress = '';
    if (state.round.length) {
      if (state.finished) {
        progress = '<div class="quiz-progress"><span class="quiz-progress-text">本轮完成</span>' +
          '<span class="quiz-bar"><i style="width:100%"></i></span></div>';
      } else {
        var num = Math.min(state.idx + 1, QUIZ_SIZE);
        var pct = Math.round(((state.idx + (state.answered ? 1 : 0)) / QUIZ_SIZE) * 100);
        progress = '<div class="quiz-progress"><span class="quiz-progress-text">第 ' + num + ' / ' + QUIZ_SIZE + ' 题</span>' +
          '<span class="quiz-bar"><i style="width:' + pct + '%"></i></span></div>';
      }
    }
    return '<div class="quiz-head"><div><div class="quiz-kicker">CHALLENGE · 古诗词</div>' +
      '<h2 class="quiz-title" id="quizTitle">挑战古诗词</h2>' +
      '<p class="quiz-sub">' + esc(sub) + '</p></div>' + progress +
      '<button type="button" class="modal-close" data-quiz-close aria-label="关闭">×</button></div>';
  }

  function renderLoading() {
    var modal = modalEl();
    if (!modal) return;
    modal.innerHTML = '<div class="modal-backdrop" data-quiz-close></div>' +
      '<div class="quiz-modal" role="dialog" aria-modal="true" aria-labelledby="quizTitle">' +
      headerHtml() +
      '<div class="quiz-body"><div class="quiz-loading"><strong>正在准备古诗词题目…</strong><span>每轮 ' + QUIZ_SIZE + ' 题。</span></div></div>' +
      '</div>';
  }

  function renderError() {
    var modal = modalEl();
    if (!modal) return;
    modal.innerHTML = '<div class="modal-backdrop" data-quiz-close></div>' +
      '<div class="quiz-modal" role="dialog" aria-modal="true" aria-labelledby="quizTitle">' +
      headerHtml() +
      '<div class="quiz-body"><div class="quiz-loading"><strong>题库加载失败</strong><span>请检查网络后再试一次。</span><div><button type="button" class="btn btn-primary" data-quiz-retry>重新加载</button></div></div></div>' +
      '</div>';
  }

  function currentQuestion() { return state.round[state.idx]; }

  function renderQuestion(autoSpeak) {
    var q = currentQuestion();
    var modal = modalEl();
    if (!q || !modal) return;
    stopSpeech();
    var meta = '<div class="quiz-meta-row"><span class="quiz-tag">' + esc(q.tag) + '</span>' +
      '<button type="button" class="quiz-tts-btn" id="quizSpeakBtn" data-quiz-speak>🔊 读题</button></div>';
    var body = '';
    if (state.answered) {
      var chosen = state.opts[state.selected];
      var ok = chosen === q.answer;
      body = meta +
        '<div class="quiz-prompt">' + esc(q.prompt) + '</div>' +
        '<div class="quiz-options">' + state.opts.map(function (opt, i) {
          var cls = 'quiz-option';
          if (opt === q.answer) cls += ' is-correct';
          else if (i === state.selected) cls += ' is-wrong';
          return '<button type="button" class="' + cls + '" disabled><span class="opt-mark">' + String.fromCharCode(65 + i) + '</span><span>' + esc(opt) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="quiz-explain' + (ok ? '' : ' is-bad') + '"><strong>' + (ok ? '回答正确' : '回答错误 · 正确答案：' + esc(q.answer)) + '</strong>' + esc(q.explain) + '</div>';
    } else {
      body = meta +
        '<div class="quiz-prompt">' + esc(q.prompt) + '</div>' +
        '<div class="quiz-options">' + state.opts.map(function (opt, i) {
          return '<button type="button" class="quiz-option" data-quiz-opt="' + i + '"><span class="opt-mark">' + String.fromCharCode(65 + i) + '</span><span>' + esc(opt) + '</span></button>';
        }).join('') + '</div>';
    }
    var isLast = state.idx >= state.round.length - 1;
    var foot = '<div class="quiz-foot"><span class="quiz-foot-note">' + (state.answered ? '已答 ' + (state.idx + 1) + ' / ' + QUIZ_SIZE : '选出你认为正确的一项') + '</span>' +
      '<div class="quiz-actions"><button type="button" class="btn btn-primary" id="quizNextBtn"' + (state.answered ? '' : ' disabled') + '>' +
      (isLast ? '查看成绩' : '下一题 →') + '</button></div></div>';
    modal.innerHTML = '<div class="modal-backdrop" data-quiz-close></div>' +
      '<div class="quiz-modal" role="dialog" aria-modal="true" aria-labelledby="quizTitle">' +
      headerHtml() + '<div class="quiz-body" id="quizBody">' + body + '</div>' + foot + '</div>';
    var qb = $('#quizBody');
    if (qb) qb.scrollTop = 0;
    if (autoSpeak) speakText(q.prompt);
  }

  function startRound() {
    state.round = drawRound().map(function (i) { return state.questions[i]; });
    state.idx = 0;
    state.score = 0;
    state.answers = [];
    state.answered = false;
    state.selected = -1;
    state.finished = false;
    prepareOptions();
    renderQuestion(true);
  }

  function prepareOptions() {
    var q = currentQuestion();
    if (!q) { state.opts = []; return; }
    state.opts = shuffle([q.answer].concat(q.wrong));
    state.answered = false;
    state.selected = -1;
  }

  function chooseOption(i) {
    if (state.answered) return;
    var q = currentQuestion();
    if (!q || i < 0 || i >= state.opts.length) return;
    var chosen = state.opts[i];
    var ok = chosen === q.answer;
    state.answered = true;
    state.selected = i;
    if (ok) state.score++;
    state.answers.push({ q: q, chosen: chosen, ok: ok });
  }

  function nextQuestion() {
    if (!state.answered) return;
    if (state.idx >= state.round.length - 1) { showResult(); return; }
    state.idx++;
    prepareOptions();
    renderQuestion(true);
  }

  function getBest() { return storeGet(HISTORY_KEY, null); }

  function showResult() {
    var modal = modalEl();
    if (!modal) return;
    stopSpeech();
    state.finished = true;
    var answered = state.answers.length;
    var score = state.score;
    var pct = answered ? score / answered : 0;
    var title = pct === 1 ? '满堂彩，全部答对！' : pct >= 0.8 ? '表现出色！' : pct >= 0.6 ? '不错，再巩固一下。' : '别灰心，多读多练就会更好。';
    var prev = getBest();
    var best = prev && prev.score >= score ? prev : { score: score, total: QUIZ_SIZE, date: new Date().toISOString().slice(0, 10) };
    if (!prev || score > prev.score) storeSet(HISTORY_KEY, best);
    var wrong = state.answers.filter(function (a) { return !a.ok; });
    var review = '';
    if (wrong.length) {
      review = '<div class="quiz-review"><h4>本轮错题（' + wrong.length + '）</h4>' + wrong.map(function (a) {
        return '<div class="quiz-review-item"><b>' + esc(a.q.prompt) + '</b><br>你的答案：' + esc(a.chosen) + '<br><span class="r-ans">正确答案：' + esc(a.q.answer) + '</span></div>';
      }).join('') + '</div>';
    }
    modal.innerHTML = '<div class="modal-backdrop" data-quiz-close></div>' +
      '<div class="quiz-modal" role="dialog" aria-modal="true" aria-labelledby="quizTitle">' +
      headerHtml() +
      '<div class="quiz-body"><div class="quiz-result">' +
      '<div class="quiz-score">' + score + '<small> / ' + QUIZ_SIZE + '</small></div>' +
      '<h3 class="quiz-result-title">' + esc(title) + '</h3>' +
      '<p class="quiz-result-desc">共 ' + QUIZ_SIZE + ' 题 · 答对 ' + score + ' 题 · 答错 ' + wrong.length + ' 题</p>' +
      '<div class="quiz-best">历史最好成绩：' + (best ? best.score + ' / ' + best.total : '—') + '</div>' +
      review +
      '</div></div>' +
      '<div class="quiz-foot"><span class="quiz-foot-note">每轮从古诗词题库随机抽 ' + QUIZ_SIZE + ' 题</span>' +
      '<div class="quiz-actions"><button type="button" class="btn btn-secondary" data-quiz-close>关闭</button><button type="button" class="btn btn-primary" data-quiz-again>再来一轮 ↻</button></div></div></div>';
  }

  function openQuiz() {
    var modal = modalEl();
    if (!modal) return;
    var token = ++state.openToken;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    if (state.questions.length) {
      startRound();
      return;
    }
    renderLoading();
    loadData().then(function (raw) {
      if (token !== state.openToken || modal.hidden) return;
      var qs = normalize(raw);
      if (!qs.length) throw new Error('empty');
      state.raw = raw;
      state.questions = qs;
      state.totalHint = qs.length;
      startRound();
    }).catch(function () {
      if (token !== state.openToken || modal.hidden) return;
      renderError();
    });
  }

  function bind() {
    document.addEventListener('click', function (e) {
      var link = e.target && e.target.closest ? e.target.closest('a[href="#challenge"]') : null;
      if (!link) return;
      e.preventDefault();
      openQuiz();
    });
    var modal = modalEl();
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target.closest('[data-quiz-close]')) { closeQuiz(); return; }
        if (e.target.closest('[data-quiz-retry]')) { openQuiz(); return; }
        if (e.target.closest('[data-quiz-again]')) { startRound(); return; }
        if (e.target.closest('#quizSpeakBtn')) {
          var curQ = currentQuestion();
          if (!curQ) return;
          if (tts.playing) stopSpeech(); else speakText(curQ.prompt);
          return;
        }
        var opt = e.target.closest('[data-quiz-opt]');
        if (opt) {
          chooseOption(Number(opt.getAttribute('data-quiz-opt')));
          renderQuestion();
          var answeredQ = currentQuestion();
          if (answeredQ && state.answered && state.selected >= 0) {
            speakAnswer(state.opts[state.selected] === answeredQ.answer, answeredQ.answer);
          }
          return;
        }
        if (e.target.closest('#quizNextBtn')) { nextQuestion(); }
      });
    }
    document.addEventListener('keydown', function (e) {
      var m = modalEl();
      if (e.key === 'Escape' && m && !m.hidden) closeQuiz();
    });
    if (location.hash === '#challenge') {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(openQuiz, 0); });
      else setTimeout(openQuiz, 0);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
