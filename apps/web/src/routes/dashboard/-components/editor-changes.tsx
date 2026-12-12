import { useBlocker } from "@tanstack/react-router";
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { m } from "~/paraglide/messages";

export const documentSaveKey = "saving:document";

type EditorStatus = "clean" | "dirty" | "saving-document";

interface ChangesContextValue {
  readonly track: (key: string, active: boolean) => void;
  readonly reset: () => void;
  readonly confirmLeave: () => boolean;
}

const ChangesContext = createContext<ChangesContextValue | null>(null);
const StatusContext = createContext<EditorStatus>("clean");

export function EditorChangesProvider({ children }: { readonly children: ReactNode }) {
  const [status, setStatus] = useState<EditorStatus>("clean");
  const [changes] = useState(() => {
    const dirty = new Set<string>();
    const saving = () => [...dirty].some((key) => key.startsWith("saving:"));
    return {
      track(key: string, active: boolean) {
        if (dirty.has(key) === active) return;
        if (active) dirty.add(key);
        else dirty.delete(key);
        if (dirty.has(documentSaveKey)) setStatus("saving-document");
        else setStatus(dirty.size ? "dirty" : "clean");
      },
      reset() {
        dirty.clear();
        setStatus("clean");
      },
      confirmLeave: () =>
        !saving() && (!dirty.size || window.confirm(m.dashboard_unsaved_confirm())),
      hasDirty: () => dirty.size > 0,
    };
  });
  useBlocker({
    shouldBlockFn: () => !changes.confirmLeave(),
    enableBeforeUnload: changes.hasDirty,
  });
  return (
    <ChangesContext value={changes}>
      <StatusContext value={status}>{children}</StatusContext>
    </ChangesContext>
  );
}

export function useEditorStatus() {
  return useContext(StatusContext);
}

export function useLeaveGuard() {
  const context = useContext(ChangesContext);
  return context?.confirmLeave ?? (() => true);
}

export function useResetChanges() {
  const context = useContext(ChangesContext);
  return useCallback(() => context?.reset(), [context]);
}

export function useTrackWork(key: string) {
  const context = useContext(ChangesContext);
  const track = useCallback((active: boolean) => context?.track(key, active), [context, key]);
  useLayoutEffect(() => () => track(false), [track]);
  return track;
}

export function useUnsavedWork(key: string, dirty: boolean) {
  const track = useTrackWork(key);
  useLayoutEffect(() => track(dirty), [dirty, track]);
}

export function useEditorChanges<T extends object>(key: string, defaultValues: T) {
  const trackWork = useTrackWork(key);
  const baseline = useRef(JSON.stringify(defaultValues));
  const current = useRef(defaultValues);
  const track = useCallback(
    (values: T) => {
      current.current = values;
      trackWork(JSON.stringify(values) !== baseline.current);
    },
    [trackWork],
  );
  const saved = useCallback(
    (values: T) => {
      baseline.current = JSON.stringify(values);
      track(current.current);
    },
    [track],
  );
  return { defaultValues, track, saved };
}

export function ChangesTracker<T>({
  values,
  track,
}: {
  readonly values: T;
  readonly track: (values: T) => void;
}) {
  useLayoutEffect(() => track(values), [track, values]);
  return null;
}
