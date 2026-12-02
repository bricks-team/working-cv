import type { Preview } from "@storybook/react";
import { ThemeDecorator } from "../stories/components/theme-decorator";
import "../styles/globals.css";

const preview: Preview = {
  beforeEach: ({ canvasElement, parameters }) => {
    const root = canvasElement.ownerDocument.documentElement;
    const previousTheme = root.getAttribute("data-theme");
    const theme = parameters.theme ?? "light";
    if (previousTheme === theme) return;

    root.setAttribute("data-theme", theme);
    return () => {
      if (previousTheme === null) root.removeAttribute("data-theme");
      else root.setAttribute("data-theme", previousTheme);
    };
  },
  decorators: [ThemeDecorator],
  parameters: {
    controls: {
      matchers: {
        color: /(?:background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};
export default preview;
