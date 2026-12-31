/* 冰雪诗词：安装到桌面提示（手机顶部 + 电脑页脚入口，独立轻量脚本） */
(function () {
  var tip = document.getElementById('bxInstallTip');
  if (!tip) return;
  var mainBtn = document.getElementById('bxInstallTipBtn');
  var textEl = document.getElementById('bxInstallTipText');
  var guide = document.getElementById('bxInstallTipGuide');
  var guideText = document.getElementById('bxInstallTipGuideText');
  var closeBtn = document.getElementById('bxInstallTipClose');
  var deskBtn = document.getElementById('bxInstallDeskBtn');
  var KEY = 'bx_install_tip_dismissed_v2';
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
  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function detectWebView() {
    var ua = navigator.userAgent || '';
    if (/MicroMessenger/i.test(ua)) return '微信';
    if (/\bQQ\/\d/i.test(ua)) return 'QQ';
    if (/Weibo/i.test(ua)) return '微博';
    if (/DingTalk/i.test(ua)) return '钉钉';
    if (/AlipayClient/i.test(ua)) return '支付宝';
    if (/baiduboxapp/i.test(ua)) return '百度';
    if (/BytedanceWebview|NewsArticle|Toutiao|Aweme/i.test(ua)) return '抖音';
    return '';
  }
  var webview = detectWebView();
  var ios = isIOS();

  function hide() {
    tip.hidden = true;
    if (mainBtn) mainBtn.hidden = true;
    if (guide) guide.hidden = true;
  }
  function showAction() {
    if (dismissed() || isStandalone() || webview || ios) return;
    hide();
    if (textEl) textEl.textContent = '安装冰雪诗词到桌面';
    if (mainBtn) mainBtn.hidden = false;
    tip.hidden = false;
  }
  function showGuide(text, force) {
    if (isStandalone()) return;
    if (!force && dismissed()) return;
    if (text && guideText) guideText.textContent = text;
    if (mainBtn) mainBtn.hidden = true;
    if (guide) guide.hidden = false;
    tip.hidden = false;
  }
  function mobileGuideText() {
    if (webview) return '您正在' + webview + '内浏览，请点右上角「···」或菜单 →「在浏览器打开」，再在浏览器菜单里添加到主屏幕。';
    if (ios) {
      var ua = navigator.userAgent || '';
      var safari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|QQBrowser|MQQBrowser/i.test(ua);
      return safari ? '点底部「分享」（方框↑），选「添加到主屏幕」' : '请用 Safari 打开：点底部「分享」→「添加到主屏幕」';
    }
    return '点浏览器菜单「⋮/≡」→「添加到主屏幕/安装应用」（Edge 在右下角；菜单隐藏时先滑到顶部）';
  }
  function desktopGuideText() {
    if (webview) return '请点右上角菜单「在浏览器打开」，再在浏览器里安装到桌面。';
    return '请点浏览器地址栏右侧的安装图标；如果没有，请打开浏览器菜单（右上角「⋮」或「…」）→「安装应用」或「安装冰雪诗词」。';
  }
  function updateDesktopEntry() {
    if (!deskBtn) return;
    deskBtn.hidden = isStandalone() || isMobile();
  }
  function refreshMobile() {
    if (!isMobile() || isStandalone()) { hide(); return; }
    if (webview || ios) { showGuide(mobileGuideText()); return; }
    if (deferredPrompt) showAction(); else showGuide(mobileGuideText());
  }

  updateDesktopEntry();
  refreshMobile();

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (!webview && !ios && isMobile()) showAction();
  });
  if (mainBtn) {
    mainBtn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      var p = deferredPrompt.prompt();
      deferredPrompt = null;
      hide();
      if (p && p.userChoice && p.userChoice.then) p.userChoice.then(function () {});
      else markDismissed();
    });
  }
  if (deskBtn) {
    deskBtn.addEventListener('click', function () {
      if (deferredPrompt) {
        var p = deferredPrompt.prompt();
        deferredPrompt = null;
        hide();
        if (p && p.userChoice && p.userChoice.then) p.userChoice.then(function () {});
      } else {
        showGuide(desktopGuideText(), true);
      }
    });
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', function () {
      if (isMobile()) markDismissed();
      hide();
    });
  }
  window.addEventListener('appinstalled', function () {
    markDismissed();
    hide();
    if (deskBtn) deskBtn.hidden = true;
  });
  window.addEventListener('resize', function () {
    updateDesktopEntry();
    refreshMobile();
  });
})();
