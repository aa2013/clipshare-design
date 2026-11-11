<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ClipItem } from './sidebarData';

/* 侧栏双行数据卡：来源图标 + 两行内容 + 元信息（设备 · 时间 · 大小）。
   比组件库的 .row 多一行元信息，高度固定不随内容自适应（design.md 1.2 第 10 条）。
   copyable 控制是否常显复制键：图标轨方案的面板较窄，只保留 hover 反馈。 */
const props = withDefaults(
  defineProps<{
    item: ClipItem;
    active?: boolean;
    copyable?: boolean;
    /** 元信息文本（已本地化），由调用方按方案给出句式 */
    meta: string;
    /** 正文文本（已本地化） */
    text: string;
    /** 标签展示名（已本地化） */
    tags?: ReadonlyArray<string>;
  }>(),
  { active: false, copyable: false, tags: () => [] },
);

const emit = defineEmits<{
  select: [];
  copy: [];
}>();

const { t } = useI18n();

/** 图片条目用渐变占位块替代真实截图 */
const isImage = computed(() => props.item.kind === 'image');
</script>

<template>
  <div
    class="clip-card"
    :class="{ 'is-on': active }"
    role="button"
    tabindex="0"
    @click="emit('select')"
    @keydown.enter.prevent="emit('select')"
  >
    <span v-if="!isImage" class="app-ico">
      <svg class="icon" :class="`bc-${item.source}`" aria-hidden="true"><use :href="`#b-${item.source}`" /></svg>
    </span>
    <span v-else class="clip-thumb" aria-hidden="true"></span>
    <div class="clip-main">
      <div class="clip-line">
        <span class="clip-text">{{ text }}</span>
      </div>
      <div class="clip-meta">
        <svg v-if="item.pinned" class="icon icon-sm" aria-hidden="true" style="width: 12px; height: 12px; color: var(--brand)">
          <use href="#i-keep-fill" />
        </svg>
        <span class="ellipsis">{{ meta }}</span>
        <svg
          v-if="item.sync === 'pending'"
          class="icon icon-sm"
          aria-hidden="true"
          style="width: 12px; height: 12px; color: var(--warning)"
        >
          <use href="#i-cloud_off" />
        </svg>
      </div>
      <div v-if="tags.length" class="sb-chips" style="padding: 0; gap: 2px">
        <span v-for="tag in tags" :key="tag" class="chip chip--static" style="font-size: 11px">{{ tag }}</span>
      </div>
    </div>
    <div v-if="copyable" class="clip-acts">
      <button
        class="icon-btn icon-btn--sm"
        type="button"
        :aria-label="t('common.copy')"
        @click.stop="emit('copy')"
      >
        <svg class="icon icon-sm"><use href="#i-content_copy" /></svg>
      </button>
    </div>
  </div>
</template>
