/* ==========================================================
   gallery-js.js —— 基于 JSON 的图库
   支持读取子文件夹分类
   ========================================================== */
(function () {
  'use strict';

  var albumsContainer = document.getElementById('galleryAlbums');
  var gridContainer = document.getElementById('galleryGrid');
  var backBtn = document.getElementById('galleryBackBtn');
  var titleEl = document.getElementById('galleryTitle');

  var galleryData = null;

  // 拼接图库图片路径
  function getImageUrl(folder, filename) {
    if (!filename) return '';
    var path = folder ? folder + '/' + filename : filename;
    return Site.root + 'gallery/' + path;
  }

  function initGallery() {
    Site.fetchJSON('gallery/gallery.json')
      .then(function (data) {
        galleryData = data;
        var albums = data.albums || [];

        if (albums.length === 0) {
          albumsContainer.innerHTML = '<p class="empty">图库暂无分类，请在 gallery.json 中添加。</p>';
          return;
        }

        albumsContainer.innerHTML = albums.map(function (album) {
          var coverSrc = album.cover ? getImageUrl(album.folder, album.cover) : '';
          return '<div class="gallery-album-card" data-name="' + album.name + '">' +
            '<div class="gallery-album-cover">' +
              (coverSrc ? '<img src="' + coverSrc + '" alt="' + album.name + '" loading="lazy" decoding="async">' : '📁') +
            '</div>' +
            '<h3>' + album.name + '</h3>' +
            '<p class="gallery-album-count">' + (album.images ? album.images.length : 0) + ' 张图片</p>' +
          '</div>';
        }).join('');

        document.querySelectorAll('.gallery-album-card').forEach(function (card) {
          card.addEventListener('click', function () {
            var name = card.getAttribute('data-name');
            loadAlbumImages(name);
          });
        });
      })
      .catch(function (err) {
        albumsContainer.innerHTML = '<p class="empty" style="color:var(--primary-dark);">' +
          '图库加载失败：' + err.message + '<br>' +
          '<small>请确认 gallery/gallery.json 文件是否存在且格式正确。</small></p>';
      });
  }

  function loadAlbumImages(folderName) {
    if (!galleryData) return;

    var album = galleryData.albums.find(function (a) { return a.name === folderName; });
    if (!album || !album.images || album.images.length === 0) {
      gridContainer.innerHTML = '<p class="empty">该分类下暂无图片。</p>';
      return;
    }

    albumsContainer.hidden = true;
    gridContainer.hidden = false;
    backBtn.hidden = false;
    titleEl.textContent = folderName;

    gridContainer.innerHTML = album.images.map(function (imgName) {
      var fullSrc = getImageUrl(album.folder, imgName);
      return '<div class="gallery-img-wrapper">' +
        '<img src="' + fullSrc + '" alt="' + folderName + '" loading="lazy" decoding="async">' +
      '</div>';
    }).join('');

    // 通知 Lightbox 更新图片列表（延迟一点确保 DOM 已渲染）
    setTimeout(function () {
      document.dispatchEvent(new Event('updateLightbox'));
    }, 50);
  }

  backBtn.addEventListener('click', function () {
    albumsContainer.hidden = false;
    gridContainer.hidden = true;
    backBtn.hidden = true;
    titleEl.textContent = '城市图库';
    gridContainer.innerHTML = '';
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGallery);
  } else {
    initGallery();
  }
})();