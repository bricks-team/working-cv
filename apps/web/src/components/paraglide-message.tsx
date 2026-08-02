import { Fragment, type ReactNode } from "react";
import type { MessagePart } from "~/paraglide/runtime";

interface ParaglideMessageProps {
  readonly markup: Record<string, ({ children }: { children: ReactNode }) => ReactNode>;
  readonly message: { parts: () => MessagePart[] };
}

export function ParaglideMessage({ markup, message }: ParaglideMessageProps) {
  const root: ReactNode[] = [];
  const stack: { children: ReactNode[]; name: string }[] = [];
  let children = root;

  for (const part of message.parts()) {
    if (part.type === "text") {
      children.push(part.value);
      continue;
    }
    if (part.type === "markup-start") {
      stack.push({ children, name: part.name });
      children = [];
      continue;
    }
    if (part.type === "markup-standalone") {
      children.push(
        <Fragment key={`${part.name}-${children.length}`}>
          {markup[part.name]?.({ children: null })}
        </Fragment>,
      );
      continue;
    }
    const parent = stack.pop();
    if (!parent) continue;
    const render = markup[part.name];
    parent.children.push(
      <Fragment key={`${part.name}-${parent.children.length}`}>
        {render ? render({ children }) : children}
      </Fragment>,
    );
    children = parent.children;
  }

  return <>{root}</>;
}
