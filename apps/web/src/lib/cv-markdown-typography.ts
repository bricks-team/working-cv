export const cvMarkdownTypography = {
  body: { fontSize: 14, lineHeight: 25, paragraphGap: 14 },
  heading: {
    after: 8,
    lineHeight: 1.35,
    levels: [
      { fontSize: 23, before: 29, fontWeight: 600 },
      { fontSize: 19, before: 25, fontWeight: 600 },
      { fontSize: 16, before: 22, fontWeight: 600 },
      { fontSize: 14, before: 18, fontWeight: 550 },
      { fontSize: 13, before: 15, fontWeight: 500 },
    ],
  },
} as const;
