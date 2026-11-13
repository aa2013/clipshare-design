import { nextTick, onBeforeUnmount, ref, type Ref } from 'vue';
import { pushOverlayClose, removeOverlayClose } from './useOverlayStack';

/* 锚定浮层：贴着触发区上方/下方展开，空间不足时翻转并夹到 .window（无窗则视口）内。
   本文件只管「浮层怎么出现、怎么定位、怎么关闭」，不关心面板内容。
   所有关闭路径都收敛到 close()：外部按下、Esc、滚动、卸载、业务主动收起；
   这样浮层栈、document 监听与 ResizeObserver 只在一个地方收尾。 */

interface AnchoredPopoverOptions {
  /** 触发区根节点（浮层绝对定位的容器） */
  rootEl: Ref<HTMLElement | null>;
  /** 浮层面板节点 */
  popEl: Ref<HTMLElement | null>;
  /** 打开前重置面板状态（月份、草稿等），在首次渲染前调用 */
  onOpen?: () => void;
  /** 打开后要聚焦的元素；返回 null 时保持原焦点 */
  focusTarget?: () => HTMLElement | null;
  /** 关闭后要归还焦点的元素；不传则不处理 */
  restoreFocus?: () => HTMLElement | null;
}

/** 浮层与窗口边缘的最小留白 */
const EDGE = 8;
/** 浮层与触发区的垂直间隙 */
const GAP = 6;

export function useAnchoredPopover(options: AnchoredPopoverOptions) {
  const { rootEl, popEl, onOpen, focusTarget, restoreFocus } = options;

  const open = ref(false);
  const popStyle = ref<Record<string, string>>({});

  let resizeObserver: ResizeObserver | null = null;
  /** 内容自然高度：只在未钳制时采样。钳制后 flex 子项吸收溢出，
      pop.scrollHeight 会塌到 maxHeight 上，不能作为是否超限的判断依据 */
  let naturalHeight = 0;

  /** 浮层栈要的关闭函数必须稳定：Esc 关的是「当前这一层」 */
  function closeByEsc(): void {
    close(true);
  }

  /**
   * 唯一关闭出口。
   * @param restore 是否把焦点还给触发区（Esc / 选完日期时为 true，外部点击不抢焦点）
   */
  function close(restore = false): void {
    if (!open.value) return;
    open.value = false;
    removeOverlayClose(closeByEsc);
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('click', onDocumentClick, true);
    document.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('resize', onResize);
    resizeObserver?.disconnect();
    resizeObserver = null;
    if (restore) {
      const target = restoreFocus?.();
      void nextTick(() => target?.focus({ preventScroll: true }));
    }
  }

  /** 打开：先重置内容，再渲染、定位、聚焦 */
  function openPopover(): void {
    if (open.value) return;
    onOpen?.();
    open.value = true;
    pushOverlayClose(closeByEsc);
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onDocumentClick, true);
    document.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    void nextTick(() => {
      place();
      focusTarget?.()?.focus({ preventScroll: true });
      observePopover();
    });
  }

  function toggle(): void {
    if (open.value) close(false);
    else openPopover();
  }

  /**
   * 定位：水平居中于触发区，垂直优先向下；下方放不下且上方更高时翻到上方。
   * 坐标最终换算成相对触发区根节点的 left/top，因为面板是它的绝对定位子元素。
   */
  function place(): void {
    const root = rootEl.value;
    const pop = popEl.value;
    if (!root || !pop) return;

    const rootRect = root.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const host = root.closest<HTMLElement>('.window');
    const hostRect = host?.getBoundingClientRect();
    /* 夹取范围取宿主窗口与视口的交集：宿主可能比视口高（页面可纵滚），
       但浮层随页滚即收起，超出视口的部分用户永远够不到 */
    const bounds = hostRect
      ? {
          top: Math.max(hostRect.top, 0),
          left: Math.max(hostRect.left, 0),
          right: Math.min(hostRect.right, window.innerWidth),
          bottom: Math.min(hostRect.bottom, window.innerHeight),
        }
      : {
          top: 0,
          left: 0,
          right: window.innerWidth,
          bottom: window.innerHeight,
        };

    const availableWidth = Math.max(0, bounds.right - bounds.left - EDGE * 2);
    const availableHeight = Math.max(0, bounds.bottom - bounds.top - EDGE * 2);
    const width = Math.min(popRect.width, availableWidth);
    const height = Math.min(popRect.height, availableHeight);

    let left = rootRect.left + (rootRect.width - width) / 2;
    left = Math.min(Math.max(left, bounds.left + EDGE), bounds.right - EDGE - width);

    let top = rootRect.bottom + GAP;
    const belowFits = top + height <= bounds.bottom - EDGE;
    const aboveTop = rootRect.top - GAP - height;
    if (!belowFits && aboveTop >= bounds.top + EDGE) {
      top = aboveTop;
    } else if (!belowFits) {
      top = Math.min(Math.max(top, bounds.top + EDGE), bounds.bottom - EDGE - height);
    }
    if (height >= availableHeight) top = bounds.top + EDGE;

    /* 高度超出可用空间时写入 maxHeight，让面板区内部滚动、底部操作行常驻 */
    const style: Record<string, string> = {
      left: `${Math.round(left - rootRect.left)}px`,
      top: `${Math.round(top - rootRect.top)}px`,
    };
    if (popStyle.value.maxHeight === undefined) naturalHeight = popRect.height;
    if (naturalHeight > availableHeight) {
      style.maxHeight = `${availableHeight}px`;
    }
    popStyle.value = style;
  }

  /** 外部按下：落在触发区/面板之外就收起；落在遮罩上时交给 click 处理，避免顺带关掉下层弹窗 */
  function onPointerDown(event: PointerEvent): void {
    if (!open.value) return;
    const target = event.target as Element | null;
    if (!target) return;
    if (rootEl.value?.contains(target) || popEl.value?.contains(target)) return;
    if (target.closest('.scrim')) return;
    close(false);
  }

  /** 遮罩点击：先收起浮层并阻止这次 click 传到下层遮罩，保证「只关日历」 */
  function onDocumentClick(event: MouseEvent): void {
    if (!open.value) return;
    const target = event.target as Element | null;
    if (!target || rootEl.value?.contains(target)) return;
    if (target.closest('.scrim')) {
      event.stopPropagation();
      close(false);
    }
  }

  /** 页面/窗口滚动：浮层会与触发区脱位，直接收起；面板内部滚动不算 */
  function onScroll(event: Event): void {
    if (!open.value) return;
    const target = event.target;
    if (target instanceof Node && popEl.value?.contains(target)) return;
    close(false);
  }

  function onResize(): void {
    if (open.value) place();
  }

  /** 面板尺寸变化（语言切换、窄屏重排）后重新定位，避免停在旧坐标 */
  function observePopover(): void {
    resizeObserver?.disconnect();
    const pop = popEl.value;
    if (!pop || typeof ResizeObserver === 'undefined') return;
    resizeObserver = new ResizeObserver(() => {
      if (open.value) place();
    });
    resizeObserver.observe(pop);
  }

  onBeforeUnmount(() => {
    close(false);
  });

  return { open, popStyle, toggle, close, place };
}
