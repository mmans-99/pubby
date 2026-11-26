/**
 * 9az.1 (3.7.0): the computer-player style the player chose in Settings, kept on this phone. It lives under its
 * own key, so it survives updates like the sound settings. Default Classic. Storage may be missing (checks run
 * under node), in which case the choice lasts for the visit only.
 */

import { normalizeStyle, type AiStyle } from './people.ts';

const KEY = 'pubby.ai.style.v1';

function load(): AiStyle {
  try {
    return normalizeStyle(localStorage.getItem(KEY));
  } catch {
    return 'classic';
  }
}

let current: AiStyle = load();

/** The style chosen on this phone (Classic unless the player picked Like people). */
export function aiStyle(): AiStyle {
  return current;
}

export function setAiStyle(style: AiStyle): void {
  current = normalizeStyle(style);
  try {
    localStorage.setItem(KEY, current);
  } catch {
    /* storage full or blocked: the choice still holds for this visit */
  }
}
