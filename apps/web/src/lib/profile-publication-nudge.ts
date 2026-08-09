const STORAGE_KEY_PREFIX = "working-cv:profile-publication-nudge:v1:";
const consumedThisSession = new Set<string>();

interface NudgeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getStorage(): NudgeStorage | null {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

export function consumeProfilePublicationNudge(ownerId: string, storage = getStorage()) {
  const key = `${STORAGE_KEY_PREFIX}${encodeURIComponent(ownerId)}`;
  if (consumedThisSession.has(key)) return false;

  try {
    if (storage?.getItem(key)) {
      consumedThisSession.add(key);
      return false;
    }
    storage?.setItem(key, "shown");
  } catch {
    consumedThisSession.add(key);
    return true;
  }

  consumedThisSession.add(key);
  return true;
}
