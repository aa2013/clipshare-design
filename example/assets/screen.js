/* =========================================================
   可视化大屏交互（screen.html）
   只做按钮缩放与时钟，数据刷新交给接入层
   ========================================================= */

(function () {
  'use strict';

  // 需求 FR-SCREEN-03：仅按钮缩放，范围 0.6–6 倍，禁用手势
  const ZOOM_MIN = 0.6;
  const ZOOM_MAX = 6;
  const ZOOM_STEP = 0.2;

  function initZoom() {
    const canvas = document.querySelector('[data-map-canvas]');
    if (!canvas) return;

    const layer = canvas.querySelector('.screen-map-layer');
    const label = canvas.querySelector('[data-zoom-value]');
    const inBtn = canvas.querySelector('[data-zoom-in]');
    const outBtn = canvas.querySelector('[data-zoom-out]');
    let zoom = 1;

    const render = () => {
      layer.style.transform = `scale(${zoom})`;
      label.textContent = Math.round(zoom * 100) + '%';
      outBtn.disabled = zoom <= ZOOM_MIN;
      inBtn.disabled = zoom >= ZOOM_MAX;
    };

    const set = (next) => {
      zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Number(next.toFixed(2))));
      render();
    };

    inBtn.addEventListener('click', () => set(zoom + ZOOM_STEP));
    outBtn.addEventListener('click', () => set(zoom - ZOOM_STEP));

    // 双击与 Ctrl+滚轮是大屏现场最容易误触的手势，显式挡掉
    canvas.addEventListener('wheel', (e) => e.ctrlKey && e.preventDefault(), { passive: false });
    canvas.addEventListener('dblclick', (e) => e.preventDefault());

    render();
  }

  function initMapStyle() {
    const canvas = document.querySelector('[data-map-canvas]');
    if (!canvas) return;

    const bg = canvas.querySelector('.screen-map-bg');
    const buttons = document.querySelectorAll('[data-map-style]');
    const styles = {
      classic: '',
      dark: 'saturate(.9) brightness(1.25)',
      satellite: 'hue-rotate(120deg) saturate(.7)'
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.classList.toggle('is-active', b === btn));
        bg.style.filter = styles[btn.getAttribute('data-map-style')] || '';
      });
    });
  }

  function initDate() {
    const node = document.querySelector('[data-date]');
    if (!node) return;

    const weeks = ['日', '一', '二', '三', '四', '五', '六'];
    const now = new Date();
    node.textContent = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 星期${weeks[now.getDay()]}`;
  }

  function initFullscreen() {
    const btn = document.querySelector('[data-screen-fullscreen]');
    if (!btn) return;

    btn.addEventListener('click', () => {
      if (document.fullscreenElement) {
        document.exitFullscreen();
        return;
      }
      document.documentElement.requestFullscreen?.();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initZoom();
    initMapStyle();
    initDate();
    initFullscreen();
  });
})();
