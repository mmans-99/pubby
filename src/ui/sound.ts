/**
 * Sound in the app (PROJECT.md 12b, CODE.md 9g): the round sound button on
 * every screen, the sound sheet (music and effects, each with a switch and a
 * volume slider, changeable at any time, also mid-game), which music goes
 * with which screen, and the tap sound for buttons.
 */

import { recordingSwitch } from './recordings.ts';
import type { AiStyle } from '../ai/people.ts';
import { PLAY_STYLE_IDS } from '../ai/playstyles.ts';
import { aiStyle, setAiStyle } from '../ai/style.ts';
import { prepareAudio, setupVisibility, unlockAudio } from '../audio/engine.ts';
import { currentMusicSet, currentTrack, preloadTrack, setMusicSet, setTrack, type Track } from '../audio/music.ts';
import { startMusicDownload } from '../audio/musicdownload.ts';
import { startCardDownload } from './carddownload.ts';
import { chosenSet, musicChoice, normalizeMusicChoice, setForTheme, setMusicChoice, type MusicChoice } from '../audio/musicset.ts';
import { setSound, soundSettings } from '../audio/settings.ts';
import { sfx, sfxLog, sfxSeen, tryAllSfx } from '../audio/sfx.ts';
import { h } from './dom.ts';
import { preloadDeck } from './cards.ts';
import { startPreview } from './previewpops.ts';
import { playMoment } from './fx/testhook.ts';
import { applyTheme, setTheme, theme, THEMES, type Theme } from './theme.ts';
import { icon } from './icons.ts';
import { getState, update, type State } from './store.ts';

export function setupSound(): void {
  setupVisibility();
  // 5.2.0 (9bw.U.1): the context is made at start when there is music, so the menu's music can start without a tap.
  const s = soundSettings();
  if (s.musicOn && s.musicVol > 0) prepareAudio();
  // 9bs.B.3: the card pictures first (small, needed offline most), then the theme music (9br.C.7: once, with the app).
  preloadDeck(theme());
  startCardDownload(() => theme());
  startMusicDownload(() => chosenSet(theme(), musicChoice()));
  // Every button gives the soft tap sound (effects for what it does come from the game).
  document.addEventListener('click', (e) => {
    const t = e.target as Element | null;
    const b = t?.closest?.('button');
    if (!b || b.disabled || b.classList.contains('no-tap-sfx')) return;
    // In a game the move's own sound is enough: the tap is only for the menu, sheets and the bar.
    if (getState().screen === 'game' && !b.closest('.menu, .sheet, .game-bar, .sound-btn, .rules-btn')) return;
    sfx('tap');
  }, true);
  // For the automated checks.
  (window as unknown as { pubbySound: unknown }).pubbySound = { track: currentTrack, set: currentMusicSet, log: sfxLog, seen: () => [...sfxSeen], clear: () => sfxSeen.clear(), settings: soundSettings, tryAll: tryAllSfx };
}

/** The music for what is on screen (null = none). */
export function trackFor(st: State): Track | null {
  if (st.screen === 'bye') return null;
  if (st.screen !== 'game' || !st.game) return 'menu';
  const s = st.game.session;
  if (s.paused) return null;
  if (s.phase === 'results' || s.phase === 'gameOver') return 'results';
  if (s.ultimateRound) return 'ultimate';
  return 'play';
}

/**
 * After every draw. 9br.C.2: the music set first (a change of set counts as a track change), then the track.
 * 5.2.0 (9bw.U.1): under the opening (<html data-splash>) no track plays; the menu's file is fetched meanwhile.
 */
export function syncSound(): void {
  const set = chosenSet(theme(), musicChoice());
  setMusicSet(set);
  const track = trackFor(getState());
  // 9bx.4 (5.3.0): "go" is set when the player taps "Tap to start": from then the opening is not silent.
  const html = document.documentElement;
  if (html.hasAttribute('data-splash') && html.dataset['splash'] !== 'go') {
    setTrack(null);
    if (track) preloadTrack(set, track);
    return;
  }
  setTrack(track);
}

/** 9bl.G.3: the round button opens Settings (sound, table style, computer players, recordings), so it shows a gear. */
export function soundButton(): HTMLElement {
  return h('button', {
    class: 'sound-btn',
    'aria-label': 'Settings',
    onclick: () => { unlockAudio(); update({ soundOpen: true }); },
  }, icon('gear'));
}

/** 9az.1: Settings › Computer players, Classic or Like people. The choice is kept on this phone. */
/** 9bb.A: the line under the title says what the chosen style does. */
export function styleLine(style: AiStyle): string {
  if (style === 'styles') return 'Styles: each computer plays like someone from your group. Pick a style for each in setup.';
  return style === 'people'
    ? 'Like people: plays like the people in your recorded games.'
    : 'Classic: steady, the same as before.';
}

/** 9bp.B (4.2.0): hidden. Settings › Computer players is no longer on the Settings screen; the function is kept. */
function styleRow(): HTMLElement {
  const current = aiStyle();
  const choice = (value: AiStyle, label: string): HTMLElement => {
    const on = current === value;
    return h('button', {
      class: on ? 'seg-btn on' : 'seg-btn',
      'aria-pressed': on ? 'true' : 'false',
      onclick: () => { setAiStyle(value); update({}); },
    }, on ? icon('check') : null, label);
  };
  return h('div', { class: 'sound-row style-row' },
    h('div', { class: 'grow' },
      'Computer players',
      h('span', { class: 'muted small block', 'data-style-line': current }, styleLine(current)),
    ),
    h('div', { class: 'seg', role: 'group', 'aria-label': 'Computer players' }, choice('classic', 'Classic'), choice('people', 'Like people'), ...(PLAY_STYLE_IDS.length > 0 ? [choice('styles', 'Styles')] : [])),
  );
}

/** 9bl.D (4.0.0): the names of the three table styles, as the player sees them. */
export const THEME_NAMES: Record<Theme, string> = { classic: 'Classic', pub: 'Modern pub', modern: 'Clean modern', deco: 'Speakeasy', neon: 'Neon 80s', warehouse: 'Warehouse' };

/** 9bl.D: the line under "Table style" names the chosen style. */
export function themeLine(t: Theme): string {
  return `Chosen: ${THEME_NAMES[t]}. The whole app changes at once.`;
}

/** 9bl.D: Settings › Table style, above Computer players. Each choice shows a card back in its own style. */
function tableStyleRow(): HTMLElement {
  const current = theme();
  const choice = (value: Theme): HTMLElement => {
    const on = current === value;
    return h('button', {
      class: on ? 'style-choice on' : 'style-choice',
      'aria-pressed': on ? 'true' : 'false',
      onclick: () => { setTheme(value); applyTheme(); preloadDeck(value); update({}); },
    },
      h('span', { class: 'style-preview', 'data-theme-preview': value }, h('span', { class: 'card-back' })),
      h('span', { class: 'style-name' }, on ? icon('check') : null, THEME_NAMES[value]),
    );
  };
  return h('div', { class: 'sound-row theme-row' },
    h('div', { class: 'grow' },
      'Table style',
      h('span', { class: 'muted small block', 'data-theme-line': current }, themeLine(current)),
    ),
    h('div', { class: 'style-choices', role: 'group', 'aria-label': 'Table style' }, ...THEMES.map(choice)),
  );
}

/** 9br.D: the names of the music choices, as the player sees them. */
export const MUSIC_NAMES: Record<MusicChoice, string> = { match: 'Match table style', fireside: 'Fireside Piano', '80s': '80s', rock: 'Rock', synth: 'Synth', techno: 'Techno' };

/** 9br.D: the line under "Music" names the chosen set (the table style's set in brackets for Match). */
export function musicLine(choice: MusicChoice, t: Theme): string {
  if (choice === 'match') return `Chosen: Match table style (${MUSIC_NAMES[setForTheme(t)]}).`;
  return `Chosen: ${MUSIC_NAMES[choice]}.`;
}

/** 9br.D: Settings › Music, straight under Table style. Same look as the other seg choices. */
function musicRow(): HTMLElement {
  const current = normalizeMusicChoice(musicChoice());
  const choice = (value: MusicChoice): HTMLElement => {
    const on = current === value;
    return h('button', {
      class: on ? 'seg-btn on' : 'seg-btn',
      'aria-pressed': on ? 'true' : 'false',
      onclick: () => { setMusicChoice(value); update({}); },
    }, on ? icon('check') : null, MUSIC_NAMES[value]);
  };
  const order: MusicChoice[] = ['match', 'fireside', '80s', 'rock', 'synth', 'techno'];
  return h('div', { class: 'sound-row style-row music-row' },
    h('div', { class: 'grow' },
      'Music',
      h('span', { class: 'muted small block', 'data-music-line': current }, musicLine(current, theme())),
    ),
    h('div', { class: 'seg music-seg', role: 'group', 'aria-label': 'Music' }, ...order.map(choice)),
  );
}

/** 9bl.H.3: built into test builds only (PUBBY_TEST=1 npm run build); the real app has __PUBBY_TEST__ false. */
declare const __PUBBY_TEST__: boolean | undefined;
function previewRow(): HTMLElement | null {
  if (typeof __PUBBY_TEST__ === 'undefined' || !__PUBBY_TEST__) return null;
  return h('div', { class: 'sound-row preview-row' },
    h('button', { class: 'secondary preview-btn', onclick: () => { update({ soundOpen: false }); startPreview(); } },
      'Show all pop-ups (test build)'),
    h('p', { class: 'muted small' }, 'Sample names, nothing saved or counted. Tap to go to the next one.'),
    // 9bw.S item 8 (5.2.0): the three big scenes, without a whole game.
    h('div', { class: 'moment-test-row' },
      h('button', { class: 'secondary moment-btn', 'data-moment': 'ult', onclick: () => { update({ soundOpen: false }); playMoment('ult'); } }, 'Ultimate Round'),
      h('button', { class: 'secondary moment-btn', 'data-moment': 'win', onclick: () => { update({ soundOpen: false }); playMoment('win'); } }, 'Winner'),
      h('button', { class: 'secondary moment-btn', 'data-moment': 'last', onclick: () => { update({ soundOpen: false }); playMoment('last'); } }, 'Last place'),
      // 9bw.Y item 4 (5.2.3): the HAHAHA! scene.
      h('button', { class: 'secondary moment-btn', 'data-moment': 'haha', onclick: () => { update({ soundOpen: false }); playMoment('haha'); } }, 'HAHAHA!')));
}

export function soundOverlay(): HTMLElement {
  const close = (): void => update({ soundOpen: false });
  const s = soundSettings();
  const row = (label: string, on: boolean, vol: number, onKey: 'musicOn' | 'sfxOn', volKey: 'musicVol' | 'sfxVol'): HTMLElement => {
    const num = h('span', { class: 'vol-num' }, `${vol}%`);
    const slider = h('input', {
      type: 'range', min: '0', max: '100', step: '5', value: String(vol), class: 'vol-slider',
      'aria-label': `${label} volume`, disabled: !on,
      // While dragging: change the sound only, no redraw (a redraw would drop the slider).
      oninput: (e) => {
        const v = Number((e.target as HTMLInputElement).value);
        setSound({ [volKey]: v });
        num.textContent = `${v}%`;
      },
      onchange: () => { if (volKey === 'sfxVol') sfx('play'); update({}); },
    });
    return h('div', { class: 'sound-row' },
      h('label', { class: 'toggle' },
        h('input', {
          type: 'checkbox', checked: on,
          onchange: (e) => {
            unlockAudio();
            setSound({ [onKey]: (e.target as HTMLInputElement).checked });
            if (onKey === 'sfxOn' && (e.target as HTMLInputElement).checked) sfx('play');
            update({});
          },
        }),
        h('span', { class: 'toggle-ui', 'aria-hidden': 'true' }),
        h('span', { class: 'grow' }, label, h('span', { class: 'muted small block' }, on ? 'On' : 'Off')),
      ),
      h('div', { class: on ? 'vol-line' : 'vol-line off' }, icon('vol'), slider, num),
    );
  };
  return h('div', { class: 'overlay sound-overlay', onclick: (e) => { if (e.target === e.currentTarget) close(); } },
    h('div', { class: 'sheet sound-sheet', role: 'dialog', 'aria-label': 'Settings', 'data-scroll': 'sound' },
      h('div', { class: 'sheet-head' },
        h('h2', null, 'Settings'),
        h('button', { class: 'ghost', onclick: close }, 'Close'),
      ),
      row('Music', s.musicOn, s.musicVol, 'musicOn', 'musicVol'),
      row('Sound effects', s.sfxOn, s.sfxVol, 'sfxOn', 'sfxVol'),
      recordingSwitch(),
      tableStyleRow(),
      musicRow(),
      previewRow(),
      h('p', { class: 'small sound-note' }, 'Only this phone changes. The game carries on while this is open.'),
      h('p', { class: 'small sound-note' }, 'iPhone: turn the silent switch off to hear Pubby.'),
    ),
  );
}
