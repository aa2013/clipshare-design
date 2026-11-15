<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

/* 历史数据卡片：design.md 1.2 十要素，垂直三段布局——
   顶行「来源 + 标签 ｜ 提取切换 + 复制」；中段内容；底行「未同步 ｜ 设备 · 时间 · 大小」。
   来源可能为空（用户清除或未识别）：空时不渲染品牌图标，避免出现破图/空方块。
   高度固定（--hc-h）不自适应；内容两行截断；复制键常态化显示（1.2.9）。
   右键菜单由页面注册（data-context 按置顶态切换），卡片只携带 data-id。 */
export interface HistoryCardItem {
  id: number;
  /** 内容类型：文本 / 图片 / 文件 / 短信 */
  kind: 'text' | 'image' | 'file' | 'sms';
  /** 来源 app：simple-icons 品牌名；空串 = 来源未知/已清除 */
  source: string;
  device: string;
  time: string;
  size: string;
  tags: ReadonlyArray<string>;
  pinned?: boolean;
  unsynced?: boolean;
  /** 提取后内容 */
  text: string;
  /** 原始内容 */
  raw: string;
  /** 实际日期（yyyy-MM-dd）：供页面日期范围过滤使用 */
  date: string;
  /** 设备键（sidebar.device.*）：供页面按设备过滤使用 */
  deviceKey: string;
  /** 标签键（sidebar.tags.*）：供页面快捷栏过滤使用 */
  tagKeys: ReadonlyArray<string>;
}

const props = withDefaults(
  defineProps<{
    item: HistoryCardItem;
    active?: boolean;
    /** true 展示原始内容，false 展示提取后内容（默认） */
    raw?: boolean;
    /** 多选模式：右上勾标（操作钮让位），卡片淡底随 selected 变化 */
    selectable?: boolean;
    selected?: boolean;
  }>(),
  { active: false, raw: false, selectable: false, selected: false },
);

defineEmits<{ select: []; copy: []; toggleRaw: [] }>();

const { t } = useI18n();

const isImage = computed(() => props.item.kind === 'image');
const isFile = computed(() => props.item.kind === 'file');
/** 来源为空：无 app 信息可展示，用通用剪贴板图标占位（不渲染破图） */
const hasSource = computed(() => !!props.item.source);

/** 展示文本：原始模式给原始串，提取模式给提取后内容 */
const display = computed(() => (props.raw ? props.item.raw : props.item.text));

/** 文件态的文件名：原始模式取路径末段 */
const fileName = computed(() => {
  const source = props.raw ? props.item.raw : props.item.text;
  return source.split('/').pop() || source;
});

/** 切换按钮的提示与目标：点一下换成另一种视图 */
const toggleTitle = computed(() => (props.raw ? t('pages.card.toExtracted') : t('pages.card.toRaw')));
</script>

<template>
  <article
    class="history-card"
    :class="{ 'is-on': active, 'is-selecting': selectable, 'is-selected': selectable && selected }"
    role="button"
    tabindex="0"
    @click="$emit('select')"
    @keydown.enter.prevent="$emit('select')"
  >
    <!-- 顶行：来源 + 标签 ｜ 提取切换 + 复制（多选时让位右上勾标） -->
    <div class="hc-top">
      <span class="hc-source" :class="{ 'is-none': !hasSource }" :title="hasSource ? '' : t('pages.card.noSource')">
        <svg v-if="hasSource" class="icon" aria-hidden="true"><use :href="`#b-${item.source}`" /></svg>
        <svg v-else class="icon" aria-hidden="true"><use href="#i-content_paste" /></svg>
      </span>
      <!-- 7 置顶：仅置顶时显示，紧跟来源之后 -->
      <svg v-if="item.pinned" class="icon hc-pin" aria-hidden="true"><use href="#i-keep-fill" /></svg>
      <!-- 3 标签列表 -->
      <span v-if="item.tags.length" class="hc-tags">
        <span v-for="tag in item.tags" :key="tag" class="chip chip--static hc-chip">#{{ tag }}</span>
      </span>
      <span class="hc-flex" aria-hidden="true"></span>
      <!-- 多选勾标：占操作钮位（右上），未选淡圆、选中实心勾；点击统一落在卡片 -->
      <span v-if="selectable" class="hc-mark" :class="{ 'is-on': selected }" aria-hidden="true">
        <svg v-if="selected" class="icon" aria-hidden="true"><use href="#i-check" /></svg>
      </span>
      <button
        v-if="!selectable"
        class="icon-btn icon-btn--sm"
        type="button"
        :title="toggleTitle"
        :aria-label="toggleTitle"
        @click.stop="$emit('toggleRaw')"
      >
        <svg class="icon" aria-hidden="true"><use :href="raw ? '#i-notes' : '#i-code'" /></svg>
      </button>
      <!-- 9 复制：常态化显示（design.md 1.2.9） -->
      <button
        v-if="!selectable"
        class="icon-btn icon-btn--sm"
        type="button"
        :title="t('pages.card.copy')"
        :aria-label="t('pages.card.copy')"
        @click.stop="$emit('copy')"
      >
        <svg class="icon" aria-hidden="true"><use href="#i-content_copy" /></svg>
      </button>
    </div>

    <!-- 中段：内容（文本两行截断 / 图片 / 文件名） -->
    <div class="hc-body">
      <!-- 图片显示图片 -->
      <span v-if="isImage" class="hc-thumb" aria-hidden="true"></span>
      <!-- 文件：图标 + 文件名 -->
      <template v-else-if="isFile">
        <svg class="icon hc-file-ico" aria-hidden="true"><use href="#i-folder" /></svg>
        <p class="hc-text">{{ fileName }}</p>
      </template>
      <p v-else class="hc-text">{{ display }}</p>
    </div>

    <!-- 底行：未同步（仅未同步时显示）｜ 设备 · 时间 · 大小 -->
    <div class="hc-meta">
      <!-- 6 同步状态：图标即可，文字省给窄列 -->
      <span v-if="item.unsynced" class="hc-unsync" :title="t('pages.card.unsynced')">
        <svg class="icon icon-sm" aria-hidden="true"><use href="#i-cloud_off" /></svg>
      </span>
      <span class="hc-meta-text">{{ item.device }} · {{ item.time }} · {{ item.size }}</span>
    </div>
  </article>
</template>

<style scoped>
.history-card {
  /* 点击反馈只用水波纹（design.md 1.3.1），不做底色变化；
     relative + overflow hidden 是水波纹的宿主前提；
     flex: none 防止在单列 flex 列表里被压缩（多列 grid 不存在此问题） */
  position: relative;
  overflow: hidden;
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
  height: 92px;
  box-sizing: border-box;
  padding: var(--sp-2) var(--sp-3);
  border-radius: var(--r);
  /* 试验：卡片改毛玻璃，透出主区 mesh 底色（与浮层同一份玻璃语言） */
  background: color-mix(in srgb, var(--surface) 40%, transparent);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease);
}
.history-card:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 1px;
}

/* 顶行：来源 + 置顶 + 标签靠左，操作钮靠右 */
.hc-top {
  flex: none;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-width: 0;
}
/* 来源：品牌标原色；为空时通用图标压灰，不渲染破图 */
.hc-source {
  flex: none;
  display: flex;
  align-items: center;
}
.hc-source .icon {
  width: 14px;
  height: 14px;
}
.hc-source.is-none .icon {
  color: var(--faint);
}
.hc-pin {
  flex: none;
  width: 12px;
  height: 12px;
  color: var(--brand);
}
.hc-tags {
  display: flex;
  gap: var(--sp-1);
  min-width: 0;
  overflow: hidden;
}
.hc-chip {
  /* 16px/10px 时标签弱成一条细纹，与 14px 来源图标不成比例；提到 fs-100 档才读得清 */
  height: 20px;
  padding: 0 var(--sp-2);
  font-size: var(--fs-100);
  font-weight: var(--fw-medium);
  /* 品牌淡底：比选中 chip 的实色 brand-soft 弱一档（70% 混透明），
     在玻璃卡上有明确色彩又不抢「选中」语义；文字用 brand 文字档 */
  color: var(--brand);
  background: color-mix(in srgb, var(--brand-soft) 70%, transparent);
}
.hc-chip:hover {
  /* 展示态不响应悬停，锁住淡底不被 .chip--static:hover 翻成灰底 */
  background: color-mix(in srgb, var(--brand-soft) 70%, transparent);
}
.hc-flex {
  flex: 1;
}

/* 中段：内容占满剩余高度，两行截断 */
.hc-body {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}
.hc-text {
  flex: 1;
  min-width: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: var(--fs-200);
  line-height: var(--lh-snug);
  color: var(--ink);
}
.hc-file-ico {
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--muted);
}
/* 图片缩略：渐变占位（无真实截图素材） */
.hc-thumb {
  flex: none;
  width: 72px;
  height: 34px;
  border-radius: var(--r-sm);
  background: linear-gradient(135deg, var(--grad-a), var(--grad-b));
  opacity: 0.85;
}

/* 底行：未同步图标 + 设备 · 时间 · 大小 */
.hc-meta {
  flex: none;
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-width: 0;
  font-size: var(--fs-100);
  color: var(--muted);
  white-space: nowrap;
}
.hc-unsync {
  flex: none;
  display: inline-flex;
  color: var(--warning);
}
.hc-unsync .icon {
  width: 12px;
  height: 12px;
}
.hc-meta-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* 横滑手势：随手势平移不做过渡，释放后挂过渡类滑回原位 */
.history-card.is-swiping {
  transition: none;
  z-index: 1;
}
.history-card.is-snapping {
  transition: transform var(--dur-micro) var(--ease);
}
/* 多选：右上勾标占操作钮位（不遮来源图标），未选淡圆、选中实心 brand-fill + on-brand 勾；
   选中卡片另铺 brand-soft 淡底 */
.hc-mark {
  flex: none;
  width: 20px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--r-full);
  background: color-mix(in srgb, var(--ink) 10%, transparent);
  color: var(--on-brand);
  transition: background-color var(--dur-micro) var(--ease);
}
.hc-mark .icon {
  width: 14px;
  height: 14px;
}
.hc-mark.is-on {
  background: var(--brand-fill);
}
.history-card.is-selected {
  background: color-mix(in srgb, var(--brand-soft) 55%, transparent);
}
</style>
