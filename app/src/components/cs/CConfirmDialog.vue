<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CDialog from './CDialog.vue';
import { useConfirmDialog } from '../../composables/useConfirmDialog';

/* 全局确认弹窗宿主：页面挂一个，业务 useConfirmDialog().ask() 触发 */
const { t } = useI18n();
const { state, settle } = useConfirmDialog();
</script>

<template>
  <CDialog
    :open="state.open"
    :title="state.title || t('common.confirm')"
    :message="state.message"
    @update:open="settle(false)"
  >
    <template #default>
      <button class="btn tone-plain" type="button" @click="settle(false)">
        {{ t('common.cancel') }}
      </button>
      <button
        class="btn"
        :class="{ 'tone-danger': state.danger }"
        type="button"
        @click="settle(true)"
      >
        {{ state.confirmText || t('common.confirm') }}
      </button>
    </template>
  </CDialog>
</template>
