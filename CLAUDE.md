# kangminna.github.io

Astro로 만든 개인 기술 블로그. `main`에 push하면 GitHub Actions가 빌드해 GitHub Pages에 배포한다.

## 명령

```sh
npm run dev              # http://localhost:4321 (draft 글은 안 보임)
npm run build            # 배포 전 반드시 통과
npm run new -- "제목" naru-15-something   # 새 글 폴더 (draft: true)
npm run check:writing    # 글쓰기 규칙 검사 (-- <글 주소>로 한 편만)
```

## 글 작업

- 글을 쓰거나, 고치거나, 번역하거나, 제목을 정할 때는 **blog-writing 스킬**을 쓴다. 규칙 원문은 [WRITING.md](WRITING.md).
- 글은 `src/content/blog/<주소>/index.md`(한국어 원문)와 `index.en.md`(영어판). 이미지는 같은 폴더.
- 한국어 주소는 루트(`/blog/<주소>/`), 영어는 `/en/` 아래. 한 번 올린 주소는 바꾸지 않는다.

## 코드 구조

- 화면은 `src/views/*.astro` 하나가 두 언어를 처리한다. `src/pages/`와 `src/pages/en/`의 파일은 view를 불러 쓰기만 한다.
- 화면 문구는 `src/i18n.ts`, 소개 내용은 `src/data/profile.ts`, 사이트 정보·프로젝트 목록은 `src/consts.ts`.
- 프로젝트 사례(`/projects/<slug>/`)의 내용은 `src/data/cases.ts`. 측정하지 않은 숫자는 쓰지 않는다.
- 첫 화면 대표 글은 `src/consts.ts`의 `FEATURED`에 글 id로 적는다. `NEWS_TAGS` 태그가 붙은 뉴스 글은 첫 화면 대신 `/news/`에 모인다.
- SEO: 메타·hreflang·구조화 데이터는 `src/components/BaseHead.astro`, 글별 구조화 데이터는 `src/layouts/BlogPost.astro`.
- `public/googled73a7b3c95870daf.html`(Search Console 소유 확인)과 `public/ads.txt`(애드센스)는 지우지 않는다.

## 지킬 것

- 커밋·푸시는 요청받았을 때만. 작업 트리에서 수정 중인 다른 글(`draft: true` 초안 등)은 커밋에 섞지 않는다.
