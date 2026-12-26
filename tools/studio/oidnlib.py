"""Intel OIDN 的光照贴图降噪（用 pip 包 pyoidn 自带的命令行程序，PFM 进出）"""
import os, subprocess, tempfile
import numpy as np
def lightmap(rgb):
    import importlib.util
    root = os.path.join(os.path.dirname(importlib.util.find_spec('pyoidn').origin), 'oidn'); exe = os.path.join(root, 'bin', 'oidnDenoise')
    if not os.access(exe, os.X_OK): os.chmod(exe, 0o755)
    h, w, _ = rgb.shape
    with tempfile.TemporaryDirectory() as d:
        a, b = os.path.join(d, 'a.pfm'), os.path.join(d, 'b.pfm')
        with open(a, 'wb') as f: f.write(f'PF\n{w} {h}\n-1.0\n'.encode()); f.write(rgb[::-1].astype('<f4').tobytes())
        subprocess.run([exe, '--filter', 'RTLightmap', '--hdr', a, '-o', b], check=True, stdout=subprocess.DEVNULL, env={**os.environ, 'LD_LIBRARY_PATH': os.path.join(root, 'lib')})
        with open(b, 'rb') as f:
            f.readline(); f.readline(); f.readline(); return np.frombuffer(f.read(), '<f4').reshape(h, w, 3)[::-1].copy()
