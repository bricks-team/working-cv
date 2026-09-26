import type { Preview } from "@storybook/react";
import { ThemeDecorator } from "../stories/components/theme-decorator";
import "../styles/globals.css";

const preview: Preview = {
  decorators: [ThemeDecorator],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};
export default preview;
