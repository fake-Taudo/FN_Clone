// Bekannte Datenarten und ihre höchste Schema-Version (für den Import, 16.1).
import { FREUNDE_KEY, FREUNDE_VERSION } from "./freunde";
import { PROFILE_KEY, PROFILE_VERSION } from "./profile";
import { SAVE_VERSION, isSaveKey } from "./saves";
import { SETTINGS_KEY, SETTINGS_VERSION } from "./settings";

export function knownVersion(name: string): number | null {
  if (name === SETTINGS_KEY) return SETTINGS_VERSION;
  if (name === PROFILE_KEY) return PROFILE_VERSION;
  if (name === FREUNDE_KEY) return FREUNDE_VERSION;
  if (isSaveKey(name)) return SAVE_VERSION;
  return null;
}
