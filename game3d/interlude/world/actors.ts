// 出场人物的共通小工具：表情、头像照、现在能请谁。
import * as THREE from 'three';
import type { World } from './main';
import type { Actor } from '../cast';
import { studioLight } from '../gfx/toon';
import { U } from '../gfx/env';
import { GUESTS, NAME, WHO_COL, type Player, type Who } from '../people';
import { outdoor } from '../outdoor/state';
export type { Who } from '../people';

export type Mood = 'idle' | 'happy' | 'sad' | 'think' | 'wow' | 'angry' | 'sleep';
const D: Record<Mood, Record<string, number>> = { sleep: { Fcl_EYE_Close: 1, まばたき: 1, Fcl_MTH_Joy: .2 }, idle: { Fcl_MTH_Joy: .45, Fcl_EYE_Surprised: .15 }, happy: { Fcl_EYE_Fun: 1, Fcl_MTH_Joy: 1 }, sad: { Fcl_EYE_Sorrow: 1, Fcl_MTH_Sorrow: 1 }, think: { Fcl_EYE_Angry: .3, Fcl_MTH_Small: .6 }, wow: { Fcl_EYE_Surprised: 1, Fcl_EYE_Spread: .6, Fcl_MTH_Surprised: .9 }, angry: { Fcl_EYE_Angry: .8, Fcl_MTH_Angry: .7 } };
const K: Record<Mood, Record<string, number>> = { sleep: { まばたき: 1, 口角上げ: .3 }, idle: { 口角上げ: .4 }, happy: { にっこり: 1, 口角上げ: 1, ワ: .35 }, sad: { 困る: 1, 口角下げ: .8 }, think: { じと目: .45, 口角下げ: .3 }, wow: { びっくり: .9, お: .5 }, angry: { 怒: 1, 口角下げ: .6 } };
const S: Record<Mood, [string, number][]> = { sleep: [['blink', 1]], idle: [], happy: [['happy', 1]], sad: [['sad', .9]], think: [['relaxed', .6]], wow: [['surprised', .9]], angry: [['angry', .8]] };
export const actorOf = (w: World, who: Who): Actor | null => who === 'dousha' ? w.dousha : who === 'shitsu' ? w.shitsu : w.guests.get(who) ?? null;
export function mood(w: World, who: Who, m: Mood) { const a = actorOf(w, who); if (!a) return; if (who === 'dousha') a.face = { ...D[m] }; else if (who !== 'shitsu') a.face = { ...K[m] }; else { const em = (a as any).char?.vrm?.expressionManager; if (!em) return; for (const e of ['happy', 'sad', 'relaxed', 'surprised', 'angry', 'blink']) em.setValue(e, 0); for (const [e, v] of S[m]) em.setValue(e, v); } }
export const headPos = (a: Actor, out = new THREE.Vector3()) => a.headBone ? a.headBone.getWorldPosition(out) : out.copy(a.object.position).setY(a.object.position.y + 1.4);
/** 现在能请到的人：小室一直在；别人要先见过面（海月薰要先放出来） */
export const cast = (_w?: World): Who[] => { const o = outdoor(), met = o.met ?? []; return ['dousha', 'shitsu', ...GUESTS.filter(k => k === 'kaoru' ? o.kaoru : met.includes(k))]; };
export const meet = (who: Who) => { const o = outdoor(); if (!(o.met ??= []).includes(who)) { o.met.push(who); return true; } return false; };
export const player = (w: World, who: Who): Player => ({ who, name: NAME[who], color: WHO_COL[who], pic: portrait(w, who) });

const shots = new Map<Who, string>(); /** 还没加载模型的人先用拍好的小照片 */
const FACE = (who: Who) => (import.meta as any).env.BASE_URL + 'interlude/face_' + who + '.webp';
/** 头像：真的给角色拍一张半身照（同一套模型和着色），每人只拍一次 */
export function portrait(w: World, who: Who): string {
  const had = shots.get(who); if (had) return had; const a = actorOf(w, who); if (!a) return FACE(who); const o = a.object, par = o.parent, pos = o.position.clone(), rot = o.rotation.clone(), cur = a.current, vis = o.visible, seated = a.light.uSeat.value.w;
  const pk = U.uPoolK.value; U.uPoolK.value = 0; const sc = new THREE.Scene(); sc.background = new THREE.Color(WHO_COL[who]); sc.add(o); o.position.set(0, 0, 0); o.rotation.set(0, .22, 0); o.visible = true; a.current = ''; a.play('Idle_Loop', { fade: 0 }); mood(w, who, 'happy'); a.settle(); for (let i = 0; i < 8; i++) a.update(1 / 30); studioLight(a.light, 0xb8b4cc);
  const hb = a.headBone, cut = hb?.userData.full ? hb.scale.clone() : null; if (hb && cut) { hb.scale.copy(hb.userData.full); o.updateMatrixWorld(true); } /* 牌桌上自己的头是藏起来的，拍照这一下先放回来 */
  const h = headPos(a), cam = new THREE.PerspectiveCamera(24, w.stage.camera.aspect, .05, 20); const asp = w.stage.camera.aspect; cam.fov = asp > .8 ? 24 : 34; cam.updateProjectionMatrix(); cam.position.set(h.x, h.y + .03, h.z + 1.75); cam.lookAt(h.x, h.y - .06, h.z); cam.updateMatrixWorld();
  w.stage.grade({ exp: 1.05, vig: 0, bloom: .15 }); w.stage.render(0, o.position, 3, sc, cam); w.stage.render(0, o.position, 3, sc, cam); const url = w.stage.snap(420, 520); if (hb && cut) hb.scale.copy(cut); w.stage.light(w.stage.mode); U.uPoolK.value = pk;
  par?.add(o); o.position.copy(pos); o.rotation.copy(rot); o.visible = vis; mood(w, who, 'idle'); a.current = ''; a.play(cur as any, { fade: 0 }); a.light.uSeat.value.w = seated; a.settle(); shots.set(who, url); return url;
}
