/* 冰雪诗词：手机端安装/添加到主屏幕提示（仅首页，独立轻量脚本） */
(function () {
  var tip = document.getElementById('bxInstallTip');
  if (!tip) return;
  var textEl = document.getElementById('bxInstallTipText');
  var btn = document.getElementById('bxInstallTipBtn');
  var closeBtn = document.getElementById('bxInstallTipClose');
  var KEY = 'bx_install_tip_dismissed_v1';
  var deferredPrompt = null;
  function isMobile() {
    return window.matchMedia ? window.matchMedia('(max-width: 720px)').matches : window.innerWidth <= 720;
  }
  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function dismissed() {
    try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function markDismissed() {
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
  }
  function hide() { tip.hidden = true; }
  function show(text, withBtn) {
    if (dismissed() || isStandalone() || !isMobile()) return;
    if (text && textEl) textEl.textContent = text;
    if (btn) btn.hidden = !withBtn;
    tip.hidden = false;
  }
  function detectWebView() {
    var ua = navigator.userAgent || '';
    if (/MicroMessenger/i.test(ua)) return '微信';
    if (/baiduboxapp/i.test(ua)) return '百度';
    if (/BytedanceWebview|NewsArticle|Toutiao/i.test(ua)) return '今日头条';
    return '';
  }
  var webview = detectWebView();
  if (webview) {
    show('您正在' + webview + '内浏览，请点右上角「在浏览器打开」，再点击「添加到主屏幕」即可安装。', false);
  } else {
    var ua = navigator.userAgent || '';
    var ios = /iPhone|iPad|iPod/i.test(ua);
    var safari = ios && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|QQBrowser|MQQBrowser/i.test(ua);
    if (safari) show('📱 添加到主屏幕：点击底部「分享」按钮，选择「添加到主屏幕」即可安装。', false);
    else show('📱 点击这里安装冰雪诗词到桌面', false);
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    show('📱 点击这里安装冰雪诗词到桌面', true);
  });
  if (btn) {
    btn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      var p = deferredPrompt.prompt();
      deferredPrompt = null;
      hide();
      if (p && p.userChoice) p.userChoice.then(function () {});
      else markDismissed();
    });
  }
  if (closeBtn) closeBtn.addEventListener('click', function () { markDismissed(); hide(); });
  window.addEventListener('appinstalled', function () { markDismissed(); hide(); });
  window.addEventListener('resize', function () { if (!isMobile()) hide(); });
  if (isStandalone()) hide();
})();
