import '../index.css';
import { CardGame } from '../game3d/interlude/cards';
(window as any).__game = new CardGame(document.getElementById('host')!, won => { (window as any).__won = won; });
(window as any).__ready = true;
