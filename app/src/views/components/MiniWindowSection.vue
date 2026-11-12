<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';
import CNavRail from '../../components/cs/CNavRail.vue';
import CDialog from '../../components/cs/CDialog.vue';
import CDrawer from '../../components/cs/CDrawer.vue';
import CConfirmDialog from '../../components/cs/CConfirmDialog.vue';
import CToastHost from '../../components/cs/CToastHost.vue';
import { useTheme } from '../../composables/useTheme';
import { useConfirmDialog } from '../../composables/useConfirmDialog';
import { useToast } from '../../composables/useToast';
import type { RailItem } from '../../components/cs/CNavRail.vue';

/* 迷你演示窗：浮层/Toast/FAB 在真实客户端窗口容器（.window）中的表现。
   结构对齐真实桌面壳：win-bar + rail + main + 浮层挂在 window 内。
   toast 走窗口自己的宿主槽（host-id="mini"）：本页还有页级宿主，
   不指定槽位时两条会同时渲染，出现"一次点击弹两条"。 */
const MINI_TOAST_HOST = 'mini';

const { t } = useI18n();
const { dark, toggle } = useTheme();
const { ask } = useConfirmDialog();
/* onConfirm 挂在页级「删除确认」按钮上，不在窗口组件树内，inject 解析不到窗口宿主，
   因此这里显式写死窗口槽，避免它落到页级槽、与窗口内宿主错位 */
const { toast } = useToast(MINI_TOAST_HOST);

const railKeys: ReadonlyArray<RailItem> = [
  { icon: 'history', label: 'component.rail.history' },
  { icon: 'devices', label: 'component.rail.devices' },
  { icon: 'send', label: 'component.rail.files' },
  { icon: 'rule', label: 'component.rail.rules' },
  { icon: 'settings', label: 'component.rail.settings' },
];
const railItems = computed(() => railKeys.map((item) => ({ ...item, label: t(item.label) })));

const railActive = ref(0);
const railExtended = ref(false);
const dlgOpen = ref(false);
const drwOpen = ref(false);
const drwWide = ref(false);

async function onConfirm(): Promise<void> {
  const yes = await ask({
    title: t('component.mini.confirmTitle'),
    message: t('component.mini.confirmMsg'),
    danger: true,
    confirmText: t('common.delete'),
  });
  toast(yes ? t('component.mini.confirmedYes') : t('component.mini.confirmedNo'), yes ? 'ok' : 'warn');
}
</script>

<template>
  <DemoSection :title="t('component.mini.title')" :desc="t('component.mini.desc')">
    <div class="demo-win-wrap">
      <div class="window window--desktop">
        <header class="win-bar">
          <div class="win-dots" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="win-brand"><span class="win-logo"></span><b>ClipShare</b></div>
          <div class="win-status"><span class="dot ok"></span>{{ t('component.mini.connected') }}</div>
          <button class="icon-btn icon-btn--sm" type="button" :aria-label="t('theme.toDark') + ' / ' + t('theme.toLight')" @click="toggle">
            <svg class="icon icon-sm"><use :href="dark ? '#i-light_mode' : '#i-dark_mode'" /></svg>
          </button>
        </header>
        <div class="win-body">
          <CNavRail v-model="railActive" v-model:extended="railExtended" :items="railItems">
            <template #prepend>
              <button
                class="icon-btn icon-btn--sm"
                type="button"
                :aria-label="t('component.rail.extend') + ' / ' + t('component.rail.collapse')"
                style="margin: 0 auto var(--sp-1)"
                @click="railExtended = !railExtended"
              >
                <svg class="icon icon-sm"><use href="#i-menu" /></svg>
              </button>
            </template>
          </CNavRail>
          <main class="main main--pad">
            <div class="mini-sec">
              <h4>{{ t('component.mini.overlays') }}</h4>
              <div class="demo-row">
                <button class="btn" type="button" @click="dlgOpen = true">{{ t('component.mini.openDlg') }}</button>
                <button class="btn" type="button" @click="drwOpen = true">{{ t('component.mini.openDrw') }}</button>
                <button class="btn tone-danger" type="button" @click="onConfirm">{{ t('component.mini.confirmBtn') }}</button>
                <button class="btn tone-plain" type="button" @click="toast(t('common.copied'), 'ok')">{{ t('component.mini.okToast') }}</button>
                <button class="btn tone-plain" type="button" @click="toast(t('component.mini.errToast'), 'err')">{{ t('component.mini.errToastBtn') }}</button>
              </div>
            </div>
            <div class="mini-sec">
              <h4>{{ t('component.mini.rows') }}</h4>
              <div class="card card--flush" style="padding: var(--sp-2)">
                <div class="row row--click" data-context="card">
                  <span class="app-ico"><svg class="icon bc-wechat"><use href="#b-wechat" /></svg></span>
                  <div class="grow">
                    <div class="ellipsis" style="font-size: var(--fs-200)">{{ t('component.rows.row1Title') }}</div>
                    <div class="muted" style="font-size: var(--fs-100)">{{ t('component.rows.row1Meta') }}</div>
                  </div>
                  <button class="icon-btn icon-btn--sm" type="button" data-copy="验证码 482913" :aria-label="t('common.copy')">
                    <svg class="icon icon-sm"><use href="#i-content_copy" /></svg>
                  </button>
                </div>
                <div class="row row--click" data-context="card">
                  <span class="app-ico"><svg class="icon bc-chrome"><use href="#b-chrome" /></svg></span>
                  <div class="grow">
                    <div class="ellipsis" style="font-size: var(--fs-200)">clipshare.coclyun.top/zh-CN…</div>
                    <div class="muted" style="font-size: var(--fs-100)">{{ t('component.rows.row2Meta') }}</div>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
        <button class="fab" type="button" :aria-label="t('component.mini.new')"><svg class="icon"><use href="#i-add" /></svg></button>

        <!-- 浮层宿主 = 本 .window（overlay 绝对定位覆盖窗口） -->
        <CDialog v-model:open="dlgOpen" :title="t('component.mini.dlgTitle')" :message="t('component.mini.dlgMsg')">
          <template #default="{ close }">
            <button class="btn tone-plain" type="button" @click="close">{{ t('common.cancel') }}</button>
            <button class="btn" type="button" @click="close(); toast(t('component.mini.exported'), 'ok')">{{ t('component.mini.dlgOk') }}</button>
          </template>
        </CDialog>

        <CDrawer v-model:open="drwOpen" :title="t('component.mini.drwTitle')" :wide="drwWide">
          <p style="font-size: var(--fs-300)">{{ t('component.mini.drwBody') }}</p>
          <p class="muted" style="font-size: var(--fs-200)">{{ t('component.mini.drwMeta') }}</p>
          <div class="card"><p>{{ t('component.rows.row1Title') }}</p></div>
          <template #footer="{ close }">
            <button class="icon-btn" type="button" :aria-label="t('component.mini.toggleWide')" @click="drwWide = !drwWide">
              <svg class="icon"><use href="#i-unfold_more" /></svg>
            </button>
            <button class="btn" type="button" @click="close">{{ t('common.confirm') }}</button>
          </template>
        </CDrawer>

        <CConfirmDialog />
        <CToastHost :host-id="MINI_TOAST_HOST" />
      </div>
    </div>
  </DemoSection>
</template>

<style scoped>
.grow {
  flex: 1;
  min-width: 0;
}
</style>
