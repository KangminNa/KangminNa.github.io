# kangminna.github.io

https://kangminna.github.io

Astro로 만든 블로그. `main`에 push하면 GitHub Actions가 빌드해서 Pages로 배포합니다.

## 글 쓰기

`src/content/blog/_template.md`를 복사해서 `src/content/blog/<주소>.md`로 저장하고 `draft: true`를 지우면 됩니다.

## 로컬 실행

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # dist/
```

프로젝트 목록과 링크는 `src/consts.ts`에서 고칩니다.
