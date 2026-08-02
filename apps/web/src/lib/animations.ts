export const fadeIn = (delay = 0, reducedMotion = false) =>
  reducedMotion
    ? {
        animate: { opacity: 1 },
        initial: false,
        transition: { duration: 0 },
      }
    : {
        initial: { opacity: 0, transform: "translateY(4px)" },
        animate: { opacity: 1, transform: "translateY(0)" },
        transition: { duration: 0.35, ease: "easeOut" as const, delay },
      };
