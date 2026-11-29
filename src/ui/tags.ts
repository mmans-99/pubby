/**
 * 9bc.D.5 (3.7.2): the anonymous recording tag of a profile. The profile's own random id is made once and kept
 * with its stats (so backup and restore keep it); the tag is 8 hex characters from SHA-256 of that id.
 */
import { emptyProfile } from '../session/record.ts';
import { newTagId, tagFromId } from '../session/tag.ts';
import { getState, update } from './store.ts';
import { loadProfiles, saveProfiles } from './storage.ts';

export function profileTag(name: string): string {
  const state = getState();
  const stored = loadProfiles();
  const current = state.profiles[name] ?? stored[name] ?? emptyProfile(name);
  if (current.tagId) return tagFromId(current.tagId);
  const tagId = newTagId();
  const next = { ...current, tagId };
  // The in-memory profiles and the saved ones both get the id, so a later save cannot drop it.
  update({ profiles: { ...state.profiles, [name]: next } }, false);
  saveProfiles({ ...stored, [name]: next });
  return tagFromId(tagId);
}
