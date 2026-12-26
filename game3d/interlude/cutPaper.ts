// 间章的剪纸标记。票面、车窗和星形票孔共用三种几何形，图标均为本项目绘制。
import { iconURL, type IconKind } from './icons';
import './cutPaper.css';

const stationMarks = {
  capsule: '<path d="M6 20v20h36V20M3 18l4-10h34l4 10m-42 0q5 8 11 0 5 8 10 0 6 8 10 0 6 8 11 0M18 40V28h11v12M17 8l-3 10M31 8l3 10"/>',
  wave: '<path d="M3 30q9 1 15-11 7-13 20-5-11 1-8 10 3 8 14 6M4 38q8 5 14 0t13 0q6 5 13 0"/><circle cx="10" cy="11" r="5"/>',
  star: '<path d="M6 20 3 35q0 9 8 5l7-8h12l7 8q8 4 8-5l-3-15q-1-5-7-5H13q-6 0-7 5ZM10 24h9m-4.5-4.5v9M24 15V8h8"/><circle cx="36" cy="22" r="1.5"/><circle cx="31" cy="26.5" r="1.5"/>',
  note: '<path d="M13 30V11l28-6v20M13 18l28-6"/><ellipse transform="rotate(-21 8 35)" cx="8" cy="35" rx="6" ry="5" fill="currentColor"/><ellipse transform="rotate(-21 36 30)" cx="36" cy="30" rx="6" ry="5" fill="currentColor"/>',
};

export function stopIcon(name: keyof typeof stationMarks) {
  return `<svg class="sl-stop-icon" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor"
    stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">${stationMarks[name]}</svg>`;
}

export function showMarker(el: HTMLDivElement, kind: IconKind, x: number, y: number) {
  if (el.dataset.icon !== kind) {
    el.dataset.icon = kind;
    el.innerHTML = `<kbd>E</kbd><img src="${iconURL(kind, 'none')}" alt=""/>`;
  }
  // 只在靠近画面边缘时留出键帽宽度，尖端始终指向原来的交互对象。
  el.style.left = `clamp(45px, ${x}%, calc(100% - 45px))`;
  el.style.top = `clamp(60px, ${y}%, 99%)`;
  el.style.display = 'flex';
}

export const hints = `<span>${['W','A','S','D'].map(k => `<kbd>${k}</kbd>`).join('')}</span>
  <span><kbd>E</kbd><img src="${iconURL('hand', '#fff4dc')}" width="27" alt=""/></span>
  <span><kbd>Shift</kbd><svg width="25" viewBox="0 0 25 20" fill="none" stroke="currentColor" stroke-width="3"><path d="M2 10h19M14 3l7 7-7 7"/></svg></span>`;

// 穿过门槛时掠过的星，乘车时多一张带窗格与打孔边的票。
export const crossing = `<div class="sl-stripe"></div><div class="sl-ticket">
  <svg viewBox="0 0 260 130" aria-hidden="true">
    <path fill="#67e7e4" d="M8 20h238v106H8z"/>
    <path fill="#fff4dc" d="M14 6h238v37a15 15 0 0 0 0 30v38H14V73a15 15 0 0 0 0-30Z"/>
    <path stroke="#21192f" stroke-width="3" stroke-dasharray="6 5" d="M193 7v105"/>
    <path fill="#21192f" d="M38 84V23h143v61Zm20 7h101v7H58zM207 32h5v51h-5zm10 0h3v51h-3zm8 0h8v51h-8z"/>
    <path fill="#ec3651" d="M38 67h143v9H38z"/>
    <path stroke="#67e7e4" stroke-width="22" stroke-dasharray="31 9" d="M53 45h113"/>
    <path fill="#ffcb59" d="m128 6 10 33 32 12-32 10-10 37-11-37-30-10 30-12Z"/>
  </svg></div><i></i>`;
