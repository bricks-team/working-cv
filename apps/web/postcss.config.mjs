import tailwindcss from "@tailwindcss/postcss";

const config = {
  plugins: [
    tailwindcss(),
    {
      postcssPlugin: "pretendard-optional-font-display",
      Declaration: {
        "font-display"(declaration) {
          if (
            declaration.value === "swap" &&
            /[/\\]pretendardvariable-dynamic-subset\.css(?:\?|$)/.test(
              declaration.source?.input.file ?? "",
            )
          ) {
            declaration.value = "optional";
          }
        },
      },
    },
  ],
};

export default config;
