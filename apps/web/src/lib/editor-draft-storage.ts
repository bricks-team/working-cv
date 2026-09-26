export function clearEditorDrafts(owner?: string) {
  try {
    const prefix =
      owner == null ? "working-cv:draft:" : `working-cv:draft:${encodeURIComponent(owner)}:`;
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(prefix)) sessionStorage.removeItem(key);
    }
  } catch {
    return;
  }
}
