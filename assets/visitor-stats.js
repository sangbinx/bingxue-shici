/* 访客统计：沿用 visitor.bingxue2026.com Worker 接口（与旧首页同源计数） */
(function () {
  var WORKER_URL = 'https://visitor.bingxue2026.com';
  function getSource() {
    var search = window.location.search || '';
    if (search.indexOf('from=share') !== -1) return 'share';
    var ref = document.referrer || '';
    if (ref.indexOf('baidu.com') !== -1) return 'baidu';
    if (ref.indexOf('toutiao.com') !== -1) return 'toutiao';
    if (ref.indexOf('so.com') !== -1) return '360';
    if (ref.indexOf('sogou.com') !== -1) return 'sogou';
    return 'direct';
  }
  function reportVisit() {
    try {
      return fetch(WORKER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: getSource() })
      }).catch(function () {});
    } catch (e) {
      return Promise.resolve();
    }
  }
  function loadStats() {
    fetch(WORKER_URL).then(function (response) {
      return response.json();
    }).then(function (data) {
      var todayElem = document.getElementById('todayVisitorCount');
      var totalElem = document.getElementById('totalVisitorCount');
      if (todayElem) todayElem.textContent = data.today_visitors || 0;
      if (totalElem) totalElem.textContent = data.total_visitors || 0;
    }).catch(function () {});
  }
  var host = location.hostname;
  var isProd = location.protocol === 'https:' && (host === 'bingxue2026.com' || host === 'www.bingxue2026.com');
  if (isProd) {
    reportVisit().then(function () {
      setTimeout(loadStats, 1000);
    });
  } else {
    // 预览/本地测试只读取展示，不增加正式访客计数
    loadStats();
  }
})();