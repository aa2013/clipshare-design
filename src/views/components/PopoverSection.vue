<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CPopover from '../../components/cs/CPopover.vue';
import DemoSection from '../../components/cs/DemoSection.vue';
import { useToast, type ToastType } from '../../composables/useToast';

/* 独立 Popover 分节：起点/终点对齐两组示例，面板内容分别是操作菜单与单选列表。
   之前只在「设备状态」里出现，浮层本身的材质与关闭行为没有独立评审入口。 */
const { t } = useI18n();
const { toast } = useToast();

interface DemoMenuItem {
  icon: string;
  labelKey: string;
  toastKey: string;
  type?: ToastType;
  danger?: boolean;
  sep?: boolean;
}

const MENU_ITEMS: ReadonlyArray<DemoMenuItem> = [
  { icon: 'open_in_new', labelKey: 'common.open', toastKey: 'component.menu.opened' },
  { icon: 'content_copy', labelKey: 'common.copy', toastKey: 'common.copied' },
  { icon: 'keep', labelKey: 'component.menu.pin', toastKey: 'component.menu.pinned' },
  { icon: '', labelKey: '', toastKey: '', sep: true },
  { icon: 'delete', labelKey: 'common.delete', toastKey: 'component.menu.deleted', type: 'err', danger: true },
];

/** 类别单选：用现有 select 文案，避免为演示再造一套标签 */
const KIND_OPTIONS = [
  { value: 'all', labelKey: 'component.select.cat.all', icon: 'sort' },
  { value: 'text', labelKey: 'component.select.cat.text', icon: 'text_snippet' },
  { value: 'image', labelKey: 'component.select.cat.image', icon: 'image' },
  { value: 'file', labelKey: 'component.select.cat.file', icon: 'folder' },
] as const;

type KindValue = (typeof KIND_OPTIONS)[number]['value'];
const kind = ref<KindValue>('all');
const kindLabel = computed(() => t(KIND_OPTIONS.find((option) => option.value === kind.value)!.labelKey));

function pick(close: () => void, item: DemoMenuItem): void {
  close();
  toast(t(item.toastKey), item.type ?? 'ok');
}

function pickKind(close: () => void, value: KindValue): void {
  kind.value = value;
  close();
  toast(t('component.popover.pick', { label: t(KIND_OPTIONS.find((option) => option.value === value)!.labelKey) }), 'ok');
}
</script>

<template>
  <DemoSection :title="t('component.popover.title')" :desc="t('component.popover.desc')">
    <div class="popover-demos">
      <!-- 起点对齐：面板左缘贴触发器 -->
      <div class="popover-demo">
        <span class="demo-label">{{ t('component.popover.start') }}</span>
        <CPopover
          align="start"
          trigger-class="icon-btn icon-btn--sm"
          :trigger-label="t('component.menu.more')"
        >
          <template #trigger>
            <svg class="icon icon-sm" aria-hidden="true"><use href="#i-more_horiz" /></svg>
          </template>

          <template #default="{ close }">
            <template v-for="(item, index) in MENU_ITEMS" :key="index">
              <div v-if="item.sep" class="menu-sep" aria-hidden="true"></div>
              <div
                v-else
                class="menu-item"
                :class="{ danger: item.danger }"
                role="menuitem"
                tabindex="0"
                @click="pick(close, item)"
                @keydown.enter="pick(close, item)"
              >
                <svg class="icon" aria-hidden="true"><use :href="`#i-${item.icon}`" /></svg>
                <span>{{ t(item.labelKey) }}</span>
              </div>
            </template>
          </template>
        </CPopover>
      </div>

      <!-- 终点对齐：面板右缘贴触发器，适合贴右边界的操作入口 -->
      <div class="popover-demo">
        <span class="demo-label">{{ t('component.popover.end') }}</span>
        <CPopover align="end" trigger-class="chip">
          <template #trigger>
            <svg class="icon" aria-hidden="true"><use href="#i-filter_alt" /></svg>
            <span>{{ kindLabel }}</span>
          </template>

          <template #default="{ close }">
            <div
              v-for="option in KIND_OPTIONS"
              :key="option.value"
              class="menu-item"
              :class="{ 'is-checked': kind === option.value }"
              role="menuitemradio"
              :aria-checked="kind === option.value"
              tabindex="0"
              @click="pickKind(close, option.value)"
              @keydown.enter="pickKind(close, option.value)"
            >
              <svg class="icon" aria-hidden="true"><use :href="`#i-${option.icon}`" /></svg>
              <span>{{ t(option.labelKey) }}</span>
              <svg v-if="kind === option.value" class="icon popover-check" aria-hidden="true"><use href="#i-check" /></svg>
            </div>
          </template>
        </CPopover>
      </div>
    </div>
  </DemoSection>
</template>

<style scoped>
/* 两个示例横向排布，窄屏自动换行；触发器与标签基线对齐 */
.popover-demos {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-8);
}
.popover-demo {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.demo-label {
  font-size: var(--fs-100);
  color: var(--muted);
  min-width: 56px;
}
/* 选中项只加勾选标记，不叠选中底色，避免与 hover 灰底打架 */
.popover-check {
  margin-left: auto;
  color: var(--brand);
}
</style>
