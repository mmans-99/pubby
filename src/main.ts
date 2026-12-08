import { startApp } from './ui/app.ts';
import { registerOffline } from './ui/offline.ts';
import { blockZoom } from './ui/nozoom.ts';
import { registerSamples } from './audio/engine.ts';
import { SAMPLE_FILES } from './audio/samplefiles.ts';
import { applyTheme } from './ui/theme.ts';

const target = document.getElementById('app');
if (!target) throw new Error('Pubby: #app element missing');

registerSamples(SAMPLE_FILES);
applyTheme();
startApp(target);
registerOffline();
blockZoom();
