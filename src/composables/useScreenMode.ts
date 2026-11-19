import { ref } from 'vue';

export type ScreenMode = 'large' | 'small';

/** 大屏/小屏页签状态：每次进入页面（挂载）按视口宽度初始化——小屏以 720px 为界
    （AGENTS.md 小屏基准断点）。不持久化，刷新即按当前宽度重新判定。 */
export function useScreenMode() {
  return ref<ScreenMode>(window.innerWidth < 720 ? 'small' : 'large');
}
