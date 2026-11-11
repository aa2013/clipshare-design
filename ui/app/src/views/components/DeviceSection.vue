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
        <CPopover align="start" trigger-class="demo-device-trigger" panel-class="pop-devices-panel">
          <template #trigger>
            <CDeviceTag :count="onlineCount" />
          </template>

          <div class="pop-devices">
            <div class="pop-devices-head">{{ t('sidebar.devices.title') }}</div>
            <div v-for="device in DEVICES" :key="device.key" class="pop-device">
              <span class="app-ico pop-device-ico">
                <svg class="icon" aria-hidden="true"><use :href="`#b-${device.platform}`" /></svg>
              </span>
              <span class="pop-device-main">
                <b>{{ t(`sidebar.device.${device.key}`) }}</b>
                <span class="muted">{{ t(device.protocol) }}</span>
              </span>
              <span v-if="device.current" class="chip chip--static pop-device-tag">{{ t('sidebar.devices.thisDevice') }}</span>
              <span v-else class="dot ok" aria-hidden="true"></span>
            </div>
            <button class="pop-devices-more" type="button" @click="toast(t('sidebar.action.open'), 'ok')">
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
</style>