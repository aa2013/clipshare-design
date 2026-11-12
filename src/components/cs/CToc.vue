<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import COverlay from './COverlay.vue';

/* 页面侧边目录：长页（设计系统/组件库）分节导航。
   分节从 DOM 收集（main 里父级不是 section 的 section，标题取 h3 去掉编号），
   页面加节自动进目录，无需手动维护清单。
   大屏：纯文字列表锚定正文右缘（JS 定位 + 视口夹取），无容器底色；
   小屏：右下角入口钮唤起侧边抽屉（复用 .drawer 材质）。
   不用 hash 跳转——本项目路由是 hash 模式，改 hash 会触发导航。 */
const { t, locale } = useI18n();

interface TocSection {
  el: HTMLElement;
  label: string;
}

/** sticky 顶栏高度 + 余量：跳转落点与高亮判定都用它 */
const HEAD_OFFSET = 76;

const rootEl = ref<HTMLElement | null>(null);
const items = ref<TocSection[]>([]);
const active = ref(0);
const drawerOpen = ref(false);

/** 跳转期间挂起 scroll-spy：平滑滚动会逐节触发 scroll 事件，
   逐节刷新高亮会「一级一级停留」；静止 140ms 才认为滚动结束 */
const jumping = ref(false);
let settleTimer: number | null = null;

function collect(): void {
  const main = document.querySelector('main');
  if (!main) {
    items.value = [];
    return;
  }
  const list: TocSection[] = [];
  main.querySelectorAll('section').forEach((sec) => {
    // 嵌套在其它分节里的子 section（演示内部结构）不进目录
    if (sec.parentElement?.closest('section')) return;
    const h3 = sec.querySelector('h3');
    if (!h3) return;
    const label = (h3.textContent ?? '').replace(/^\s*\d+\s*/, '').trim();
    if (label) list.push({ el: sec as HTMLElement, label });
  });
  items.value = list;
  update();
  place();
}

/** 当前节 = 最后一个顶边越过判定线的分节；跳转期间只顺延结算定时器 */
function update(): void {
  if (jumping.value) {
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      jumping.value = false;
      update();
    }, 140);
    return;
  }
  let idx = 0;
  items.value.forEach((s, i) => {
    if (s.el.getBoundingClientRect().top <= HEAD_OFFSET + 20) idx = i;
  });
  active.value = idx;
}

/** 锚定正文右缘外侧 12px；右边距不足时夹回视口内缘（允许少量压住正文内边距） */
function place(): void {
  const el = rootEl.value;
  const main = document.querySelector('main');
  if (!el || !main) return;
  const left = Math.min(
    main.getBoundingClientRect().right + 12,
    window.innerWidth - el.offsetWidth - 12,
  );
  el.style.left = `${Math.round(Math.max(left, 12))}px`;
  el.style.right = 'auto';
}

function jump(index: number): void {
  const sec = items.value[index]?.el;
  if (!sec) return;
  // 目标节立即高亮；滚动途中 scroll 事件只用于判定「滚完了」
  active.value = index;
  jumping.value = true;
  if (settleTimer) clearTimeout(settleTimer);
  settleTimer = window.setTimeout(() => {
    jumping.value = false;
    update();
  }, 1000);
  const top = sec.getBoundingClientRect().top + window.scrollY - HEAD_OFFSET;
  window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
}

function jumpFromDrawer(index: number): void {
  drawerOpen.value = false;
  jump(index);
}

onMounted(() => {
  collect();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', place);
});
onBeforeUnmount(() => {
  window.removeEventListener('scroll', update);
  window.removeEventListener('resize', place);
  if (settleTimer) clearTimeout(settleTimer);
});
watch(locale, () => nextTick(collect));
</script>

<template>
  <!-- 大屏：正文右缘的纯文字目录（无容器底） -->
  <nav ref="rootEl" class="toc" :aria-label="t('common.toc')">
    <button
      v-for="(s, i) in items"
      :key="i"
      class="toc-item"
      :class="{ 'is-on': i === active }"
      type="button"
      @click="jump(i)"
    >
      <span class="toc-no">{{ String(i + 1).padStart(2, '0') }}</span>
      <span class="toc-label">{{ s.label }}</span>
    </button>
  </nav>

  <!-- 小屏入口钮：≥1216px 隐藏（大屏有常驻目录） -->
  <button
    class="toc-fab"
    type="button"
    :aria-label="t('common.toc')"
    :title="t('common.toc')"
    @click="drawerOpen = true"
  >
    <svg class="icon" aria-hidden="true"><use href="#i-menu" /></svg>
  </button>

  <!-- 小屏抽屉：毛玻璃遮罩 + 实色微渐变面板（design.md 浮层材质） -->
  <Teleport to="body">
    <COverlay :open="drawerOpen" variant="drawer" @update:open="drawerOpen = false">
      <aside class="drawer toc-drawer" role="dialog" :aria-label="t('common.toc')">
        <header class="drawer-head">
          <h3>{{ t('common.toc') }}</h3>
        </header>
        <div class="toc-drawer-body">
          <button
            v-for="(s, i) in items"
            :key="i"
            class="toc-drawer-item"
            :class="{ 'is-on': i === active }"
            type="button"
            @click="jumpFromDrawer(i)"
          >
            <span class="toc-no">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="toc-label">{{ s.label }}</span>
          </button>
        </div>
      </aside>
    </COverlay>
  </Teleport>
</template>

<style scoped>
/* 大屏目录：透明文字列表，active 用品牌色区分 */
.toc {
  position: fixed; right: 16px; top: 165px;
  z-index: calc(var(--z-nav) - 1);
  display: flex; flex-direction: column; gap: 2px;
}
.toc-item {
  display: flex; align-items: center; gap: var(--sp-2);
  height: 26px; padding: 0 var(--sp-2);
  border: none; border-radius: var(--r-sm);
  background: transparent; font: inherit; font-size: var(--fs-100);
  color: var(--ink-2); cursor: pointer; white-space: nowrap;
  transition: color var(--dur-micro) var(--ease);
}
.toc-item:hover { color: var(--ink); }
.toc-item.is-on { color: var(--brand); font-weight: var(--fw-semibold); }
.toc-no {
  flex: none; width: 20px;
  font-family: var(--font-mono); color: var(--muted);
}
.toc-item.is-on .toc-no { color: var(--brand); }
@media (max-width: 1215px) {
  .toc { display: none; }
}

/* 小屏入口钮：玻璃圆钮，位于顶栏下方右侧 */
.toc-fab {
  position: fixed; right: 16px; top: 64px;
  z-index: calc(var(--z-nav) - 1);
  width: 44px; height: 44px;
  display: none; align-items: center; justify-content: center;
  border: none; border-radius: var(--r-full); cursor: pointer;
  background: var(--glass-bg);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  box-shadow: var(--shadow-pop);
  color: var(--ink-2);
}
.toc-fab .icon { width: 22px; height: 22px; }
@media (max-width: 1215px) {
  .toc-fab { display: inline-flex; }
}

/* 小屏抽屉：宽度收窄到内容量，列表行沿用大屏字号 */
.drawer.toc-drawer { width: min(300px, 86vw); }
.toc-drawer-body {
  flex: 1; overflow-y: auto;
  display: flex; flex-direction: column; gap: 2px;
  padding: 0 var(--sp-2) var(--sp-4);
}
.toc-drawer-item {
  display: flex; align-items: center; gap: var(--sp-2);
  height: 36px; padding: 0 var(--sp-2);
  border: none; border-radius: var(--r-sm);
  background: transparent; font: inherit; font-size: var(--fs-200);
  color: var(--ink-2); cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease), color var(--dur-micro) var(--ease);
}
.toc-drawer-item:hover { background: var(--state-hover); color: var(--ink); }
.toc-drawer-item.is-on { color: var(--brand); font-weight: var(--fw-semibold); }
.toc-drawer-item .toc-no { color: var(--muted); }
.toc-drawer-item.is-on .toc-no { color: var(--brand); }
</style>
