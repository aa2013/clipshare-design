<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CDeviceTag from '../../components/cs/CDeviceTag.vue';
import CPopover from '../../components/cs/CPopover.vue';
import DemoSection from '../../components/cs/DemoSection.vue';
import { useToast } from '../../composables/useToast';

/* 设备状态与浮层：在线数标签的两态（有设备 / 无设备）+ 点击展开的设备清单 Popover。
   演示数据沿用侧栏那批设备，只是把条目写在本节里，组件库不依赖页面级数据模块。 */
const { t } = useI18n();
const { toast } = useToast();

/** 演示用在线设备：品牌名对应 simple-icons 雪碧图 #b-<platform> */
const DEVICES = [
  { key: 'd3', platform: 'windows', protocol: 'sidebar.devices.proto.relay', current: true },
  { key: 'd2', platform: 'apple', protocol: 'sidebar.devices.proto.relay', current: false },
  { key: 'd1', platform: 'android', protocol: 'sidebar.devices.proto.webdav', current: false },
] as const;

/** 在线数：按演示清单长度算，避免两处数字对不上 */
const onlineCount = computed(() => DEVICES.length);
</script>

<template>
  <DemoSection :title="t('component.device.title')" :desc="t('component.device.desc')">
    <div class="demo-row">
      <div class="demo-item">
        <span class="demo-label">{{ t('component.device.online') }}</span>
        <!-- 有设备：8px 圆角外框 + 图标 + 数量，点击展开清单 -->
        <CPopover align="start" trigger-class="demo-device-trigger" panel-class="demo-device-panel">
          <template #trigger>
            <CDeviceTag :count="onlineCount" />
          </template>

          <div class="demo-devices">
            <div class="demo-devices-head">{{ t('sidebar.devices.title') }}</div>
            <div v-for="device in DEVICES" :key="device.key" class="demo-device">
              <span class="app-ico demo-device-ico">
                <svg class="icon" aria-hidden="true"><use :href="`#b-${device.platform}`" /></svg>
              </span>
              <span class="demo-device-main">
                <b>{{ t(`sidebar.device.${device.key}`) }}</b>
                <span class="muted">{{ t(device.protocol) }}</span>
              </span>
              <span v-if="device.current" class="chip chip--static demo-device-tag">{{ t('sidebar.devices.thisDevice') }}</span>
              <span v-else class="dot ok" aria-hidden="true"></span>
            </div>
            <button class="demo-devices-more" type="button" @click="toast(t('sidebar.action.open'), 'ok')">
              {{ t('sidebar.devices.manage') }}
              <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron_right" /></svg>
            </button>
          </div>
        </CPopover>
      </div>

      <div class="demo-item">
        <span class="demo-label">{{ t('component.device.offline') }}</span>
        <!-- 无设备：数字与右侧留白一并消失，外框转浅灰 -->
        <CDeviceTag :count="0" :label="t('component.device.offline')" />
      </div>

      <div class="demo-item">
        <span class="demo-label">{{ t('component.device.many') }}</span>
        <CDeviceTag :count="12" />
      </div>
    </div>
  </DemoSection>
</template>

<style scoped>
.demo-item {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.demo-label {
  font-size: var(--fs-100);
  color: var(--muted);
  min-width: 56px;
}
/* 触发器只补命中区，外框由 CDeviceTag 自己画 */
.demo-device-trigger:hover,
.demo-device-trigger.is-open {
  background: var(--brand-soft);
  border-radius: 8px;
}
/* 面板与列表都渲染在 CPopover 内部，是子组件的 DOM，
   scoped 选择器不会命中——统一用 :deep() 穿透。
   面板底色取 72% 面板色：品牌色图标压在 0.22 默认玻璃上会发花 */
:deep(.demo-device-panel) {
  background: color-mix(in srgb, var(--panel-bg) 72%, transparent);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
  backdrop-filter: blur(var(--glass-blur)) saturate(var(--glass-saturate));
}
:deep(.demo-devices) {
  min-width: 232px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
:deep(.demo-devices-head) {
  padding: var(--sp-1) var(--sp-2) var(--sp-2);
  font-size: var(--fs-100);
  font-weight: var(--fw-semibold);
  color: var(--muted);
}
:deep(.demo-device) {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-1) var(--sp-2);
  border-radius: var(--r-sm);
}
:deep(.demo-device-ico) {
  width: 24px;
  height: 24px;
}
:deep(.demo-device-ico .icon) {
  width: 14px;
  height: 14px;
}
:deep(.demo-device-main) {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  line-height: var(--lh-snug);
}
:deep(.demo-device-main b) {
  font-size: var(--fs-200);
  font-weight: var(--fw-medium);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
:deep(.demo-device-main .muted) {
  font-size: var(--fs-100);
}
:deep(.demo-device-tag) {
  flex: none;
  height: 18px;
  font-size: 10px;
  padding: 0 var(--sp-1);
}
:deep(.demo-device .dot) {
  flex: none;
  width: 6px;
  height: 6px;
}
:deep(.demo-devices-more) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
  margin-top: var(--sp-1);
  padding: var(--sp-2) var(--sp-2) var(--sp-1);
  border-top: 1px solid var(--line);
  font-size: var(--fs-100);
  color: var(--muted);
  cursor: pointer;
  transition: color var(--dur-micro) var(--ease);
}
:deep(.demo-devices-more:hover) {
  color: var(--brand);
}
:deep(.demo-devices-more .icon) {
  width: 14px;
  height: 14px;
}
</style>
