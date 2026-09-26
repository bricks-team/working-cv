import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import ja from "../../../messages/ja.json";
import ko from "../../../messages/ko.json";
import zhHans from "../../../messages/zh-Hans.json";
import zhHant from "../../../messages/zh-Hant.json";

const messagesByLocale = { ja, ko, "zh-Hans": zhHans, "zh-Hant": zhHant } as const;
const messageContractPattern = /\{\/?[#\w]+\}/g;

describe("message contract", () => {
  const baseMessages: Record<string, string> = en;
  const baseKeys = Object.keys(baseMessages).sort();

  for (const [locale, messages] of Object.entries(messagesByLocale)) {
    it(`${locale} matches the English message keys and placeholders`, () => {
      const localizedMessages: Record<string, string> = messages;

      expect(Object.keys(localizedMessages).sort()).toEqual(baseKeys);

      for (const key of baseKeys) {
        expect(((localizedMessages[key] ?? "").match(messageContractPattern) ?? []).sort()).toEqual(
          ((baseMessages[key] ?? "").match(messageContractPattern) ?? []).sort(),
        );
      }
    });
  }
});
