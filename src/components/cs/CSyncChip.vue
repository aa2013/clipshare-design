<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CProgressStatus from './CProgressStatus.vue';

/* 小屏顶栏同步 pill：胶囊壳 + 进度状态内容。
   点击交给宿主（打开同步面板）；完成态只留对勾，读屏文案随状态切换。 */
const props = defineProps<{
  done: number;
  total: number;
  percent: number;
}>();

const emit = defineEmits<{ click: [] }>();

const { t } = useI18n();
const ariaLabel = computed(() => (props.percent >= 100 ? t('sidebar.sync.done') : t('sidebar.sync.label')));
</script>

<template>
  <button class="c-sync-chip" type="button" :aria-label="ariaLabel" @click="emit('click')">
    <CProgressStatus :percent="percent" :aria-label="t('sidebar.sync.label')">
      <template #value>{{ done }}/{{ total }}</template>
    </CProgressStatus>
  </button>
</template>

<style scoped>
/* ink 8% 淡底胶囊（浮层内次级按钮底规范），按压轻缩反馈 */
.c-sync-chip {
  display: inline-flex;
  align-items: center;
  padding: var(--sp-1) var(--sp-2);
  border: none;
  border-radius: var(--r-full);
  background: color-mix(in srgb, var(--ink) 8%, transparent);
  color: var(--ink);
  font-size: var(--fs-100);
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease), transform var(--dur-micro) var(--ease);
}
.c-sync-chip:hover {
  background: color-mix(in srgb, var(--ink) 12%, transparent);
}
.c-sync-chip:active {
  transform: scale(0.94);
}
</style>
