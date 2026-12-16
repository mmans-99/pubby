import { startApp } from './ui/app.ts';
import { registerOffline } from './ui/offline.ts';
import { blockZoom } from './ui/nozoom.ts';
import { registerSamples } from './audio/engine.ts';
import { SAMPLE_FILES } from './audio/samplefiles.ts';
import { applyTheme } from './ui/theme.ts';
import { initStage } from './ui/fx/stage.ts';
import { startSplash } from './ui/fx/splash.ts';
import { initCover } from './ui/fx/cover.ts';
import { installFxTestHook } from './ui/fx/testhook.ts';
import { initRecover } from './ui/fx/recover.ts';
import { syncSound } from './ui/sound.ts';

const target = document.getElementById('app');
if (!target) throw new Error('Pubby: #app element missing');

registerSamples(SAMPLE_FILES);
applyTheme();
initStage();
initCover();
// 5.2.0 (9bw.U.3): puts the menu logo back when the browser has thrown its canvas pictures away.
initRecover();
// 9bw.C: the splash runs on the first load. #lobby= and #room= links are short (startApp clears the hash).
const short = location.hash.startsWith('#lobby=') || location.hash.startsWith('#room=');
// 9bx.4 (5.3.0): the menu's music starts with the slide when the player taps "Tap to start" (onGo).
void startSplash({ short, onGo: () => syncSound() }).then(() => syncSound());
startApp(target);
// 9bw.P.6 (5.1.1): the test hook (PUBBY_TEST builds with ?fx=1 only; nothing in the real app).
installFxTestHook();
registerOffline();
blockZoom();
