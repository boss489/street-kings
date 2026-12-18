import Phaser from 'phaser';
import { GameScene } from './scenes/game-scene.ts';
import { UI } from './ui/ui.ts';
import { loadProfile } from './storage/profile.ts';
import './ui/style.css';
async function boot() { const profile = await loadProfile(); const scene = new GameScene(); scene.onReady = () => { new UI(document.getElementById('ui')!, scene, profile); Object.assign(window, { streetKings: { scene, get match() { return scene.match; }, get profile() { return scene.ui.profile; } } }); }; new Phaser.Game({ type: Phaser.WEBGL, parent: 'game', width: 1280, height: 720, backgroundColor: '#152b31', antialias: true, roundPixels: false, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, render: { antialias: true, powerPreference: 'high-performance', maxLights: 4 }, scene: [scene], audio: { noAudio: true }, fps: { target: 60, smoothStep: true } }); if ('serviceWorker' in navigator && import.meta.env.PROD)
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => { }); }
void boot().catch(error => { document.getElementById('ui')!.innerHTML = '<div style="padding:40px;pointer-events:auto">게임을 불러오지 못했습니다. WebGL이 지원되는 브라우저에서 새로고침해주세요.</div>'; console.error(error); });
