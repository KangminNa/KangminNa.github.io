import type { Lang } from '../i18n';
import { getPosts } from './posts';

// 검색 페이지가 받아 가는 색인. 글마다 본문을 "읽히는 줄" 단위로 바꿔 둔다.
// 마크다운 기호만 걷어 내고 줄 구조는 그대로 둬서, 브라우저에서 grep처럼 줄 단위로 찾는다.

type Line = { t: string; h?: string };

function clean(line: string): string {
	return line
		.replace(/<[^>]+>/g, '')
		.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/, '')
		.replace(/(\*\*|__|`)/g, '')
		.replace(/^\s*\|/, '')
		.replace(/\|\s*$/, '')
		.trimEnd();
}

function toLines(body: string): Line[] {
	const out: Line[] = [];
	let heading: string | undefined;
	let inCode = false;
	for (const raw of body.split('\n')) {
		if (/^\s*(```|~~~)/.test(raw)) {
			inCode = !inCode;
			continue;
		}
		let isHeading = false;
		if (!inCode) {
			const h = raw.match(/^#{1,6}\s+(.*)$/);
			isHeading = !!h;
			if (h) heading = clean(h[1]);
			if (/^\s*\|?\s*:?-{3,}/.test(raw)) continue; // 표 구분선
		}
		const t = inCode ? raw.trimEnd() : clean(raw);
		if (!t.trim()) continue;
		// 제목 줄은 자기 자신이 소제목이라 따로 붙이지 않는다.
		out.push(heading && !isHeading ? { t, h: heading } : { t });
	}
	return out;
}

/** 검색 페이지가 받아 가는 색인 응답. 언어마다 따로 만든다. */
export async function searchIndex(lang: Lang) {
	const posts = await getPosts(lang);
	const index = posts.map((p) => ({
		id: p.id,
		title: p.data.title,
		date: p.data.pubDate.toISOString().slice(0, 10),
		lines: toLines(p.body ?? ''),
	}));
	return new Response(JSON.stringify(index), {
		headers: { 'Content-Type': 'application/json; charset=utf-8' },
	});
}
