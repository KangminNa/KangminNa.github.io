# kangminna.github.io

Astro로 만든 개인 기술 블로그(한국어 원문 + 영어판). `main`에 push하면 GitHub Actions(`.github/workflows/deploy.yml`, withastro/action, Node 22)가 빌드해 GitHub Pages(https://kangminna.github.io)에 배포한다. 같은 내용이 [CLAUDE.md](CLAUDE.md)에도 있다.

## 스택

Node(>=22.23.4) · npm · Astro 7 · @astrojs/mdx · @astrojs/sitemap · @astrojs/rss · sharp · TypeScript. 테스트 · 린트 도구는 없다.

## 명령

```sh
npm ci                   # 준비
npm run dev              # http://localhost:4321 (draft 글은 안 보임)
npm run build            # 배포 전 반드시 통과 (dist/)
npm run new -- "제목" naru-15-something   # 새 글 폴더 (draft: true)
npm run check:writing    # 글쓰기 규칙 검사 (-- <글 주소>로 한 편만)
```

## 폴더

- `src/content/blog/<주소>/index.md`: 한국어 원문. `index.en.md`: 영어판. 이미지는 같은 폴더(`./그림.png`). 글 id는 폴더 이름.
- `src/content.config.ts`: 컬렉션 `blog`(index.md)와 `blogEn`(index.en.md), 머리말 스키마(title · description · pubDate · updatedDate · tags · draft). `draft: true`는 빌드에서 빠진다.
- `src/views/*.astro`: 화면. 한 파일이 두 언어를 처리한다.
- `src/pages/`(한국어, 루트)와 `src/pages/en/`(영어): view를 불러 쓰기만 한다. RSS · llms.txt · search-index.json · `[slug].md.ts`(글 원문)도 여기.
- `src/layouts/`(Base · BlogPost), `src/components/`(BaseHead · Header · Footer · Comments · FormattedDate), `src/styles/global.css`.
- `src/lib/`: posts · markdown · rss · llms · search-index 보조 코드.
- `src/i18n.ts`: 화면 문구. `src/data/profile.ts`: 소개 내용. `src/consts.ts`: 사이트 정보 · 글쓴이(PERSON) · 프로젝트 목록(PROJECTS).
- `scripts/`: `new-post.mjs`, `check-writing.mjs`.
- `astro.config.mjs`: sitemap(lastmod는 글 머리말 날짜, draft 제외, hreflang) 설정.
- `public/`: 정적 파일. `googled73a7b3c95870daf.html`(Search Console 소유 확인)과 `ads.txt`(애드센스)는 지우지 않는다.

## 규칙

- 글을 쓰거나 고치거나 번역하거나 제목을 정할 때는 `.claude/skills/blog-writing` 스킬과 [WRITING.md](WRITING.md)를 따르고 `npm run check:writing`으로 검사한다.
- 한국어 주소는 `/blog/<주소>/`, 영어는 `/en/blog/<주소>/`. 한 번 올린 주소는 바꾸지 않는다.
- 화면 문구는 `src/i18n.ts`, 소개는 `src/data/profile.ts`, 프로젝트 목록은 `src/consts.ts`에 둔다. 새 화면은 view 하나로 두 언어를 처리한다.
- 프로젝트 사례(`/projects/<slug>/`)의 내용은 `src/data/cases.ts`. 측정하지 않은 숫자는 쓰지 않는다.
- 첫 화면 대표 글은 `src/consts.ts`의 `FEATURED`에 글 id로 적는다. `NEWS_TAGS` 태그가 붙은 뉴스 글은 첫 화면 대신 `/news/`에 모인다.
- SEO(메타 · hreflang · 구조화 데이터)는 `src/components/BaseHead.astro`, 글별 구조화 데이터는 `src/layouts/BlogPost.astro`.
- 커밋 · 푸시는 요청받았을 때만. 작업 트리의 다른 초안(`draft: true`)은 커밋에 섞지 않는다.
- 비밀값은 저장소에 두지 않는다.

## 테스트

자동 테스트는 없다. 변경 뒤 `npm run build`가 통과하는지, 글을 건드렸으면 `npm run check:writing`이 통과하는지 본다.
