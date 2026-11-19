<script setup lang="ts">
/* 移动端顶栏：品牌标 + 标题居左，动作插槽居右；不描边，靠留白分层。 */
withDefaults(defineProps<{ title: string; logo?: boolean }>(), { logo: true });
</script>

<template>
  <header class="mobile-bar">
    <div class="mobile-bar-brand">
      <span v-if="logo" class="mobile-bar-logo" aria-hidden="true"></span>
      <b>{{ title }}</b>
    </div>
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
</style>
