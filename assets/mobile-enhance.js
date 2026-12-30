/* ============================================================
   冰雪诗词 · 唐风宋雨｜手机适配增强 + 右下角常驻返回顶部按钮
   纯原生 JS，无外部依赖；所有页面均可安全加载
   ============================================================ */
(function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function isMobile() { return window.matchMedia && window.matchMedia('(max-width: 720px)').matches; }

  /* ---------- 1. 常驻右下角返回顶部按钮（手机 + 电脑始终显示） ---------- */
  function initBackToTop() {
    if ($('#tfBackToTop')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'tfBackToTop';
    btn.setAttribute('aria-label', '返回顶部');
    btn.title = '返回顶部';
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M12 4l-7.5 8h4.5v8h6v-8h4.5L12 4z"/>' +
      '</svg><span class="tf-btt-label">返回顶部</span>';
    document.body.appendChild(btn);

    btn.addEventListener('click', function () {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      } catch (e) {
        window.scrollTo(0, 0);
      }
      setTimeout(function () { window.scrollTo(0, 0); }, 420);
    });

    // 播放器出现时抬高按钮，避免遮挡
    function syncPlayer() {
      var bar = $('#playerBar');
      var has = !!(bar && !bar.hidden && getComputedStyle(bar).display !== 'none');
      document.body.classList.toggle('has-player', has);
    }
    syncPlayer();
    var bar = $('#playerBar');
    if (bar && window.MutationObserver) {
      new MutationObserver(syncPlayer).observe(bar, { attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
    }
    window.addEventListener('load', syncPlayer);
  }

  /* ---------- 2. 手机端横向快捷胶囊条（仅首页） ---------- */
  function initMobileQuickbar() {
    if (!$('#calendar') || !$('#fun') || $('.tf-mobile-quickbar')) return;
    var links = [
      ['#today', '往日今朝'], ['#calendar', '创作日历'], ['#crossyears', '跨年对照'],
      ['#solar', '节气节日'], ['#compare', '对照品读'], ['#fun', '趣味互动'],
      ['#library', '诗词总览'], ['#picks', '诗词优选'], ['#themes', '主题诗词'],
      ['#services', '诗词探索'], ['#challenge', '挑战答题']
    ];
    var actions = [['talk', '诗词交流'], ['original', '原站入口']];
    var bar = document.createElement('nav');
    bar.className = 'tf-mobile-quickbar';
    bar.setAttribute('aria-label', '手机快捷跳转');
    bar.innerHTML = links.map(function (it) {
      return '<a href="' + it[0] + '">' + it[1] + '</a>';
    }).join('') + actions.map(function (it) {
      return '<button type="button" class="tf-quick-action" data-quick-action="' + it[0] + '">' + it[1] + '</button>';
    }).join('');
    var header = $('#siteHeader');
    if (header && header.parentNode) header.parentNode.insertBefore(bar, header.nextSibling);
    else document.body.insertBefore(bar, document.body.firstChild);

    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-quick-action]');
      if (!btn) return;
      var act = btn.getAttribute('data-quick-action');
      var target = document.getElementById(act === 'talk' ? 'headerTalkBtn' : 'headerOriginalBtn');
      if (target) target.click();
    });
    var chips = Array.prototype.slice.call(bar.querySelectorAll('a'));
    var ticking = false;
    function updateActive() {
      ticking = false;
      var y = window.scrollY + 140;
      var active = null;
      links.forEach(function (it) {
        var el = $(it[0]);
        if (el && el.offsetTop <= y) active = it[0];
      });
      chips.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === active);
      });
    }
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateActive);
    }, { passive: true });
    updateActive();
  }

  /* ---------- 3. 手机端「创作日历」详情底部抽屉 ---------- */
  function initMobileCalendarSheet() {
    var grid = $('#tfCalGrid');
    var detail = $('#tfCalDetail');
    if (!grid || !detail || $('.tf-mobile-sheet')) return;

    var backdrop = document.createElement('div');
    backdrop.className = 'tf-mobile-sheet-backdrop';
    backdrop.hidden = true;
    document.body.appendChild(backdrop);

    var sheet = document.createElement('div');
    sheet.className = 'tf-mobile-sheet';
    sheet.id = 'tfCalSheet';
    sheet.hidden = true;
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', '当日诗词');
    sheet.innerHTML =
      '<div class="tf-mobile-sheet-bar"><span>当日诗词 · 往日今朝</span>' +
      '<button type="button" class="tf-mobile-sheet-close" aria-label="关闭">×</button></div>' +
      '<div class="tf-mobile-sheet-body"></div>';
    document.body.appendChild(sheet);

    var body = $('.tf-mobile-sheet-body', sheet);
    function close() {
      sheet.hidden = true;
      backdrop.hidden = true;
      document.body.classList.remove('tf-sheet-open');
    }
    function open() {
      if (!isMobile()) return;
      body.innerHTML = detail.innerHTML;
      sheet.hidden = false;
      backdrop.hidden = false;
      document.body.classList.add('tf-sheet-open');
      var closeBtn = $('.tf-mobile-sheet-close', sheet);
      if (closeBtn) closeBtn.focus();
    }
    $('.tf-mobile-sheet-close', sheet).addEventListener('click', close);
    backdrop.addEventListener('click', close);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !sheet.hidden) close();
    });

    // 点日历格子后由 tangfeng.js 渲染 #tfCalDetail，随后在手机上以抽屉呈现
    var pending = false;
    grid.addEventListener('click', function (e) {
      if (!e.target.closest('.tf-cal-day')) return;
      if (!isMobile()) return;
      pending = true;
      setTimeout(function () {
        if (pending) { pending = false; open(); }
      }, 120);
    }, true);
    window.addEventListener('resize', function () {
      if (!isMobile() && !sheet.hidden) close();
    });
  }

  function boot() {
    initBackToTop();
    initMobileQuickbar();
    initMobileCalendarSheet();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
