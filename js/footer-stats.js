(function () {
  'use strict';

  // ===== 1. 名言：读取 data/quotes.json 并随机展示 =====
  function renderQuote() {
    var textEl = document.getElementById('footerQuoteText');
    var authorEl = document.getElementById('footerQuoteAuthor');
    if (!textEl) return;

    var root = (window.Site && window.Site.root) ? window.Site.root : '';

    fetch(root + 'data/quotes.json', { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('名言数据加载失败');
        return res.json();
      })
      .then(function (data) {
        var list = (data && data.quotes) || [];
        if (!list.length) {
          textEl.textContent = '静以修身，俭以养德。';
          authorEl.textContent = '—— 诸葛亮';
          return;
        }
        var q = list[Math.floor(Math.random() * list.length)];
        textEl.textContent = q.text || '';
        authorEl.textContent = q.author ? '—— ' + q.author : '';
      })
      .catch(function () {
        textEl.textContent = '静以修身，俭以养德。';
        authorEl.textContent = '—— 诸葛亮';
      });
  }

  // ===== 2. 建站天数 =====
  // 把这里改成你的实际建站日期（YYYY-MM-DD）
  var SITE_START = new Date('2024-01-01T00:00:00');

  function renderDays() {
    var el = document.getElementById('siteDays');
    if (!el) return;
    var diff = Date.now() - SITE_START.getTime();
    var days = Math.floor(diff / (1000 * 60 * 60 * 24));
    el.textContent = days >= 0 ? days : 0;
  }

  // ===== 3. 上次更新时间：从 post/posts.json 读取 lastUpdated =====
  function renderLastUpdate() {
    var el = document.getElementById('lastUpdate');
    if (!el) return;

    var root = (window.Site && window.Site.root) ? window.Site.root : '';

    fetch(root + 'post/posts.json', { cache: 'no-cache' })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (data && data.lastUpdated) {
          el.textContent = data.lastUpdated;
        } else {
          el.textContent = '暂无记录';
        }
      })
      .catch(function () {
        el.textContent = '暂无记录';
      });
  }

  function init() {
    renderQuote();
    renderDays();
    renderLastUpdate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();