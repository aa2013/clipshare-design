/* =========================================================
   智能安全监控管理平台 · 设计样例交互
   纯静态，无依赖；用于演示布局与交互状态。
   ========================================================= */

(function () {
  'use strict';

  const icons = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z"/>',
    activity: '<path d="M3 12h4l2-7 4 14 2-7h6"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    ticket: '<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4Z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    wallet: '<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    filter: '<path d="M4 5h16l-6 7v6l-4 2v-8Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2Z"/>',
    mapPin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2"/><path d="M5 10v4"/>',
    wifi: '<path d="M5 12.5a10 10 0 0 1 14 0"/><path d="M8.5 16a5.5 5.5 0 0 1 7 0"/><path d="M12 20h.01"/><path d="M2 9a15 15 0 0 1 20 0"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    expand: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M16 21h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>',
    walk: '<circle cx="13" cy="4" r="2"/><path d="m10 22 2-6-3-3 1-5 4 3 3 1"/><path d="m14 16 3 3 1 3"/>',
    utensils: '<path d="M4 2v7a2 2 0 0 0 2 2 2 2 0 0 0 2-2V2"/><path d="M6 11v11"/><path d="M17 2v20"/><path d="M17 8h3a2 2 0 0 0 0-4h-3"/>',
    droplet: '<path d="M12 2.7 5.6 9.1a9 9 0 1 0 12.8 0Z"/>',
    pill: '<path d="m10.5 20.5-7-7a5 5 0 0 1 7-7l7 7a5 5 0 0 1-7 7Z"/><path d="m8 8 8 8"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3Z"/><circle cx="12" cy="13" r="3"/>',
    arrowUp: '<path d="m18 15-6-6-6 6"/>',
    arrowDown: '<path d="m6 9 6 6 6-6"/>',
    arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="m3 3 18 18"/><path d="M10.6 6.2A10.9 10.9 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.8"/><path d="M6.6 6.6A17.6 17.6 0 0 0 2 12s3.5 6 10 6a10.8 10.8 0 0 0 5.4-1.4"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 21v-4h6v4M8 7h.01M12 7h.01M16 7h.01M8 11h.01M12 11h.01M16 11h.01"/>',
    stethoscope: '<path d="M5 3v6a4 4 0 0 0 8 0V3"/><path d="M3 3h4M11 3h4"/><path d="M9 13v3a4 4 0 0 0 8 0v-2"/><circle cx="19" cy="11" r="2"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h6"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    thermometer: '<path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0Z"/>',
    bed: '<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20"/><path d="M6 8v9"/>',
    watch: '<path d="M9 3h6M9 21h6"/><rect x="6" y="6" width="12" height="12" rx="4"/><path d="M12 10v2.5l1.8 1"/>',
    layers: '<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/>',
    radio: '<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19.1 4.9a10 10 0 0 1 0 14.2M4.9 19.1a10 10 0 0 1 0-14.2"/>'
  };

  function injectSprite() {
    const symbols = Object.keys(icons)
      .map((name) => `<symbol id="i-${name}" viewBox="0 0 24 24">${icons[name]}</symbol>`)
      .join('');
    document.body.insertAdjacentHTML(
      'afterbegin',
      `<svg aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">${symbols}</svg>`
    );
  }

  function icon(name, cls) {
    return `<svg class="icon ${cls || ''}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  }

  window.__icon = icon;

  function toast(title, message, type) {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('role', 'status');
      document.body.appendChild(stack);
    }
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    const iconName = type === 'danger' ? 'alert' : type === 'warning' ? 'bell' : 'checkCircle';
    el.innerHTML =
      `<span class="toast-icon">${icon(iconName, 'icon-sm')}</span>` +
      `<div><strong>${title}</strong>${message ? `<p>${message}</p>` : ''}</div>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'opacity .25s, transform .25s';
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  function initClock() {
    const nodes = document.querySelectorAll('[data-clock]');
    if (!nodes.length) return;
    const tick = () => {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const text = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      nodes.forEach((n) => (n.textContent = text));
    };
    tick();
    setInterval(tick, 1000);
  }

  function initSidebar() {
    document.querySelectorAll('[data-sidebar-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const shell = document.querySelector('.app-shell');
        if (shell) shell.classList.toggle('is-collapsed');
      });
    });
  }

  function initNavGroups() {
    document.querySelectorAll('[data-nav-group]').forEach((group) => {
      const trigger = group.querySelector('.nav-item[data-nav-trigger]');
      if (!trigger) return;
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        group.classList.toggle('is-open');
        trigger.setAttribute('aria-expanded', group.classList.contains('is-open') ? 'true' : 'false');
      });
    });
  }

  function initDropdowns() {
    document.querySelectorAll('[data-dropdown-toggle]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const wrap = btn.closest('.dropdown-wrap');
        const open = wrap.classList.contains('is-open');
        closeDropdowns();
        if (!open) wrap.classList.add('is-open');
      });
    });
    document.addEventListener('click', closeDropdowns);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDropdowns();
    });
  }

  function closeDropdowns() {
    document.querySelectorAll('.dropdown-wrap.is-open').forEach((w) => w.classList.remove('is-open'));
  }

  function initTabs() {
    document.querySelectorAll('[data-tabs]').forEach((tabs) => {
      const buttons = tabs.querySelectorAll('[data-tab]');
      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-tab');
          buttons.forEach((b) => {
            const active = b === btn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-selected', active ? 'true' : 'false');
          });
          const scope = tabs.getAttribute('data-tabs');
          const root = scope ? document.querySelector(scope) : document;
          root.querySelectorAll('[data-panel]').forEach((panel) => {
            panel.classList.toggle('is-active', panel.getAttribute('data-panel') === key);
          });
        });
      });
    });
  }

  function initSegments() {
    document.querySelectorAll('.segmented').forEach((seg) => {
      seg.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          seg.querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b === btn));
        });
      });
    });
  }

  function initChips() {
    document.querySelectorAll('[data-filter-group]').forEach((group) => {
      const chips = group.querySelectorAll('[data-filter]');
      const targetSel = group.getAttribute('data-filter-group');
      const target = targetSel ? document.querySelector(targetSel) : null;
      chips.forEach((chip) => {
        chip.addEventListener('click', () => {
          chips.forEach((c) => c.classList.toggle('is-active', c === chip));
          if (!target) return;
          const value = chip.getAttribute('data-filter');
          target.querySelectorAll('[data-level], [data-filter-key]').forEach((row) => {
            const key = row.getAttribute('data-filter-key') || row.getAttribute('data-level') || '';
            const show = value === 'all' || key.split(/\s+/).includes(value);
            row.style.display = show ? '' : 'none';
          });
        });
      });
    });
  }

  function initTableSearch() {
    document.querySelectorAll('[data-table-search]').forEach((input) => {
      const target = document.querySelector(input.getAttribute('data-table-search'));
      if (!target) return;
      input.addEventListener('input', () => {
        const q = input.value.trim().toLowerCase();
        target.querySelectorAll('tbody tr').forEach((row) => {
          row.style.display = !q || row.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
      });
    });
  }

  function initHashTabs() {
    const applyHash = () => {
      if (!location.hash) return;
      const btn = document.querySelector(`[data-tab="${location.hash.slice(1)}"]`);
      if (btn) btn.click();
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
  }

  let lastModalTrigger = null;

  function initModals() {
    document.querySelectorAll('[data-modal-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = document.getElementById(btn.getAttribute('data-modal-open'));
        if (!modal) return;
        lastModalTrigger = btn;
        openModal(modal);
      });
    });
    document.querySelectorAll('[data-modal-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = btn.closest('.modal-backdrop');
        if (modal) closeModal(modal);
      });
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const openModals = document.querySelectorAll('.modal-backdrop.is-open');
      if (!openModals.length) return;
      e.stopPropagation();
      openModals.forEach((modal) => closeModal(modal, { restoreFocus: false }));
    });
  }

  function openModal(modal) {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const focusable = modal.querySelector('input, select, textarea, button');
    if (focusable) setTimeout(() => focusable.focus(), 80);
  }

  function closeModal(modal, options) {
    const restoreFocus = !options || options.restoreFocus !== false;
    if (modal.contains(document.activeElement)) document.activeElement.blur();
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    // Escape 会在当前焦点元素上补发一次 click，此处不归还焦点，避免弹窗被立即重新打开。
    if (restoreFocus && lastModalTrigger && document.contains(lastModalTrigger)) lastModalTrigger.focus();
    if (!document.querySelector('.modal-backdrop.is-open')) document.body.style.overflow = '';
  }

  function initToasts() {
    document.querySelectorAll('[data-toast]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (btn.tagName === 'A' && btn.getAttribute('href') === '#') e.preventDefault();
        const [title, message] = btn.getAttribute('data-toast').split('|');
        toast(title, message || '', btn.getAttribute('data-toast-type'));
      });
    });
  }

  function initTodo() {
    document.querySelectorAll('.todo-item[data-todo]').forEach((item) => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        item.classList.toggle('is-done');
        const txt = item.querySelector('.todo-text')?.textContent.trim().split('\n')[0];
        if (item.classList.contains('is-done')) toast('已标记完成', txt || '待办事项已更新', '');
      });
    });
  }

  function initCountdown() {
    const timer = document.querySelector('[data-countdown]');
    if (!timer) return;
    const fill = document.querySelector('[data-countdown-fill]');
    let elapsed = Number(timer.getAttribute('data-countdown')) || 272;
    const limit = Number(timer.getAttribute('data-limit')) || 600;
    const render = () => {
      const m = Math.floor(elapsed / 60);
      const s = elapsed % 60;
      timer.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      if (fill) fill.style.width = `${Math.min(100, (elapsed / limit) * 100)}%`;
    };
    render();
    setInterval(() => {
      if (elapsed < limit) {
        elapsed += 1;
        render();
      }
    }, 1000);
  }

  function initRefresh() {
    document.querySelectorAll('[data-refresh]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const svg = btn.querySelector('svg');
        if (svg) {
          svg.style.transition = 'transform .8s var(--ease)';
          svg.style.transform = 'rotate(360deg)';
          setTimeout(() => {
            svg.style.transition = 'none';
            svg.style.transform = 'none';
          }, 820);
        }
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const text = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        document.querySelectorAll('[data-updated]').forEach((n) => (n.textContent = text));
        toast('数据已更新', `最近刷新时间 ${text}`);
      });
    });
  }

  function initLogin() {
    const form = document.getElementById('loginForm');
    if (!form) return;

    const password = form.querySelector('#loginPassword');
    const toggle = form.querySelector('[data-password-toggle]');
    if (toggle && password) {
      toggle.addEventListener('click', () => {
        const show = password.type === 'password';
        password.type = show ? 'text' : 'password';
        const use = toggle.querySelector('use');
        if (use) use.setAttribute('href', show ? '#i-eyeOff' : '#i-eye');
        toggle.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
      });
    }

    form.querySelectorAll('[data-demo-account]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const account = chip.getAttribute('data-demo-account');
        const demoPassword = chip.getAttribute('data-demo-password') || 'Demo@123456';
        const mobile = form.querySelector('#loginMobile');
        if (mobile) mobile.value = account;
        if (password) password.value = demoPassword;
        form.querySelectorAll('.demo-chip').forEach((c) => c.classList.toggle('is-active', c === chip));
        const error = form.querySelector('.login-error');
        if (error) error.classList.remove('is-visible');
        toast('演示账号已填入', `${chip.textContent.trim()} · 点击登录进入工作台`);
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const error = form.querySelector('.login-error');
      const mobile = form.querySelector('#loginMobile');
      if (!mobile.value.trim() || !password.value.trim()) {
        if (error) {
          error.textContent = '请输入账号和密码后再登录';
          error.classList.add('is-visible');
        }
        (!mobile.value.trim() ? mobile : password).focus();
        return;
      }
      if (error) error.classList.remove('is-visible');
      const submit = form.querySelector('button[type="submit"]');
      if (submit) {
        submit.disabled = true;
        submit.textContent = '正在进入工作台…';
      }
      setTimeout(() => {
        window.location.href = 'home.html';
      }, 700);
    });
  }

  function initSmsLink() {
    document.querySelectorAll('[data-sms-login]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        toast('演示环境未开启短信登录', '请使用下方演示账号体验完整工作台', 'warning');
      });
    });
  }

  function initMisc() {
    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const value = btn.getAttribute('data-copy');
        if (navigator.clipboard) navigator.clipboard.writeText(value).catch(() => {});
        toast('已复制', value);
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    injectSprite();
    initClock();
    initSidebar();
    initNavGroups();
    initDropdowns();
    initTabs();
    initHashTabs();
    initSegments();
    initChips();
    initTableSearch();
    initModals();
    initToasts();
    initTodo();
    initCountdown();
    initRefresh();
    initLogin();
    initSmsLink();
    initMisc();
  });
})();
