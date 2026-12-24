// ============================================================
// 悠亚咏唱识别（Web Speech API）——游戏里的🎤和换装页的彩蛋共用这一套
//
// 咒语是「我要和悠亚悠亚结婚！」，喊满三声。识别引擎经常把「悠亚」转写成同音字
// （优雅/有呀/幽雅…）、把 uaua 写成英文或「娃娃」、把「结婚」写成「接婚/节昏」，
// 所以不比汉字，而是把转写结果转成不带声调的拼音再模糊匹配：
//   · 每出现一次「jie hun」类音节（jie/jia/xie/ji/qie + hun/hong/fen/kun/hen）算一声；
//   · 同一句里至少要有一个「悠亚」类音节对（you/yo/yao/liu/niu + ya/a/jia/yia）或 ua/wa 叠词。
// 以前只认最终结果的第一候选、只比汉字：说得稍快、带口音或被转成别的同音字就不算。现在：
//   · 打开临时结果（interim）+ 最多 5 个候选，取命中最多的那个——说完马上计数，不用等停顿；
//   · 同一段话按「已经算过几声」去重，临时结果和最终结果不会重复计数；
//   · 网络抖动 / 没声音 / 被浏览器中断都会自动重启，只有麦克风权限被拒才停。
// 拼音库（pinyin-pro）在第一次打开麦克风时才按需加载；加载失败就退回原来的汉字匹配。
// ============================================================
import { useEffect, useRef, useState, useCallback } from 'react';

type PinyinFn = (t: string, o: { toneType: 'none'; type: 'array'; nonZh: 'consecutive' }) => string[];
let pinyinFn: PinyinFn | null = null;
let pinyinLoading: Promise<void> | null = null;
const loadPinyin = () => pinyinLoading ??= import('pinyin-pro').then(m => { pinyinFn = m.pinyin as unknown as PinyinFn; }).catch(() => { /* 退回汉字匹配 */ });

const strip = (raw: string) => raw.replace(/[\s，,。.！!？?、~～…"“”'‘’]/g, '');

// ---- 汉字兜底（拼音库没加载出来时用）----
const YOUYA_ZH = /[悠优幽呦游由油有右又哟幼柚佑尤犹邮][亚雅呀压鸭丫哑娅芽阿啊吖牙涯崖]/g;
const MARRY_ZH = /[结接节姐解借洁杰街][婚昏荤混魂]|结[昏混]/g;
const chantsZh = (txt: string) => {
  const marry = (txt.match(MARRY_ZH) ?? []).length;
  const youya = (txt.match(YOUYA_ZH) ?? []).length + (txt.match(/(ua|wa|UA|WA|娃)/g) ?? []).length;
  return youya > 0 ? marry : 0;
};

// ---- 拼音匹配 ----
const JIE = /^(jie|jia|xie|ji|qie|jue)$/, HUN = /^(hun|hong|fen|kun|hen|huen|wen)$/;
const YOU = /^(you|yo|yao|liu|niu|yu|ou)$/, YA = /^(ya|a|jia|yia|yan|ye)$/;
const chantsPinyin = (txt: string) => {
  // 非中文的部分（uaua / UA UA / you ya）整段保留，拆成小写单词
  const syl = pinyinFn!(txt, { toneType: 'none', type: 'array', nonZh: 'consecutive' })
    .flatMap(s => s.toLowerCase().split(/[^a-z]+/)).filter(Boolean);
  let marry = 0, youya = 0;
  for (let i = 0; i < syl.length; i++) {
    const s = syl[i];
    // 「结婚」：jie 后面紧跟（或隔一个音节）hun
    if (JIE.test(s) && (HUN.test(syl[i + 1] ?? '') || HUN.test(syl[i + 2] ?? ''))) { marry++; i += HUN.test(syl[i + 1] ?? '') ? 1 : 2; continue; }
    if (YOU.test(s) && YA.test(syl[i + 1] ?? '')) { youya++; i++; continue; }
    if (/^(ua|wa)+$/.test(s) || /uaua|yaya|youya/.test(s)) youya++;
  }
  return youya > 0 ? marry : 0;
};

/** 这句话里喊了几声咒语（0~3） */
export const matchChant = (raw: string): number => {
  const txt = strip(raw);
  if (!txt) return 0;
  const n = pinyinFn ? Math.max(chantsPinyin(txt), chantsZh(txt)) : chantsZh(txt);
  return Math.min(3, n);
};

export const speechSupported = () =>
  typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

export interface ChantListener { stop: () => void }
/** 开一个持续识别的监听器。onHits 每多识别出一声就回调一次（参数是新增声数） */
export function startChantListener(cb: { onHits: (n: number) => void; onHeard?: (txt: string) => void; onError?: (msg: string, fatal: boolean) => void }): ChantListener | null {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SR) { cb.onError?.('当前浏览器不支持语音识别（推荐 Chrome / Edge）', true); return null; }
  void loadPinyin();
  let alive = true, rec: any = null, restarts = 0;
  // 每段话（result index）已经算过几声；重启后 index 从 0 重新开始，所以按会话分开记
  let counted: number[] = [];
  const begin = () => {
    rec = new SR();
    rec.lang = 'zh-CN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    counted = [];
    rec.onresult = (ev: any) => {
      restarts = 0;
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const r = ev.results[i];
        let best = 0, bestTxt = String(r[0]?.transcript ?? '');
        for (let k = 0; k < r.length; k++) {
          const t = String(r[k]?.transcript ?? ''); const n = matchChant(t);
          if (n > best) { best = n; bestTxt = t; }
        }
        if (bestTxt.trim()) cb.onHeard?.(bestTxt.trim());
        const add = best - (counted[i] ?? 0);
        if (add > 0) { counted[i] = best; cb.onHits(add); }
      }
    };
    rec.onerror = (ev: any) => {
      const e = ev?.error;
      if (e === 'not-allowed' || e === 'service-not-allowed') { alive = false; cb.onError?.('麦克风权限被拒绝，无法咏唱', true); }
      else if (e === 'audio-capture') { alive = false; cb.onError?.('没找到麦克风', true); }
      // no-speech / network / aborted：交给 onend 自动重启
    };
    rec.onend = () => {
      if (!alive) return;
      // 连续失败时稍微退避，避免浏览器拒绝频繁重启
      const wait = Math.min(2000, 120 * 2 ** Math.min(restarts++, 4));
      setTimeout(() => { if (alive) { try { begin(); } catch { /* 下次 onend 再试 */ } } }, wait);
    };
    rec.start();
  };
  try { begin(); } catch { cb.onError?.('麦克风启动失败', true); return null; }
  return { stop: () => { alive = false; try { rec?.stop(); } catch { /* ignore */ } } };
}

export interface ChantState {
  on: boolean;
  count: number;
  heard: string;
  error: string;
  toggle: () => void;
  stop: () => void;
}

/** 喊满三声时调用 onComplete；计数随即归零 */
export const useChant = (onComplete: () => void): ChantState => {
  const [on, setOn] = useState(false);
  const [count, setCount] = useState(0);
  const [heard, setHeard] = useState('');
  const [error, setError] = useState('');
  const lis = useRef<ChantListener | null>(null);
  const countRef = useRef(0);
  const cbRef = useRef(onComplete);
  const heardTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { cbRef.current = onComplete; }, [onComplete]);

  const stop = useCallback(() => { lis.current?.stop(); lis.current = null; setOn(false); }, []);

  const start = useCallback(() => {
    setError('');
    const l = startChantListener({
      onHits: n => {
        countRef.current += n;
        setCount(Math.min(3, countRef.current));
        if (countRef.current >= 3) { countRef.current = 0; setCount(0); cbRef.current(); }
      },
      onHeard: t => {
        setHeard(t.slice(-24));
        if (heardTimer.current) clearTimeout(heardTimer.current);
        heardTimer.current = setTimeout(() => setHeard(''), 3000);
      },
      onError: (msg, fatal) => { setError(msg); if (fatal) { lis.current = null; setOn(false); } },
    });
    if (l) { lis.current = l; setOn(true); }
  }, []);

  const toggle = useCallback(() => { if (lis.current) stop(); else start(); }, [start, stop]);

  useEffect(() => () => { lis.current?.stop(); }, []);

  return { on, count, heard, error, toggle, stop };
};
