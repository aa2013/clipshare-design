"""精简 sidebar 文案段：内容区移除后，只保留顶栏/侧栏/底栏需要的键。
幂等：可重复执行。"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / 'app' / 'src' / 'i18n' / 'locales'

PAGE = {
    'zh-CN': {
        'desc': '桌面端外壳：窗口顶栏 + 左侧栏 + 主区底部状态条；内容区暂时留空，后续按页面往里填。',
        'note': '窗口按 1000×600 原始尺寸呈现，可直接交互：点二维码看扫码连接与本机 IP，折叠或展开快捷栏，进「管理快捷栏」改颜色与排序。',
    },
    'en-US': {
        'desc': 'Desktop shell: window bar + left sidebar + status bar under the main area. The content area is intentionally left empty for now.',
        'note': 'The window is shown at its native 1000×600 size and is fully interactive: open the QR dialog for scan-to-connect and local IPs, collapse or expand the quick bar, and manage its colours and order.',
    },
}

TAGS = {
    'zh-CN': {'work': '工作', 'link': '链接', 'fav': '收藏'},
    'en-US': {'work': 'work', 'link': 'link', 'fav': 'Saved'},
}

ACTION_OPEN = {'zh-CN': '已打开对应页面', 'en-US': 'Opened in the matching page'}

for locale in ('zh-CN', 'en-US'):
    path = ROOT / f'{locale}.json'
    data = json.loads(path.read_text(encoding='utf-8'))
    old = data['sidebar']

    # 保留需要继续使用的段（qr / sync.left / quick / foot / manage / status）
    side = old['side']
    data['sidebar'] = {
        'page': PAGE[locale],
        'sync': old['sync'],
        'action': {'open': ACTION_OPEN[locale]},
        'tags': TAGS[locale],
        'side': {
            'qr': side['qr'],
            'sync': side['sync'],
            'quick': side['quick'],
            'foot': side['foot'],
            'manage': side['manage'],
            'status': side['status'],
        },
    }
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{locale}: sidebar keys =', list(data['sidebar']))
