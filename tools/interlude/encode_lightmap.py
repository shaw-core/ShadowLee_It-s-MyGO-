# lightmap.npy（线性辐照度，float）→ 降噪 → sRGB 编码（÷RANGE）→ WebP
# 网页端：texture.colorSpace = SRGB，lightMapIntensity = RANGE * π
import sys, numpy as np, cv2
src, dst = sys.argv[1], sys.argv[2]
RANGE = 2.0
a = np.load(src).astype(np.float32)
# 抬起极暗接缝底限，避免墙角和门框缝隙在 WebP 压缩/双线性采样下出现死黑线
a = np.maximum(a, 0.08)
v = np.clip(a / RANGE, 0, 1)
s = np.where(v <= 0.0031308, v * 12.92, 1.055 * np.power(v, 1 / 2.4) - 0.055)
u8 = (s[..., ::-1] * 255 + 0.5).astype(np.uint8)
u8 = cv2.fastNlMeansDenoisingColored(u8, None, 5, 5, 5, 15)
cv2.imwrite(dst, u8, [cv2.IMWRITE_WEBP_QUALITY, 88])
import os; print(dst, os.path.getsize(dst) // 1024, 'KB')
