/* =========================================================
   ClipShare · app.js — 原型交互运行时
   主题切换(记忆/URL参数) · 水波纹 · toast · 确认弹窗(Promise) ·
   右键菜单 · 浮层开关(弹窗/抽屉/面板, Esc关闭) · 单选组 · 复制。
   约定：浮层挂在 .window 内（绝对定位随窗口而非视口）。
   页面使用：CS.toast(msg,type) / CS.confirm({title,message,danger})
            / CS.menu(items,x,y) / CS.open(id) / CS.close(id)
   ========================================================= */
(function () {
  'use strict';

  /* ---------- 主题 ---------- */
  var rootEl = document.documentElement;
  function applyTheme(dark) {
    rootEl.classList.toggle('theme-dark', dark);
    try { localStorage.setItem('cs-theme', dark ? 'dark' : 'light'); } catch (e) { /* file:// 某些场景不可用 */ }
    document.dispatchEvent(new CustomEvent('cs-theme', { detail: { dark: dark } }));
  }
  (function initTheme() {
    var q = /theme=(dark|light)/.exec(location.search);
    var saved = 'light';
    try { saved = q ? q[1] : (localStorage.getItem('cs-theme') || 'light'); } catch (e) {}
    applyTheme(saved === 'dark');
  })();

  /* ---------- 水波纹（所有可点击元素统一按下反馈，不限于按钮） ---------- */
  var RIPPLE_HOSTS = '.btn, .icon-btn, .fab, .switch, .nav-item, .rail-item, .chip:not(.chip--static), ' +
    '.menu-item, .row--click, .tab, .seg > button, .bottom-nav a, [data-ripple]';
  function spawnRipple(host, x, y) {
    var rect = host.getBoundingClientRect();
    var span = document.createElement('span');
    span.className = 'ripple';
    /* 直径 = 点击点到最远角距离 × 2，保证覆盖整个元素 */
    var far = Math.sqrt(
      Math.pow(Math.max(x, rect.width - x), 2) + Math.pow(Math.max(y, rect.height - y), 2)
    );
    var d = far * 2;
    span.style.width = span.style.height = d + 'px';
    span.style.left = (x - d / 2) + 'px';
    span.style.top = (y - d / 2) + 'px';
    host.appendChild(span);
    span.addEventListener('animationend', function () { span.remove(); });
  }
  document.addEventListener('pointerdown', function (e) {
    var host = e.target.closest(RIPPLE_HOSTS);
    if (!host || host.disabled) return;
    var rect = host.getBoundingClientRect();
    spawnRipple(host, e.clientX - rect.left, e.clientY - rect.top);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var host = e.target.closest ? e.target.closest(RIPPLE_HOSTS) : null;
    if (!host || host.disabled) return;
    var rect = host.getBoundingClientRect();
    spawnRipple(host, rect.width / 2, rect.height / 2);
  });

  /* ---------- 窗口根（浮层宿主） ---------- */
  function appRoot() { return document.querySelector('.window') || document.body; }

  /* ---------- toast ---------- */
  function toast(message, type) {
    var wrap = appRoot().querySelector('.toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-wrap';
      appRoot().appendChild(wrap);
    }
    var iconMap = { ok: 'check_circle-fill', err: 'error-fill', warn: 'warning-fill' };
    var el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.setAttribute('role', 'status');
    el.innerHTML = '<svg class="icon"><use href="#i-' + (iconMap[type] || 'info-fill') + '"/></svg><span></span>';
    el.querySelector('span').textContent = message;
    wrap.appendChild(el);
    setTimeout(function () {
      el.classList.add('is-out');
      setTimeout(function () { el.remove(); }, 220);
    }, 2600);
  }

  /* ---------- 浮层开关（id 兼容 "#id" 选择器写法） ---------- */
  var openStack = [];
  function byId(id) { return document.getElementById(String(id).replace(/^#/, '')); }
  function open(id) {
    var el = byId(id);
    if (!el || el.classList.contains('is-open')) return;
    el.classList.add('is-open');
    openStack.push(el);
    var focusable = el.querySelector('button, [href], input, select, textarea');
    if (focusable) setTimeout(function () { focusable.focus({ preventScroll: true }); }, 80);
  }
  function close(target) {
    var el = typeof target === 'string' ? byId(target) : target;
    if (!el) return;
    el.classList.remove('is-open');
    openStack = openStack.filter(function (x) { return x !== el; });
  }

  /* ---------- 确认弹窗（返回 Promise<boolean>） ---------- */
  function confirmDlg(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var host = appRoot();
      var ov = document.createElement('div');
      ov.className = 'overlay';
      ov.innerHTML =
        '<div class="scrim"></div>' +
        '<div class="dialog" role="alertdialog" aria-modal="true">' +
        '<h3></h3><p></p>' +
        '<div class="dialog-actions">' +
        '<button class="btn tone-plain" data-act="no">取消</button>' +
        '<button class="btn" data-act="yes">确定</button>' +
        '</div></div>';
      ov.querySelector('h3').textContent = opts.title || '确认操作';
      ov.querySelector('p').textContent = opts.message || '';
      var yes = ov.querySelector('[data-act="yes"]');
      if (opts.danger) yes.className = 'btn tone-danger';
      if (opts.confirmText) yes.textContent = opts.confirmText;
      host.appendChild(ov);
      requestAnimationFrame(function () { ov.classList.add('is-open'); });
      openStack.push(ov);
      function done(v) {
        ov.classList.remove('is-open');
        openStack = openStack.filter(function (x) { return x !== ov; });
        setTimeout(function () { ov.remove(); }, 320); /* 等 300ms 退场动画播完 */
        resolve(v);
      }
      ov.querySelector('.scrim').addEventListener('click', function () { done(false); });
      ov.querySelector('[data-act="no"]').addEventListener('click', function () { done(false); });
      yes.addEventListener('click', function () { done(true); });
    });
  }

  /* ---------- 右键菜单 ---------- */
  var menuEl = null;
  function closeMenu() {
    if (menuEl) { menuEl.remove(); menuEl = null; }
  }
  function menu(items, x, y) {
    closeMenu();
    var host = appRoot();
    var rect = host.getBoundingClientRect();
    menuEl = document.createElement('div');
    menuEl.className = 'menu';
    menuEl.setAttribute('role', 'menu');
    items.forEach(function (it) {
      if (it.sep) {
        var sep = document.createElement('div');
        sep.className = 'menu-sep';
        menuEl.appendChild(sep);
        return;
      }
      var mi = document.createElement('div');
      mi.className = 'menu-item' + (it.danger ? ' danger' : '');
      mi.setAttribute('role', 'menuitem');
      mi.setAttribute('tabindex', '0');
      mi.innerHTML = (it.icon ? '<svg class="icon"><use href="#i-' + it.icon + '"/></svg>' : '') + '<span></span>';
      mi.querySelector('span').textContent = it.label;
      mi.addEventListener('click', function () {
        closeMenu();
        if (typeof it.onClick === 'function') it.onClick();
      });
      menuEl.appendChild(mi);
    });
    host.appendChild(menuEl);
    /* 窗口内自动翻转避让 */
    var px = Math.min(Math.max(x - rect.left, 4), Math.max(rect.width - menuEl.offsetWidth - 4, 4));
    var py = Math.min(Math.max(y - rect.top, 4), Math.max(rect.height - menuEl.offsetHeight - 4, 4));
    menuEl.style.left = px + 'px';
    menuEl.style.top = py + 'px';
  }
  /* 声明式绑定：元素标 data-context="key"，页面在 window.CS_MENUS 注册菜单项 */
  document.addEventListener('contextmenu', function (e) {
    var host = e.target.closest('[data-context]');
    if (!host) return;
    var key = host.getAttribute('data-context');
    var items = (window.CS_MENUS && window.CS_MENUS[key]) || host.__csMenu;
    if (!items || !items.length) return;
    e.preventDefault();
    menu(items, e.clientX, e.clientY);
  });
  document.addEventListener('click', function (e) {
    if (menuEl && !e.target.closest('.menu')) closeMenu();
  });

  /* ---------- 滑动指示器（seg / tabs 活动块：从旧激活项滑到新激活项） ---------- */
  function moveThumb(group) {
    var active = group.querySelector('.is-on');
    var thumb = group.querySelector('.cs-thumb');
    if (!active) {
      if (thumb) thumb.style.opacity = '0';
      return;
    }
    if (!thumb) {
      thumb = document.createElement('i');
      thumb.className = 'cs-thumb';
      group.insertBefore(thumb, group.firstChild);
      /* 首次定位瞬时落位，下一帧起才启用过渡，避免从 0 滑入 */
      requestAnimationFrame(function () { thumb.classList.add('is-anim'); });
    }
    thumb.style.opacity = '1';
    thumb.style.width = active.offsetWidth + 'px';
    thumb.style.transform = 'translateX(' + active.offsetLeft + 'px)';
  }
  function refreshThumbs() {
    document.querySelectorAll('.seg, .tabs').forEach(function (g) { moveThumb(g); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refreshThumbs);
  else refreshThumbs();
  /* 字体加载完成后按钮宽度会变，重定位 */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refreshThumbs);
  window.addEventListener('load', refreshThumbs);
  window.addEventListener('resize', refreshThumbs);

  /* ---------- 全局点击委托 ---------- */
  document.addEventListener('click', function (e) {
    /* 主题切换 */
    var themeBtn = e.target.closest('[data-theme-toggle]');
    if (themeBtn) {
      applyTheme(!rootEl.classList.contains('theme-dark'));
      return;
    }
    /* 打开浮层 */
    var opener = e.target.closest('[data-open]');
    if (opener) {
      e.preventDefault();
      open(opener.getAttribute('data-open'));
      return;
    }
    /* 关闭浮层（含 scrim 自身） */
    var closer = e.target.closest('[data-close]');
    if (closer) {
      close(closer.closest('.overlay'));
      return;
    }
    /* 复制 */
    var copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      var value = copyBtn.getAttribute('data-copy');
      if (navigator.clipboard) navigator.clipboard.writeText(value).catch(function () {});
      toast('已复制到剪贴板', 'ok');
      return;
    }
    /* Rail：项选中 + 指示条三段动画；展开/收敛切换 */
    var railItem = e.target.closest('.rail-item');
    if (railItem) {
      e.preventDefault();
      var rail = railItem.closest('.rail');
      var items = rail.querySelectorAll('.rail-item');
      items.forEach(function (el) { el.classList.remove('is-on'); });
      railItem.classList.add('is-on');
      railPillMove(rail, [].indexOf.call(items, railItem));
      return;
    }
    var railToggle = e.target.closest('[data-rail-toggle]');
    if (railToggle) {
      railToggle.closest('.rail').classList.toggle('is-extended');
      return;
    }
    /* 单选组（chip/seg/tab）：[data-single] 容器内互斥 */
    var item = e.target.closest('.chip:not(.chip--static), .seg > button, .tab');
    if (item) {
      var group = item.closest('[data-single]');
      if (group) {
        group.querySelectorAll('.is-on').forEach(function (el) { el.classList.remove('is-on'); });
        item.classList.add('is-on');
      } else if (item.tagName !== 'A') {
        item.classList.toggle('is-on');
      }
      var thumbGroup = item.closest('.seg, .tabs');
      if (thumbGroup) moveThumb(thumbGroup);
    }
  });

  /* ---------- 导航 Rail（对齐 App MyNavigationRail：WinUI 式左侧胶囊指示条） ----------
     逐帧对齐 Flutter 时序：拉伸=AnimatedContainer 180ms 线性（50ms 后被打断），
     移动=AnimatedPositioned 180ms Curves.easeInOut(0.42,0,0.58,1)；
     向下：先拉伸(50ms linear)→移动+收缩(180ms)；向上：移动+拉伸(180ms)→收缩(180ms)。 */
  var BAR_H = 20, ITEM_GAP = 2;
  var EASE_INOUT_FL = 'cubic-bezier(0.42, 0, 1, 1)'; /* Curves.easeInOut 精确同值（末段不减速，避免与高度线性收缩叠加出顿挫） */
  function railPillTop(rail, index) {
    var items = rail.querySelectorAll('.rail-item');
    var top = 0;
    for (var i = 0; i < items.length; i++) {
      var h = items[i].getBoundingClientRect().height;
      if (i < index) top += h + ITEM_GAP * 2;
      if (i === index) { top += (h - BAR_H) / 2 + ITEM_GAP; break; }
    }
    return top;
  }
  function railPillMove(rail, index) {
    var pill = rail.querySelector('.rail-pill');
    var items = rail.querySelectorAll('.rail-item');
    if (!pill || !items[index]) return;
    var newTop = items[0].offsetTop + railPillTop(rail, index);
    var oldTop = parseFloat(pill.style.top);
    if (isNaN(oldTop)) oldTop = newTop;
    if (newTop === oldTop) return;
    var stretch = newTop > oldTop ? newTop - oldTop + BAR_H : oldTop - newTop + BAR_H;
    if (newTop > oldTop) {
      /* 向下：拉伸(50ms 线性，未走完即被打断) → 移动+收缩(180ms) */
      pill.style.transition = 'height 180ms linear';
      pill.style.height = stretch + 'px';
      setTimeout(function () {
        pill.style.transition = 'top 180ms ' + EASE_INOUT_FL + ', height 180ms linear';
        pill.style.top = newTop + 'px';
        pill.style.height = BAR_H + 'px';
      }, 50);
    } else {
      /* 向上：移动+拉伸(180ms 同步开始) → 50ms 后收缩(180ms 线性) */
      pill.style.transition = 'top 180ms ' + EASE_INOUT_FL + ', height 180ms linear';
      pill.style.top = newTop + 'px';
      pill.style.height = stretch + 'px';
      setTimeout(function () {
        pill.style.transition = 'height 180ms linear';
        pill.style.height = BAR_H + 'px';
      }, 50);
    }
  }
  function railPillSync(rail) {
    var items = rail.querySelectorAll('.rail-item');
    var index = [].indexOf.call(items, rail.querySelector('.rail-item.is-on'));
    var pill = rail.querySelector('.rail-pill');
    if (index < 0) index = 0;
    if (!pill) {
      pill = document.createElement('i');
      pill.className = 'rail-pill';
      rail.appendChild(pill);
    }
    pill.style.transition = 'none';
    pill.style.top = (items[0].offsetTop + railPillTop(rail, index)) + 'px';
    pill.style.height = BAR_H + 'px';
    void pill.offsetWidth;
    pill.style.transition = '';
  }
  function initRails() {
    document.querySelectorAll('.rail').forEach(railPillSync);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initRails);
  else initRails();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(initRails);
  window.addEventListener('load', initRails);
  window.addEventListener('resize', initRails);

  /* ---------- 开关异步进度（data-async=毫秒；data-async-fail 演示失败） ----------
     点击 → 圆钮内不确定进度旋转弧，操作完成后 checked 才切到目标态；
     期间再点无效；失败则轨道闪红、状态还原。
     注意：点击瞬间浏览器会预切换 checked，preventDefault 后再还原，
     故处理器内读到的 checked 即用户意图，直接作为目标态。 */
  function initAsyncSwitches() {
    document.querySelectorAll('.switch input[data-async]').forEach(function (input) {
      var sw = input.closest('.switch');
      if (!sw || sw.querySelector('.spinner')) return;
      var span = document.createElement('span');
      span.className = 'spinner';
      span.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<circle cx="12" cy="12" r="9" pathLength="100" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>' +
        '</svg>';
      sw.appendChild(span);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAsyncSwitches);
  else initAsyncSwitches();

  document.addEventListener('click', function (e) {
    var input = e.target.closest('.switch input[data-async]');
    if (!input) return;
    var sw = input.closest('.switch');
    if (sw.classList.contains('is-loading')) { e.preventDefault(); return; }
    e.preventDefault(); /* 扣住状态（浏览器会还原预切换），等异步完成 */
    var target = input.checked; /* 预切换后的值 = 用户意图 */
    sw.classList.add('is-loading');
    var ms = parseInt(input.getAttribute('data-async'), 10) || 1000;
    setTimeout(function () {
      sw.classList.remove('is-loading');
      if (input.hasAttribute('data-async-fail')) {
        sw.classList.add('is-error');
        setTimeout(function () { sw.classList.remove('is-error'); }, 600);
        toast('操作失败：设备未响应，已还原', 'err');
      } else {
        input.checked = target;
        toast(target ? '设置已开启' : '设置已关闭', 'ok');
      }
    }, ms);
  });

  /* ---------- Esc：先关菜单，再关最上层浮层 ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (menuEl) { closeMenu(); return; }
    if (openStack.length) close(openStack[openStack.length - 1]);
  });

  /* ---------- 导出 ---------- */
  window.CS = {
    toast: toast,
    confirm: confirmDlg,
    menu: menu,
    open: open,
    close: close,
    applyTheme: applyTheme,
    refreshThumbs: refreshThumbs
  };
})();
