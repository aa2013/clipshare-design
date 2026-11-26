/* 历史导出：桌面工具栏与小屏搜索页共用（调用方负责 toast）。
   一条一行「[时间] 内容」，固定文件名，编码 utf-8。 */
export function downloadHistory(list: ReadonlyArray<{ time: string; text: string }>): void {
  const lines = list.map((item) => `[${item.time}] ${item.text}`).join('\n');
  const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'clipshare-history.txt';
  a.click();
  URL.revokeObjectURL(a.href);
}
