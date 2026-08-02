import type { StorybookConfig } from "@storybook/react-vite";

const STORYBOOK_IFRAME_CHUNK_WARNING_LIMIT_KB = 1200;

const config: StorybookConfig = {
  stories: ["../stories/**/*.stories.@(ts|tsx)"],
  framework: "@storybook/react-vite",
  viteFinal: async (config) => {
    const tailwindcss = await import("@tailwindcss/vite");
    config.plugins = [tailwindcss.default(), ...(config.plugins || [])];
    config.build = {
      ...config.build,
      chunkSizeWarningLimit: STORYBOOK_IFRAME_CHUNK_WARNING_LIMIT_KB,
    };
    return config;
  },
};
export default config;
