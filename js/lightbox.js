/* ==========================================================
   lightbox.js —— 图片查看器 (支持动态更新、平滑动画、下载、分享)
   ========================================================== */
(function () {
  'use strict';

  let galleryImages = [];
  let currentIndex = 0;
  let scale = 1;
  let translateX = 0;
  let translateY = 0;
  let isDragging = false;
  let startX = 0, startY = 0;

  // 创建或获取 Lightbox 的 DOM
  function ensureLightboxDOM() {
    if (document.getElementById('lightbox')) return;

    const lightboxHTML = `
      <div class="lightbox" id="lightbox">
        <div class="lightbox-toolbar">
          <div class="lightbox-download" id="lightboxDownload" title="下载原图">
            <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          </div>
          <div class="lightbox-share" id="lightboxShare" title="分享图片">
            <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
          </div>
          <div class="lightbox-close" id="lightboxClose" title="关闭">&times;</div>
        </div>
        <div class="lightbox-prev" id="lightboxPrev" aria-label="上一张">‹</div>
        <div class="lightbox-next" id="lightboxNext" aria-label="下一张">›</div>
        <div class="lightbox-img-wrapper" id="lightboxWrapper">
          <img class="lightbox-img" id="lightboxImg" src="" alt="">
        </div>
        <div class="lightbox-counter" id="lightboxCounter"></div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', lightboxHTML);
    bindLightboxEvents();
  }

  // 动态绑定事件（每次更新图片列表时重新触发）
  function updateImages() {
    const allImages = Array.from(document.querySelectorAll('.md-content img, .gallery-grid img'));
    galleryImages = allImages.filter(img => !img.closest('a'));

    galleryImages.forEach((img, index) => {
      img.style.cursor = 'zoom-in';
      // 防止重复绑定
      img.removeEventListener('click', handleImgClick);
      img.addEventListener('click', handleImgClick);
    });
  }

  function handleImgClick(e) {
    e.preventDefault();
    const img = e.currentTarget;
    const index = galleryImages.indexOf(img);
    if (index > -1) {
      ensureLightboxDOM();
      openLightbox(index, img);
    }
  }

  // --- 以下是 Lightbox 核心逻辑 ---
  function bindLightboxEvents() {
    const lightbox = document.getElementById('lightbox');
    const imgEl = document.getElementById('lightboxImg');
    const wrapper = document.getElementById('lightboxWrapper');
    const closeBtn = document.getElementById('lightboxClose');
    const prevBtn = document.getElementById('lightboxPrev');
    const nextBtn = document.getElementById('lightboxNext');
    const downloadBtn = document.getElementById('lightboxDownload');
    const shareBtn = document.getElementById('lightboxShare');

    closeBtn.addEventListener('click', closeLightbox);
    downloadBtn.addEventListener('click', downloadImage);
    shareBtn.addEventListener('click', shareImage);

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox || e.target === wrapper) closeLightbox();
    });

    prevBtn.addEventListener('click', (e) => { e.stopPropagation(); prevImage(); });
    nextBtn.addEventListener('click', (e) => { e.stopPropagation(); nextImage(); });

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('active')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') prevImage();
      if (e.key === 'ArrowRight') nextImage();
    });

    wrapper.addEventListener('wheel', (e) => {
      if (!lightbox.classList.contains('active')) return;
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.2 : 0.2;
      let newScale = scale + delta;
      scale = Math.max(1, Math.min(newScale, 5));
      applyTransform();
    }, { passive: false });

    imgEl.addEventListener('pointerdown', (e) => {
      if (scale <= 1) return;
      isDragging = true;
      startX = e.clientX - translateX;
      startY = e.clientY - translateY;
      imgEl.classList.add('grabbing');
      imgEl.setPointerCapture(e.pointerId);
    });

    imgEl.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      translateX = e.clientX - startX;
      translateY = e.clientY - startY;
      applyTransform();
    });

    imgEl.addEventListener('pointerup', (e) => {
      isDragging = false;
      imgEl.classList.remove('grabbing');
      try { imgEl.releasePointerCapture(e.pointerId); } catch(err) {}
    });

    imgEl.addEventListener('dblclick', (e) => {
      e.preventDefault();
      if (scale > 1) {
        scale = 1; translateX = 0; translateY = 0;
      } else {
        scale = 2.5;
      }
      applyTransform();
    });
  }

  function openLightbox(index, sourceImg) {
    currentIndex = index;
    const lightbox = document.getElementById('lightbox');
    const imgEl = document.getElementById('lightboxImg');
    const counter = document.getElementById('lightboxCounter');
    const prevBtn = document.getElementById('lightboxPrev');
    const nextBtn = document.getElementById('lightboxNext');

    imgEl.src = galleryImages[currentIndex].src;
    imgEl.alt = galleryImages[currentIndex].alt || '';
    counter.textContent = `${currentIndex + 1} / ${galleryImages.length}`;

    if (galleryImages.length > 1) {
      prevBtn.style.display = 'block';
      nextBtn.style.display = 'block';
    } else {
      prevBtn.style.display = 'none';
      nextBtn.style.display = 'none';
    }

    const rect = sourceImg.getBoundingClientRect();

    // 复位状态
    scale = 1; translateX = 0; translateY = 0;
    imgEl.style.transition = 'none';
    imgEl.style.width = rect.width + 'px';
    imgEl.style.height = rect.height + 'px';
    imgEl.style.top = rect.top + 'px';
    imgEl.style.left = rect.left + 'px';
    imgEl.style.maxWidth = 'none';
    imgEl.style.maxHeight = 'none';
    imgEl.style.transform = 'none';
    imgEl.style.objectFit = 'cover';
    imgEl.style.opacity = '1';

    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        imgEl.style.transition = 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)';
        imgEl.style.width = '90vw';
        imgEl.style.height = '90vh';
        imgEl.style.top = '50%';
        imgEl.style.left = '50%';
        imgEl.style.transform = 'translate(-50%, -50%)';
        imgEl.style.objectFit = 'contain';
      });
    });
  }

  function closeLightbox() {
    const lightbox = document.getElementById('lightbox');
    const imgEl = document.getElementById('lightboxImg');
    const sourceImg = galleryImages[currentIndex];
    const rect = sourceImg.getBoundingClientRect();

    imgEl.style.transition = 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)';
    imgEl.style.width = rect.width + 'px';
    imgEl.style.height = rect.height + 'px';
    imgEl.style.top = rect.top + 'px';
    imgEl.style.left = rect.left + 'px';
    imgEl.style.transform = 'none';
    imgEl.style.objectFit = 'cover';

    lightbox.classList.remove('active');
    document.body.style.overflow = '';

    setTimeout(() => {
      if (!lightbox.classList.contains('active')) {
        imgEl.style.transition = 'none';
        imgEl.style.maxWidth = '90vw';
        imgEl.style.maxHeight = '90vh';
      }
    }, 300);
  }

  function prevImage() {
    currentIndex = (currentIndex - 1 + galleryImages.length) % galleryImages.length;
    updateLightboxContent();
  }
  function nextImage() {
    currentIndex = (currentIndex + 1) % galleryImages.length;
    updateLightboxContent();
  }

  function updateLightboxContent() {
    const imgEl = document.getElementById('lightboxImg');
    const counter = document.getElementById('lightboxCounter');
    imgEl.src = galleryImages[currentIndex].src;
    imgEl.alt = galleryImages[currentIndex].alt || '';
    counter.textContent = `${currentIndex + 1} / ${galleryImages.length}`;
    scale = 1; translateX = 0; translateY = 0;
    applyTransform();
  }

  function applyTransform() {
    const imgEl = document.getElementById('lightboxImg');
    imgEl.style.transform = `translate(-50%, -50%) translate(${translateX}px, ${translateY}px) scale(${scale})`;
    imgEl.style.cursor = isDragging ? 'grabbing' : (scale > 1 ? 'grab' : 'zoom-in');
  }

  function downloadImage() {
    const imageSrc = galleryImages[currentIndex].src;
    if (imageSrc.startsWith('data:') || imageSrc.startsWith(window.location.origin)) {
      triggerDownload(imageSrc);
      return;
    }
    fetch(imageSrc, { mode: 'cors' })
      .then(res => res.blob())
      .then(blob => {
        const url = window.URL.createObjectURL(blob);
        triggerDownload(url);
      })
      .catch(() => window.open(imageSrc, '_blank'));
  }

  function triggerDownload(url) {
    const a = document.createElement('a');
    a.href = url;
    const filename = url.split('/').pop().split('?')[0] || 'image.jpg';
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function shareImage() {
    const imageSrc = galleryImages[currentIndex].src;
    if (navigator.share) {
      navigator.share({
        title: document.title,
        text: `查看图片：${galleryImages[currentIndex].alt || ''}`,
        url: imageSrc
      }).catch(err => {
        if (err.name !== 'AbortError') copyLink(imageSrc);
      });
    } else {
      copyLink(imageSrc);
    }
  }

  function copyLink(text) {
    navigator.clipboard.writeText(text).then(() => {
      alert('图片外链已复制到剪贴板！');
    }).catch(() => {
      prompt('请手动复制图片外链：', text);
    });
  }

  // 监听两个事件，确保无论是文章加载还是图库切换都能更新
  document.addEventListener('articleRendered', updateImages);
  document.addEventListener('updateLightbox', updateImages);
})();