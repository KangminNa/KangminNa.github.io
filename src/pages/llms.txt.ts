import type { APIRoute } from 'astro';
import { PERSON, PROJECTS, SITE_DESCRIPTION, SITE_TITLE } from '../consts';
import { postURL, ymd } from '../lib/markdown';
import { getPosts, seriesOf } from '../lib/posts';

// https://llmstxt.org 형식. AI가 이 사이트를 빠르게 파악하도록 요약과 글 목록을 둔다.
const SERIES_NAME: Record<string, string> = {
	naru: '나루(Naru): Go로 만든 리버스 프록시·배포 도구 개발기',
	moida: 'Moida: AI 에이전트 런타임 개발기',
};

export const GET: APIRoute = async () => {
	const posts = (await getPosts()).slice().reverse();
	const groups = new Map<string, typeof posts>();
	for (const p of posts) {
		const key = seriesOf(p)?.key ?? 'etc';
		groups.set(key, [...(groups.get(key) ?? []), p]);
	}

	const lines = [
		`# ${SITE_TITLE}`,
		'',
		`> ${SITE_DESCRIPTION}`,
		'',
		`${PERSON.name}의 개발 블로그입니다. 직접 만들고 운영한 프로젝트의 설계 결정과 실패, 측정한 숫자를 한국어로 기록합니다. 각 글은 마크다운 원문(.md)으로도 읽을 수 있습니다.`,
		'',
		`- 소개: ${PERSON.url}`,
		`- GitHub: ${PERSON.sameAs[0]}`,
		`- 전체 본문: https://kangminna.github.io/llms-full.txt`,
		'',
	];
	for (const [key, list] of groups) {
		lines.push(`## ${SERIES_NAME[key] ?? '글'}`, '');
		for (const p of list) {
			const md = postURL(p).replace(/\/$/, '.md');
			lines.push(`- [${p.data.title}](${md}): ${p.data.description ?? ''} (${ymd(p.data.pubDate)})`);
		}
		lines.push('');
	}
	lines.push('## 프로젝트', '');
	for (const p of PROJECTS) lines.push(`- [${p.name}](${p.href}): ${p.desc}`);
	lines.push('');

	return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
