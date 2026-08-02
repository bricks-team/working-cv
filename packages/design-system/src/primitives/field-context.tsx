"use client";

import { createContext, useContext, useId, useMemo, type ReactNode } from "react";

interface FieldContextValue {
  controlId: string;
  disabled: boolean;
  form?: string;
  invalid: boolean;
  name?: string;
  required: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

export function FieldContextProvider({
  children,
  id,
  disabled = false,
  form,
  invalid = false,
  required = false,
  name,
}: {
  children: ReactNode;
  id?: string;
  disabled?: boolean;
  form?: string;
  invalid?: boolean;
  name?: string;
  required?: boolean;
}) {
  const generatedId = useId();
  const value = useMemo(
    () => ({ controlId: id ?? generatedId, disabled, form, invalid, name, required }),
    [disabled, form, generatedId, id, invalid, name, required],
  );
  return <FieldContext value={value}>{children}</FieldContext>;
}

export function useFieldContext() {
  return useContext(FieldContext);
}
