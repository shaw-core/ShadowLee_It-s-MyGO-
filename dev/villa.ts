import '../index.css';
import * as THREE from 'three'; (window as any).__THREE = THREE;
import { Villa } from '../game3d/interlude/world/main';
const v = new Villa(document.getElementById('host')!, { progress: () => {}, photo: u => { (window as any).__photo = u; }, exit: () => console.log('exit') });
v.load().then(() => { v.start(); (window as any).__ready = true; }).catch(e => { console.error(e); (window as any).__err = String(e); });
