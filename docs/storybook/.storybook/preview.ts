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
    backgrounds: {
      default: "light",
      values: [
        { name: "light", value: "#FFFFFF" },
        { name: "dark", value: "#171717" },
        { name: "wash", value: "#F6F6F6" },
      ],
    },
  },
};
export default preview;
