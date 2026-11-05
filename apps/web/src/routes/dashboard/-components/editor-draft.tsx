import { clearEditorDrafts } from "~/lib/editor-draft-storage";
export { clearEditorDrafts } from "~/lib/editor-draft-storage";
import { useBlocker } from "@tanstack/react-router";
import { Button, Callout } from "@working-cv/design-system";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { m } from "~/paraglide/messages";

const prefix = "working-cv:draft:";
const maxAge = 24 * 60 * 60 * 1000;
const maxBytes = 100_000;

interface DraftContextValue {
  readonly owner: string;
  readonly dirty: Map<string, boolean>;
  readonly confirmLeave: () => boolean;
}

const DraftContext = createContext<DraftContextValue | null>(null);

export function EditorDraftProvider({
  children,
  owner,
}: {
  readonly children: ReactNode;
  readonly owner: string;
}) {
  const dirty = useRef(new Map<string, boolean>()).current;
  const hasDirty = useCallback(() => [...dirty.values()].some(Boolean), [dirty]);
  const confirmLeave = useCallback(() => {
    if ([...dirty].some(([key, value]) => key.startsWith("saving:") && value)) return false;
    return !hasDirty() || window.confirm(m.dashboard_unsaved_confirm());
  }, [dirty, hasDirty]);
  useBlocker({ shouldBlockFn: () => !confirmLeave(), enableBeforeUnload: hasDirty });
  const value = useMemo(() => ({ owner, dirty, confirmLeave }), [owner, dirty, confirmLeave]);
  return <DraftContext value={value}>{children}</DraftContext>;
}

export function useDraftGuard() {
  const context = useContext(DraftContext);
  return context?.confirmLeave ?? (() => true);
}

export function useDraftReset() {
  const context = useContext(DraftContext);
  return useCallback(() => {
    if (context) {
      context.dirty.clear();
      clearEditorDrafts(context.owner);
    }
  }, [context]);
}

export function useUnsavedWork(key: string, dirty: boolean) {
  const context = useContext(DraftContext);
  useEffect(() => {
    context?.dirty.set(key, dirty);
    return () => {
      context?.dirty.delete(key);
    };
  }, [context, dirty, key]);
}

function storageKey(owner: string, key: string) {
  return `${prefix}${encodeURIComponent(owner)}:${key}`;
}

function matchesDefaults(value: unknown, defaults: unknown): boolean {
  if (defaults === undefined) return value === undefined || typeof value === "string";
  if (Array.isArray(defaults)) {
    return (
      Array.isArray(value) &&
      value.every((entry) => entry !== null && (typeof entry !== "object" || !Array.isArray(entry)))
    );
  }
  if (typeof defaults !== "object" || defaults === null) return typeof value === typeof defaults;
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.entries(defaults).every(([key, entry]) => {
    const candidate = Reflect.get(value, key);
    if (key === "links")
      return (
        Array.isArray(candidate) &&
        candidate.every(
          (link) =>
            typeof link === "object" &&
            link !== null &&
            typeof link.label === "string" &&
            typeof link.url === "string" &&
            typeof link._id === "number",
        )
      );
    if (key === "tags")
      return Array.isArray(candidate) && candidate.every((tag) => typeof tag === "string");
    return matchesDefaults(candidate, entry);
  });
}

function restore<T>(
  key: string | null,
  baseline: string,
  fallback: T,
): { values: T; stale: boolean } | null {
  if (!key || typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw || raw.length > maxBytes) return null;
    const draft: unknown = JSON.parse(raw);
    if (
      typeof draft !== "object" ||
      draft === null ||
      !("version" in draft) ||
      draft.version !== 1 ||
      !("savedAt" in draft) ||
      !("baseline" in draft) ||
      !("values" in draft)
    )
      return null;
    if (
      typeof draft.savedAt !== "number" ||
      Date.now() - draft.savedAt > maxAge ||
      draft.savedAt > Date.now()
    ) {
      sessionStorage.removeItem(key);
      return null;
    }
    if (
      key.includes(":education:") &&
      typeof draft.values === "object" &&
      draft.values !== null &&
      !Array.isArray(draft.values) &&
      !("doubleMajor" in draft.values)
    ) {
      draft.values = { ...draft.values, doubleMajor: "" };
    }
    if (!matchesDefaults(draft.values, fallback)) return null;
    return { values: draft.values as T, stale: draft.baseline !== baseline };
  } catch {
    return null;
  }
}

export function useEditorDraft<T extends object>(key: string, defaultValues: T) {
  const context = useContext(DraftContext);
  const draftKey = context ? storageKey(context.owner, key) : null;
  const baseline = useRef(JSON.stringify(defaultValues));
  const [recovered] = useState(() => restore(draftKey, baseline.current, defaultValues));
  const [notice, setNotice] = useState(Boolean(recovered));
  const [pendingRecovery, setPendingRecovery] = useState(Boolean(recovered?.stale));
  const pendingRef = useRef(pendingRecovery);
  const valuesRef = useRef(recovered && !recovered.stale ? recovered.values : defaultValues);
  const track = useCallback(
    (values: T) => {
      valuesRef.current = values;
      const serialized = JSON.stringify(values);
      const dirty = serialized !== baseline.current;
      context?.dirty.set(key, dirty);
      if (!draftKey || pendingRef.current) return;
      try {
        if (!dirty) sessionStorage.removeItem(draftKey);
        else {
          const value = JSON.stringify({
            version: 1,
            baseline: baseline.current,
            savedAt: Date.now(),
            values,
          });
          if (value.length <= maxBytes) sessionStorage.setItem(draftKey, value);
        }
      } catch {
        return;
      }
    },
    [context, draftKey, key],
  );
  const saved = useCallback(
    (values: T) => {
      baseline.current = JSON.stringify(values);
      pendingRef.current = false;
      setPendingRecovery(false);
      setNotice(false);
      track(valuesRef.current);
    },
    [track],
  );
  const discard = useCallback(() => {
    const original = JSON.parse(baseline.current) as T;
    pendingRef.current = false;
    setPendingRecovery(false);
    setNotice(false);
    track(original);
    return original;
  }, [track]);
  const recover = useCallback(() => {
    pendingRef.current = false;
    setPendingRecovery(false);
    const values = recovered?.values ?? valuesRef.current;
    track(values);
    return values;
  }, [recovered, track]);
  useEffect(
    () => () => {
      context?.dirty.delete(key);
    },
    [context, key],
  );
  return {
    defaultValues: recovered && !recovered.stale ? recovered.values : defaultValues,
    discard,
    notice,
    pendingRecovery,
    recover,
    saved,
    track,
  };
}

export function DraftTracker<T>({
  values,
  track,
}: {
  readonly values: T;
  readonly track: (values: T) => void;
}) {
  useEffect(() => track(values), [track, values]);
  return null;
}

export function DraftNotice({
  onDiscard,
  onRestore,
}: {
  readonly onDiscard: () => void;
  readonly onRestore?: () => void;
}) {
  return (
    <Callout tone="informative">
      <p>{onRestore ? m.dashboard_draft_changed() : m.dashboard_draft_recovered()}</p>
      {onRestore ? (
        <Button onClick={onRestore} size="small" type="button" variant="outline">
          {m.dashboard_draft_restore()}
        </Button>
      ) : null}
      <Button onClick={onDiscard} size="small" type="button" variant="ghost">
        {m.dashboard_draft_discard()}
      </Button>
    </Callout>
  );
}
