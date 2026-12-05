# kangminna.github.io

https://kangminna.github.io

Astro로 만든 블로그. `main`에 push하면 GitHub Actions가 빌드해서 Pages로 배포합니다.

## 글 쓰기

```sh
npm run new -- "글 제목" 주소
```

`src/content/blog/주소/index.md`가 생깁니다. 문체와 구성 규칙은 [WRITING.md](WRITING.md)에 있고, `npm run check:writing`으로 검사합니다. 영어판은 같은 폴더에 `index.en.md`로 둡니다. 다 쓰면 `draft: true`를 지우고 push하면 `/blog/주소/`로 올라갑니다.

- 이미지는 같은 폴더에 넣고 `![설명](./그림.png)`로 씁니다. 빌드할 때 자동으로 최적화돼요.
- `tags: [caddy, infra]`처럼 태그를 달면 `/tags/caddy/` 페이지가 생깁니다.
- 컴퓨터가 없을 때는 GitHub 레포 화면에서 `.` 키를 누르면 웹 에디터(github.dev)가 열립니다. 거기서 폴더와 `index.md`를 만들어 커밋해도 똑같이 배포돼요.

```md
---
title: "글 제목"
description: "목록에 보일 한 줄 설명 (비워도 됨)"
pubDate: 2026-12-05
tags: []
draft: true
---
```

## 로컬 실행

```sh
npm install
npm run dev      # http://localhost:4321 (draft 글은 안 보임)
npm run build
```

소개 문구, 프로젝트 목록, 링크는 `src/consts.ts`에서 고칩니다.
