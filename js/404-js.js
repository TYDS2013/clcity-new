/* 翠林城 · 404 页面玩法：手电筒式亮区 + 火把光标 */
(function () {
  'use strict';

  var scene = document.getElementById('errScene');
  if (!scene) return;

  var torch = scene.querySelector('.err-torch-light');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 系统开启“减少动态效果”时，保持静态半暗场景
  if (reduceMotion || !torch) return;

  function light(clientX, clientY) {
    var rect = scene.getBoundingClientRect();
    var x = clientX - rect.left;
    var y = clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

    scene.style.setProperty('--x', x + 'px');
    scene.style.setProperty('--y', y + 'px');
    torch.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    scene.classList.add('is-lit');
  }

  scene.addEventListener('pointermove', function (e) {
    light(e.clientX, e.clientY);
  }, { passive: true });

  scene.addEventListener('pointerdown', function (e) {
    light(e.clientX, e.clientY);
  });

  scene.addEventListener('pointerleave', function () {
    scene.classList.remove('is-lit');
  });
})();
