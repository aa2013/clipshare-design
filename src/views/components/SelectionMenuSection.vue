<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import DemoSection from '../../components/cs/DemoSection.vue';
import CSelectionMenu, { type SelectionAction } from '../../components/cs/CSelectionMenu.vue';
import { useClipboard } from '../../composables/useClipboard';
import { useToast } from '../../composables/useToast';

/* 全选是真实行为（扩选整段后菜单会重新定位到整段上方）；复制把选中文本写入剪贴板；
   分词/分享在原型阶段以 toast 反馈，与其他分节的演示口径一致。 */
const { t } = useI18n();
const { toast } = useToast();
const { copy } = useClipboard();
const textEl = ref<HTMLParagraphElement | null>(null);

async function copySelection(): Promise<void> {
  const text = window.getSelection()?.toString() ?? '';
  if (!text) return;
  const ok = await copy(text);
  toast(t(ok ? 'common.copied' : 'component.selectionMenu.copyFailed'), ok ? 'ok' : 'err');
}

function selectAll(): void {
  const el = textEl.value;
  const sel = window.getSelection();
  if (!el || !sel) return;
  const range = document.createRange();
  range.selectNodeContents(el);
  sel.removeAllRanges();
  sel.addRange(range);
}

const actions: SelectionAction[] = [
  { icon: 'content_copy', labelKey: 'common.copy', onClick: () => void copySelection() },
  { icon: 'select_all', labelKey: 'component.selectionMenu.selectAll', onClick: selectAll },
  { icon: 'spellcheck', labelKey: 'component.selectionMenu.tokenize', onClick: () => toast(t('component.selectionMenu.tokenized'), 'ok') },
  { icon: 'share', labelKey: 'component.selectionMenu.share', onClick: () => toast(t('component.selectionMenu.shared'), 'ok') },
];
</script>

<template>
  <DemoSection :title="t('component.selectionMenu.title')" :desc="t('component.selectionMenu.desc')">
    <CSelectionMenu :actions="actions" class="sel-panel">
      <p ref="textEl" class="sel-text">{{ t('component.selectionMenu.sample') }}</p>
    </CSelectionMenu>
    <p class="sel-note">{{ t('component.selectionMenu.note') }}</p>
  </DemoSection>
</template>

<style scoped>
.sel-panel {
  max-width: 460px;
  padding: var(--sp-4);
  border-radius: var(--r);
  background: var(--surface-2);
}
.sel-text {
  font-size: var(--fs-200);
  line-height: var(--lh-normal);
  color: var(--ink);
}
.sel-note {
  margin-top: var(--sp-3);
  color: var(--muted);
  font-size: var(--fs-100);
}
</style>
