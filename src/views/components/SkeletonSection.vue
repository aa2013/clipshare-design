<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import CSkeleton from '../../components/cs/CSkeleton.vue';
import DemoSection from '../../components/cs/DemoSection.vue';

/* 骨架屏演示：基础形状 / 任意轮廓 / 组合卡片。
   自定义轮廓优先用 class 覆盖宽高与圆角，验证形状不受组件默认值限制。 */
const { t } = useI18n();
</script>

<template>
  <DemoSection :title="t('component.skeleton.title')" :desc="t('component.skeleton.desc')">
    <div class="skel-grid">
      <div class="skel-demo">
        <h4 class="skel-title">{{ t('component.skeleton.basic') }}</h4>
        <div class="skel-lines">
          <CSkeleton :height="12" />
          <CSkeleton width="72%" :height="12" />
          <CSkeleton width="45%" :height="12" />
        </div>
        <div class="skel-shapes">
          <div class="skel-shape">
            <CSkeleton :width="40" :height="40" circle />
            <span>{{ t('component.skeleton.circle') }}</span>
          </div>
          <div class="skel-shape">
            <CSkeleton :width="40" :height="40" :radius="10" />
            <span>{{ t('component.skeleton.square') }}</span>
          </div>
          <div class="skel-shape">
            <CSkeleton :width="72" :height="24" radius="var(--r-full)" />
            <span>{{ t('component.skeleton.pill') }}</span>
          </div>
        </div>
      </div>

      <div class="skel-demo">
        <h4 class="skel-title">{{ t('component.skeleton.custom') }}</h4>
        <div class="skel-custom">
          <!-- 宽高与轮廓全部由 class 覆盖，不传 props -->
          <CSkeleton class="skel-file" />
          <div class="skel-custom-lines">
            <CSkeleton width="82%" :height="11" />
            <CSkeleton width="56%" :height="11" />
            <CSkeleton width="68%" :height="11" />
          </div>
        </div>
        <p class="skel-note">{{ t('component.skeleton.customNote') }}</p>
      </div>

      <div class="skel-demo is-wide">
        <h4 class="skel-title">{{ t('component.skeleton.composite') }}</h4>
        <div class="skel-card-demo">
          <CSkeleton :width="36" :height="36" />
          <div class="skel-card-lines">
            <CSkeleton width="62%" :height="11" />
            <CSkeleton width="38%" :height="9" />
          </div>
          <CSkeleton class="skel-thumb" />
        </div>
      </div>
    </div>
  </DemoSection>
</template>

<style scoped>
.skel-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: var(--sp-6);
}
.skel-demo {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}
.skel-demo.is-wide {
  grid-column: 1 / -1;
}
.skel-title {
  font-size: var(--fs-200);
  font-weight: var(--fw-semibold);
  color: var(--muted);
}
.skel-lines {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.skel-shapes {
  display: flex;
  align-items: flex-end;
  gap: var(--sp-5);
}
.skel-shape {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-2);
  font-size: var(--fs-100);
  color: var(--muted);
}
.skel-custom {
  display: flex;
  align-items: center;
  gap: var(--sp-5);
}
/* 非对称圆角 + 切角，验证扫光会跟随轮廓裁切 */
.skel-file {
  width: 96px;
  height: 64px;
  border-radius: 12px 4px 12px 4px;
  clip-path: polygon(0 0, 100% 0, 100% 72%, 78% 100%, 0 100%);
}
.skel-custom-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.skel-note {
  font-size: var(--fs-100);
  color: var(--muted);
}
.skel-card-demo {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.skel-card-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.skel-thumb {
  width: 64px;
  height: 40px;
  border-radius: var(--r-sm) var(--r-sm) var(--r-sm) 2px;
}
</style>
