import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Button, HelpBubble, IconButton, Popover, SideNavigation, Spinner } from "./src/index";

await test("help bubbles and popovers do not overwrite each other's content component", () => {
  assert.notEqual(HelpBubble.Content, Popover.Content);
});

await test("loading prevents duplicate submission and retains the button name", () => {
  const pending = renderToStaticMarkup(
    <Button loading type="submit">
      Save
    </Button>,
  );
  assert.match(pending, /^<button\b[^>]*\bdisabled=""/);
  assert.match(pending, /aria-busy="true"/);
  assert.match(pending, />Save</);
  const ready = renderToStaticMarkup(<Button type="submit">Save</Button>);
  assert.doesNotMatch(ready, /\sdisabled=""|aria-busy="true"/);
});

await test("icon buttons and standalone progress expose accessible names", () => {
  const button = renderToStaticMarkup(<IconButton icon={<svg />} aria-label="Close" />);
  assert.match(button, /^<button\b[^>]*aria-label="Close"/);
  const status = renderToStaticMarkup(<Spinner label="Loading profile" />);
  assert.match(status, /^<output\b[^>]*aria-label="Loading profile"/);
  assert.match(status, /aria-live="polite"/);
});

await test("navigation preserves link targets and identifies only the active page", () => {
  for (const current of [true, false]) {
    const link = renderToStaticMarkup(
      <SideNavigation.Item
        current={current}
        render={<a aria-label="Dashboard" href="/dashboard" />}
      >
        Dashboard
      </SideNavigation.Item>,
    );
    assert.match(link, /^<a\b[^>]*href="\/dashboard"/);
    assert.equal(link.includes('aria-current="page"'), current);
  }
});
