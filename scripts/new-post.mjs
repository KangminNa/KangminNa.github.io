// 사용법: npm run new -- "글 제목" [주소]
// 예)     npm run new -- "Caddy로 리버스 프록시 옮긴 이야기" caddy-migration
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [title, slugArg] = process.argv.slice(2);
if (!title) {
	console.error('사용법: npm run new -- "글 제목" [주소]');
	process.exit(1);
}

const now = new Date();
const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
	.map((n) => String(n).padStart(2, '0'))
	.join('-');

const slug =
	slugArg ||
	title
		.trim()
		.toLowerCase()
		.replace(/[^\p{L}\p{N}\s-]/gu, '')
		.replace(/\s+/g, '-');

// 글마다 폴더를 만들어서 이미지를 같은 폴더에 둘 수 있게 합니다.
const dir = join('src/content/blog', slug);
const file = join(dir, 'index.md');
if (existsSync(file)) {
	console.error(`이미 있어요: ${file}`);
	process.exit(1);
}
mkdirSync(dir, { recursive: true });
writeFileSync(
	file,
	`---
title: ${JSON.stringify(title)}
description: ""
pubDate: ${date}
tags: []
draft: true
---

`,
);
console.log(`만들었어요: ${file}`);
console.log('다 쓰면 draft: true를 지우고 push하세요.');
