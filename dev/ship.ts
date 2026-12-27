// 只有厕所大战：不进间章，直接看飞船、Boss、背景、对话。?low 低画质；URL 里 ?pilot=shitsu&rival=dousha
import '../index.css';
import * as THREE from 'three';
import { DoushaShip } from '../game3d/interlude/cockpit';
import * as dk from '../game3d/interlude/danmaku';
import * as D from '../game3d/interlude/danmakuData';
import * as T from '../game3d/interlude/danmakuTalk';
import * as S from '../game3d/interlude/dkscene';
import * as M from '../game3d/interlude/mascots';
import * as SM from '../game3d/interlude/shipmodel';
import { loadMeta } from '../game3d/interlude/streamMeta';
const q = new URLSearchParams(location.search), host = document.getElementById('host')!;
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(devicePixelRatio); r.toneMapping = THREE.ACESFilmicToneMapping; host.appendChild(r.domElement);
const ship = new DoushaShip(q.has('low')); ship.init(r); const fit = () => { r.setSize(innerWidth, innerHeight); ship.resize(innerWidth, innerHeight); }; fit(); addEventListener('resize', fit);
const G: any = Object.assign(window, { THREE, ship, dk, D, T, S, M, SM, run: null, r, res: null }); let last = performance.now();
G.start = () => { G.run = new dk.StreamRun(host, loadMeta(), (x: unknown) => { G.res = x; G.run = null; }, { pilot: () => q.get('pilot') ?? 'dousha', rival: () => q.get('rival'), guests: () => ['ludis', 'rinco', 'nanting', 'ling'], face: (k: string) => `${import.meta.env.BASE_URL}interlude/face_${k}.webp`, layer: (l: number) => ship.setLayer(l) }); return G.run; };
G.frame = (dt: number) => { ship.update(dt, G.run); r.render(ship.scene, ship.camera); };
if (!q.has('hold')) { const loop = (n: number) => { G.frame(Math.min(.05, (n - last) / 1000)); last = n; requestAnimationFrame(loop); }; requestAnimationFrame(loop); if (!q.has('model')) G.start(); }
G.ready = true;
