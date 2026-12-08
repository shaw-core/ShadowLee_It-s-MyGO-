#!/usr/bin/env python3
"""
Toy 版本地字体：把 Google Fonts 换成打包在游戏里的子集字体（Toy 页面里访问不到 fonts.googleapis.com）。

只保留游戏源码里出现过的字 + ASCII，所以加了新台词之后要重跑一次：
    pip install fonttools brotli
    python3 scripts/toy-fonts.py <放原字体 ttf 的目录>
原字体（均为 SIL OFL）来自 https://github.com/google/fonts/tree/main/ofl ：
    NotoSansSC[wght].ttf  ZCOOLKuaiLe-Regular.ttf  LongCang-Regular.ttf  JetBrainsMono[wght].ttf
输出到 toy/fonts/*.woff2 和 toy/fonts.css。
"""
import os, re, sys, glob
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = os.path.join(ROOT, 'toy', 'fonts')
os.makedirs(OUT, exist_ok=True)

chars = set(chr(c) for c in range(0x20, 0x7f))
chars |= set('　、。，．：；？！…—–·‘’“”「」『』【】《》〈〉（）〔〕～￥％＋－＝×÷→←↑↓★☆♪♫♡♥○●□■△▲▽▼◇◆⟡')
skip = {'node_modules', 'dist', 'dist-toy', '.git', 'docs', 'dev', 'scripts', 'toy'}
for dirpath, dirs, files in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d not in skip]
    for f in files:
        if f.endswith(('.ts', '.tsx', '.css', '.html')):
            chars |= set(open(os.path.join(dirpath, f), encoding='utf-8').read())
chars = {c for c in chars if ord(c) >= 0x20}
text = ''.join(sorted(chars))
print(f'{len(chars)} 个字符')

FONTS = [  # (原文件, 输出名, family, 字重)
    ('NotoSansSC[wght].ttf', 'noto-sans-sc', 'Noto Sans SC', '400 900'),
    ('ZCOOLKuaiLe-Regular.ttf', 'zcool-kuaile', 'ZCOOL KuaiLe', '400'),
    ('LongCang-Regular.ttf', 'long-cang', 'Long Cang', '400'),
    ('JetBrainsMono[wght].ttf', 'jetbrains-mono', 'JetBrains Mono', '400 700'),
]
css = ['/* 由 scripts/toy-fonts.py 生成，不要手改。字体均为 SIL Open Font License 1.1。 */']
for src, name, family, weight in FONTS:
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['*']; opts.name_IDs = ['*']
    font = TTFont(os.path.join(SRC, src))
    sub = subset.Subsetter(opts); sub.populate(text=text); sub.subset(font)
    out = os.path.join(OUT, name + '.woff2')
    subset.save_font(font, out, opts)
    print(f'{name}.woff2  {os.path.getsize(out) // 1024} KB')
    css.append(f"@font-face {{ font-family: '{family}'; src: url('./fonts/{name}.woff2') format('woff2'); font-weight: {weight}; font-style: normal; font-display: swap; }}")
open(os.path.join(ROOT, 'toy', 'fonts.css'), 'w', encoding='utf-8').write('\n'.join(css) + '\n')
