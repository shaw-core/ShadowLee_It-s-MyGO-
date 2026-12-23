// 粉丝站「沙按钮」的语音与表情包（已获二创授权），文件在 assets/fan/，名字与分类在 fan.json
import FAN from '../assets/fan/fan.json';

const VOICE_URLS = import.meta.glob('../assets/fan/voice/*.mp3', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const EMOTE_URLS = import.meta.glob('../assets/fan/emote/*.webp', { query: '?url', import: 'default', eager: true }) as Record<string, string>;

export { FAN };
export const voiceUrl = (file: string) => VOICE_URLS[`../assets/fan/voice/${file}`];
export const emoteUrl = (id: string, thumb = false) => EMOTE_URLS[`../assets/fan/emote/${id}${thumb ? '_t' : ''}.webp`];
export const emoteByName = (name: string) => FAN.emotes.find(e => e.name === name)?.id;
export const voiceByName = (name: string) => FAN.voices.flatMap(v => v.items).find(v => v.name === name)?.file;

/** 播一条豆沙的语音（音量跟随「音效」设置）；正在播的时候不叠播 */
let current: HTMLAudioElement | null = null;
export const playVoice = (file: string | undefined, vol: number) => {
  if (!file || (current && !current.ended && !current.paused)) return;
  const a = new Audio(voiceUrl(file));
  a.volume = Math.max(0, Math.min(1, vol));
  current = a;
  a.play().catch(() => { current = null; });
};
