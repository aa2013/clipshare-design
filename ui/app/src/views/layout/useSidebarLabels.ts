import { createI18n, useI18n } from 'vue-i18n';
import zhCN from '../../i18n/locales/zh-CN.json';

/* 侧栏原型的本地化小工具：只负责"枚举 → 文案"的转换。
   做成组合函数而非窗口壳的插槽 props，是因为模板插槽不能与 v-slot 并存；
   调用方必须在窗口组件的 setup 顶层调用一次（inject 依赖组件上下文）。 */

export function useSidebarLabels() {
  const scope = useI18n({ useScope: 'global' });

  /** 全局 i18n 尚未装上时的兜底（单测/孤立挂载），按中文消息取值 */
  const translate = (key: string, named?: Record<string, unknown>): string => {
    const ctx = scope ?? createI18n({ legacy: false, locale: 'zh-CN', messages: { 'zh-CN': zhCN } }).global;
    return named ? ctx.t(key, named) : ctx.t(key);
  };

  /** 条目正文：文本类展示截取后的内容，图片/文件各自给占位与文件名 */
  const clipText = (item: { id: number; kind: string }): string => translate(`sidebar.clip.${item.kind}.t${item.id}`);

  /** 条目元信息（设备 · 时间 · 大小） */
  const clipMeta = (item: { time: string; device: string; size: string }): string =>
    translate(`sidebar.meta.${item.time}`, {
      device: translate(`sidebar.device.${item.device}`),
      size: translate(`sidebar.size.${item.size}`),
    });

  /** 标签展示名：工作/链接复用组件库徽标键，收藏是本页新增键 */
  const tagLabel = (tag: string): string =>
    translate(tag === 'fav' ? 'sidebar.tags.fav' : `component.chips.tag${tag === 'work' ? 'Work' : 'Link'}`);

  const t = (key: string, named?: Record<string, unknown>): string => translate(key, named);

  return { t, clipText, clipMeta, tagLabel };
}
