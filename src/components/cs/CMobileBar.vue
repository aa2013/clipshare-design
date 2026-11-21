<script setup lang="ts">
/* 移动端顶栏：图标（节语义）或品牌标 + 标题居左，动作插槽居右；
   小屏惯例标题跟随当前节，切换时整组轻淡入出；不描边，靠留白分层。 */
withDefaults(defineProps<{ title: string; logo?: boolean; icon?: string }>(), { logo: true, icon: '' });
</script>

<template>
  <header class="mobile-bar">
    <Transition name="mb-bar-swap" mode="out-in">
      <div :key="icon + title" class="mobile-bar-brand">
        <svg v-if="icon" class="icon mobile-bar-ico" aria-hidden="true"><use :href="icon" /></svg>
        <span v-else-if="logo" class="mobile-bar-logo" aria-hidden="true"></span>
        <b>{{ title }}</b>
      </div>
    </Transition>
    <div class="mobile-bar-side">
      <slot name="trailing" />
    </div>
  </header>
</template>

<style scoped>
.mobile-bar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
  min-height: 44px;
  padding: var(--sp-1) var(--sp-4);
}
.mobile-bar-brand {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}
/* 节图标：品牌文字档（强调图标规范），与标题同组淡入出 */
.mobile-bar-ico {
  color: var(--brand);
}
.mobile-bar-logo {
  width: var(--sp-5);
  height: var(--sp-5);
  border-radius: var(--r-sm);
  background: linear-gradient(135deg, var(--grad-a), var(--grad-b));
}
.mobile-bar-brand b {
  font-size: var(--fs-300);
  font-weight: var(--fw-semibold);
}
.mobile-bar-side {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-width: 0;
}
.mb-bar-swap-enter-active,
.mb-bar-swap-leave-active {
  transition: opacity var(--dur-micro) var(--ease), transform var(--dur-micro) var(--ease);
}
.mb-bar-swap-enter-from {
  opacity: 0;
  transform: translateY(3px);
}
.mb-bar-swap-leave-to {
  opacity: 0;
}
</style>
