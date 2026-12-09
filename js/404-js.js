/* 翠林城 · 404 页面玩法：灯笼跟随照亮 + 点击放置火把 */
(function () {
  'use strict';

  var scene = document.getElementById('errScene');
  if (!scene) return;

  var lantern = scene.querySelector('.err-lantern');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 尊重系统“减少动态效果”设置：不启用光照玩法
  if (reduceMotion || !lantern) return;

  var MAX_TORCHES = 6;

  function moveLantern(clientX, clientY) {
    var rect = scene.getBoundingClientRect();
    lantern.style.transform = 'translate(' + (clientX - rect.left) + 'px,' + (clientY - rect.top) + 'px)';
    scene.classList.add('is-lit');
  }

  scene.addEventListener('pointermove', function (e) {
    moveLantern(e.clientX, e.clientY);
  }, { passive: true });

  scene.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    moveLantern(e.clientX, e.clientY);

    var rect = scene.getBoundingClientRect();
    var torch = document.createElement('span');
    torch.className = 'err-torch';
    torch.style.left = (e.clientX - rect.left) + 'px';
    torch.style.top = (e.clientY - rect.top) + 'px';
    torch.innerHTML = '<span class="err-torch__glow"></span><span class="err-torch__icon">🔥</span>';

    scene.appendChild(torch);

    var torches = scene.querySelectorAll('.err-torch');
    if (torches.length > MAX_TORCHES) {
      scene.removeChild(torches[0]);
    }

    window.setTimeout(function () {
      torch.classList.add('is-out');
    }, 7000);
    window.setTimeout(function () {
      if (torch.parentNode === scene) scene.removeChild(torch);
    }, 8200);
  });

  scene.addEventListener('pointerleave', function () {
    scene.classList.remove('is-lit');
  });
})();
