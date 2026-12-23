import '../index.css';
import { StreamRun, openStudio } from '../game3d/interlude/danmaku';
import { loadMeta } from '../game3d/interlude/streamMeta';
const host = document.getElementById('host')!;
const meta = loadMeta();
const q = new URLSearchParams(location.search);
if (q.get('studio')) { meta.gifts = 500; openStudio(host, meta, () => {}, () => {}); }
else (window as any).__game = new StreamRun(host, meta, r => { (window as any).__res = r; });
(window as any).__ready = true;
