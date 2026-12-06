# kangminna.github.io

Astro로 만든 개인 기술 블로그(한국어 원문 + 영어판). 연재 글(naru, moida)이 중심이다. `main`에 push하면 GitHub Actions가 빌드해 GitHub Pages(https://kangminna.github.io)에 배포한다.

스택: Astro 7 · TypeScript · MDX · Node 22 · GitHub Actions · GitHub Pages. 테스트 코드는 없다.

## 명령

```sh
npm ci                   # 준비
npm run dev              # http://localhost:4321 (draft 글은 안 보임)
npm run build            # 배포 전 반드시 통과
npm run check:writing    # 글쓰기 규칙 검사 (-- <글 주소>로 한 편만). 오류가 있으면 종료 코드 1
npm run new -- "제목" naru-15-something   # 새 글 폴더 (draft: true)
```

## 구조

- `src/content/blog/<주소>/index.md`(한국어 원문), `index.en.md`(영어판), 이미지는 같은 폴더. 컬렉션은 `src/content.config.ts`의 `blog`, `blogEn`이고 글 id는 폴더 이름.
- `src/pages/`: 한국어 라우트(`/blog/<주소>/`). `src/pages/en/`: 영어 라우트(`/en/...`). 파일은 view를 불러 쓰기만 한다.
- `src/views/*.astro`: 화면. 한 파일이 두 언어를 처리한다.
- `src/layouts/` (Base, BlogPost), `src/components/`, `src/styles/global.css`.
- `src/lib/`: posts(글 목록·연재 묶기), markdown, rss, llms, search-index.
- `src/i18n.ts`: 화면 문구. `src/data/profile.ts`: 소개 내용. `src/consts.ts`: 사이트 정보·프로젝트 목록.
- SEO: 메타·hreflang·구조화 데이터는 `components/BaseHead.astro`, 글별 구조화 데이터는 `layouts/BlogPost.astro`. sitemap의 lastmod는 `astro.config.mjs`가 글 머리말에서 읽는다.
- `scripts/new-post.mjs`(새 글), `scripts/check-writing.mjs`(글쓰기 검사).
- `.github/workflows/deploy.yml`: withastro/action@v3(Node 22) → actions/deploy-pages@v4. push 또는 수동 실행(workflow_dispatch).

## 글 규칙

- 글을 쓰거나 고치거나 번역하거나 제목을 정할 때는 `.claude/skills/blog-writing` 스킬과 `WRITING.md`를 따른다.
- 머리말: `title`, `description`(선택), `pubDate`, `updatedDate`(선택), `tags`, `draft`. `draft: true`는 빌드에서 빠진다.
- 연재는 주소 앞부분으로 묶는다(`naru-01-why` → 연재 naru 1편).
- 영어판은 한국어 원문과 구조를 맞춘다.
- 한 번 올린 글 주소는 바꾸지 않는다.

## 지킬 것

- `public/googled73a7b3c95870daf.html`(Search Console 소유 확인)과 `public/ads.txt`(애드센스)는 지우지 않는다.
- 커밋·푸시는 요청받았을 때만. 작업 트리의 다른 초안(`draft: true`)은 커밋에 섞지 않는다.
- 화면 문구는 view에 직접 쓰지 말고 `src/i18n.ts`에 둔다.
- 코드를 고친 뒤에는 `npm run build`, 글을 고친 뒤에는 `npm run check:writing`을 돌린다.
