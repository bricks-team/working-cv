import { useBlocker } from "@tanstack/react-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { m } from "~/paraglide/messages";

interface ChangesContextValue {
  readonly dirty: Map<string, boolean>;
  readonly confirmLeave: () => boolean;
}

const ChangesContext = createContext<ChangesContextValue | null>(null);

export function EditorChangesProvider({ children }: { readonly children: ReactNode }) {
  const dirty = useRef(new Map<string, boolean>()).current;
  const hasDirty = useCallback(() => [...dirty.values()].some(Boolean), [dirty]);
  const confirmLeave = useCallback(() => {
    if ([...dirty].some(([key, value]) => key.startsWith("saving:") && value)) return false;
    return !hasDirty() || window.confirm(m.dashboard_unsaved_confirm());
  }, [dirty, hasDirty]);
  useBlocker({ shouldBlockFn: () => !confirmLeave(), enableBeforeUnload: hasDirty });
  const value = useMemo(() => ({ dirty, confirmLeave }), [dirty, confirmLeave]);
  return <ChangesContext value={value}>{children}</ChangesContext>;
}

export function useLeaveGuard() {
  const context = useContext(ChangesContext);
  return context?.confirmLeave ?? (() => true);
}

export function useResetChanges() {
  const context = useContext(ChangesContext);
  return useCallback(() => {
    if (context) {
      context.dirty.clear();
    }
  }, [context]);
}

export function useUnsavedWork(key: string, dirty: boolean) {
  const context = useContext(ChangesContext);
  useEffect(() => {
    context?.dirty.set(key, dirty);
    return () => {
      context?.dirty.delete(key);
    };
  }, [context, dirty, key]);
}

export function useEditorChanges<T extends object>(key: string, defaultValues: T) {
  const context = useContext(ChangesContext);
  const baseline = useRef(JSON.stringify(defaultValues));
  const current = useRef(defaultValues);
  const track = useCallback(
    (values: T) => {
      current.current = values;
      context?.dirty.set(key, JSON.stringify(values) !== baseline.current);
    },
    [context, key],
  );
  const saved = useCallback(
    (values: T) => {
      baseline.current = JSON.stringify(values);
      track(current.current);
    },
    [track],
  );
  useEffect(
    () => () => {
      context?.dirty.delete(key);
    },
    [context, key],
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
  useEffect(() => track(values), [track, values]);
  return null;
}
