// 单独开一张牌桌（不加载整个间章）：/dev/cards.html?g=letter&n=4　g = letter | tenhalf | hanami | carve
import '../index.css';
import * as THREE from 'three';
import { CardTable, SEAT_ANGS } from '../game3d/interlude/cardTable';
import * as L from '../game3d/interlude/cards';
import { TenHalfGame } from '../game3d/interlude/tenhalf';
import { HanamiGame } from '../game3d/interlude/hanami';
import { CarveGame } from '../game3d/interlude/carve';
import { EVERYONE, NAME, WHO_COL, type Player } from '../game3d/interlude/people';

const q = new URLSearchParams(location.search), g = q.get('g') ?? 'letter', n = +(q.get('n') ?? 2), host = document.getElementById('host')!, W = window as any;
const r = new THREE.WebGLRenderer({ antialias: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .05, 30); r.setSize(innerWidth, innerHeight); host.style.cssText = 'position:fixed;inset:0'; host.appendChild(r.domElement); scene.background = new THREE.Color(0x3a2a52); scene.add(new THREE.HemisphereLight(0xfff0e0, 0x554466, 2));
const top = new THREE.Mesh(new THREE.CylinderGeometry(.62, .6, .04, 48), new THREE.MeshLambertMaterial({ color: 0xb98a5a })); top.position.y = -.02; scene.add(top); const angs = SEAT_ANGS[n - 1];
const heads = angs.map((a, i) => { const p = new THREE.Vector3(Math.sin(a * Math.PI / 180) * .9, .5, -Math.cos(a * Math.PI / 180) * .9), m = new THREE.Mesh(new THREE.SphereGeometry(.12, 20, 16), new THREE.MeshLambertMaterial({ color: WHO_COL[EVERYONE[i + 1]] })); m.position.copy(p); scene.add(m); return p; });
const ps: Player[] = EVERYONE.slice(0, n).map(who => ({ who, name: NAME[who], color: WHO_COL[who], pic: '' })); let game: any; const tb = new CardTable({ scene, dom: r.domElement, center: new THREE.Vector3(), heads, angs, colors: L.COLOR, emote: L.EMOTE, icons: L.ICON, counts: L.COUNTS, tip: v => game?.showTipPublic?.(v) });
const end = (won: boolean, me: number, her: number) => { W.__won = [won, me, her]; }; game = W.__game = g === 'tenhalf' ? new TenHalfGame(host, tb, end, ps) : g === 'hanami' ? new HanamiGame(host, tb, end, ps) : g === 'carve' ? new CarveGame(host, tb, end, ps) : new L.CardGame(host, end, tb, ps); W.__tb = tb; W.__letters = L;
let t0 = performance.now(); r.setAnimationLoop(t => { const dt = Math.min(.05, (t - t0) / 1000); t0 = t; tb.update(dt); tb.applyCamera(cam, dt); r.render(scene, cam); }); W.__ready = true;
