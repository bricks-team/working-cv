# Image carousel interaction

- Reviewed: 2026-08-17

### Sources

- [www.embla-carousel.com react](https://www.embla-carousel.com/docs/v8/get-started/react)
- [www.embla-carousel.com options](https://www.embla-carousel.com/docs/v8/api/options)
- [www.embla-carousel.com accessibility](https://www.embla-carousel.com/docs/plugins/accessibility)
- [swiperjs.com react](https://swiperjs.com/react)
- [github.com LICENSE](https://github.com/davidjerleke/embla-carousel/blob/master/LICENSE)

### Adopt

- Use Embla's React cleanup and single-slide snapping for mobile dragging.
- Keep `pan-y pinch-zoom` touch behavior so horizontal dragging does not block vertical page gestures.
- Provide arrow navigation, previous and next controls, and live position announcements in the fullscreen dialog.
- Set API animation duration to zero for reduced motion.

### Do Not Adopt

- Do not add Swiper styles, virtual slides, autoplay, or effects to a gallery limited to three images.
- Preserve local dialog semantics and ARIA contracts without relying on a preview accessibility plugin.

### Provenance

- The review used Embla Carousel 8.6.0 and official documentation checked on 2026-08-17.
- Embla uses MIT licensing. Apply structural principles without copying examples, assets, or styles.

### Local Evidence

- `apps/web/src/components/cv-image-lightbox.tsx`
- `apps/web/src/components/cv-image-lightbox.test.tsx`
