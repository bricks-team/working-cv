# 이미지 캐러셀 상호작용

- Reviewed: 2026-08-17

### Sources

- [Embla Carousel React 공식 문서](https://www.embla-carousel.com/docs/v8/get-started/react)
- [Embla Carousel 옵션 공식 문서](https://www.embla-carousel.com/docs/v8/api/options)
- [Embla Carousel 접근성 공식 문서](https://www.embla-carousel.com/docs/plugins/accessibility)
- [Swiper React 공식 문서](https://swiperjs.com/react)
- [Embla Carousel MIT 라이선스](https://github.com/davidjerleke/embla-carousel/blob/master/LICENSE)

### Adopt

- React 생명주기 정리를 제공하는 Embla 훅과 한 장 단위 스냅을 사용해 모바일 드래그를 처리해요.
- 뷰포트는 가로 드래그와 세로 페이지 제스처가 충돌하지 않도록 `pan-y pinch-zoom` 터치 동작을 유지해요.
- 키보드 방향키, 이전·다음 버튼, 현재 위치의 live 안내는 애플리케이션의 전체화면 다이얼로그에서 명시적으로 제공해요.
- 모션 감소 환경에서는 API 이동 애니메이션 시간을 0으로 설정해요.

### Do Not Adopt

- 최대 3장인 갤러리에 필요하지 않은 Swiper의 모듈별 CSS, 가상 슬라이드, 자동 재생과 효과 모듈은 사용하지 않아요.
- 시험판 접근성 플러그인에 의존하지 않고 현재 디자인 시스템의 다이얼로그 의미 구조와 앱의 ARIA 계약을 유지해요.

### Provenance

- Embla Carousel 8.6.0과 2026-08-17에 확인한 공식 문서를 기준으로 검토했어요. 라이브러리는 MIT 라이선스이며 문서의 구조 원칙만 적용하고 코드, 예제 자산과 스타일을 복사하지 않아요.

### Local Evidence

- `apps/web/src/components/cv-image-lightbox.tsx`
- `apps/web/src/components/cv-image-lightbox.test.tsx`
