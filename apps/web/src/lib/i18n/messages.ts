import { Fragment, createElement, type ReactNode } from "react";
import enMessages from "../../../messages/en.json";
import koMessages from "../../../messages/ko.json";
import type { Locale } from "~/i18n/routing";

export const messages = { en: enMessages, ko: koMessages } as const;
export type Messages = (typeof messages)[Locale];

type MessageValue = string | readonly unknown[] | { readonly [key: string]: MessageValue };
type Values = Record<string, ReactNode>;

function getValue(source: MessageValue, key: string): MessageValue | undefined {
  return key.split(".").reduce<MessageValue | undefined>((value, part) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
    return (value as { readonly [key: string]: MessageValue })[part];
  }, source);
}

function interpolate(value: string, values?: Values): string {
  return value.replace(/\{(\w+)\}/g, (match, key: string) => {
    const replacement = values?.[key];
    return typeof replacement === "string" || typeof replacement === "number"
      ? String(replacement)
      : match;
  });
}

export interface Translator {
  (key: string, values?: Values): string;
  raw: <T = unknown>(key: string) => T;
  rich: (key: string, values: Record<string, (chunks: string) => ReactNode>) => ReactNode;
}

export function createTranslator(source: MessageValue, fallbackToKey = false): Translator {
  const translate = ((key: string, values?: Values) => {
    const value = getValue(source, key);
    return typeof value === "string" && !fallbackToKey ? interpolate(value, values) : key;
  }) as Translator;
  translate.raw = <T = unknown>(key: string) => (getValue(source, key) ?? key) as T;
  translate.rich = (key, values) => {
    const value = translate(key);
    const nodes: ReactNode[] = [];
    let offset = 0;
    let rendered = false;

    for (const match of value.matchAll(/<(\w+)>(.*?)<\/\1>/gs)) {
      const [sourceTag, tag = "", chunks = ""] = match;
      const render = values[tag];
      if (!render) continue;

      const index = match.index ?? 0;
      nodes.push(value.slice(offset, index));
      nodes.push(createElement(Fragment, { key: `${tag}-${index}` }, render(chunks)));
      offset = index + sourceTag.length;
      rendered = true;
    }

    if (!rendered) return value;
    nodes.push(value.slice(offset));
    return nodes;
  };
  return translate;
}

export function getMessages(locale: Locale): Messages {
  return messages[locale];
}
