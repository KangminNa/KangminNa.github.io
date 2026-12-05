import { PERSON, PERSON_EN, PROJECTS, SITE_TITLE } from '../consts';
import { type Lang, ui } from '../i18n';
import { postMarkdown, postURL, ymd } from './markdown';
import { getPosts, type Post, seriesOf } from './posts';

const SITE = 'https://kangminna.github.io';
const text = (body: string) => new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

const SERIES_NAME: Record<Lang, Record<string, string>> = {
	ko: {
		naru: '나루(Naru): Go로 만든 리버스 프록시·배포 도구 개발기',
		moida: 'Moida: AI 에이전트 런타임 개발기',
	},
	en: {
		naru: 'Naru: building a reverse proxy and deploy tool in Go',
		moida: 'Moida: building an AI agent runtime',
	},
};

function postSections(posts: Post[], lang: Lang) {
	const groups = new Map<string, Post[]>();
	for (const p of posts.slice().reverse()) {
		const key = seriesOf(p)?.key ?? 'etc';
		groups.set(key, [...(groups.get(key) ?? []), p]);
	}
	const lines: string[] = [];
	for (const [key, list] of groups) {
		lines.push(`### ${SERIES_NAME[lang][key] ?? (lang === 'en' ? 'Posts' : '글')}`, '');
		for (const p of list) {
			const md = postURL(p, lang).replace(/\/$/, '.md');
			lines.push(`- [${p.data.title}](${md}): ${p.data.description ?? ''} (${ymd(p.data.pubDate)})`);
		}
		lines.push('');
	}
	return lines;
}

// https://llmstxt.org 형식. AI가 이 사이트를 빠르게 파악하도록 요약과 글 목록을 둔다.
export async function llmsTxt() {
	const [ko, en] = await Promise.all([getPosts('ko'), getPosts('en')]);
	const lines = [
		`# ${SITE_TITLE}`,
		'',
		`> ${ui('en').siteDescription}`,
		'',
		`Personal dev blog of ${PERSON.name}, written in Korean with English translations. Posts record design decisions, failures and measured numbers from projects I built and run myself. Every post is also available as raw Markdown (.md).`,
		'',
		`${PERSON.name}의 개발 블로그입니다. 직접 만들고 운영한 프로젝트의 설계 결정과 실패, 측정한 숫자를 기록합니다. 한국어가 원문이고 영어 번역이 있습니다.`,
		'',
		`- About: ${PERSON_EN.url}`,
		`- 소개: ${PERSON.url}`,
		`- GitHub: ${PERSON.sameAs[0]}`,
		`- Full text (English): ${SITE}/en/llms-full.txt`,
		`- 전체 본문(한국어): ${SITE}/llms-full.txt`,
		'',
		'## English',
		'',
		...postSections(en, 'en'),
		'## 한국어',
		'',
		...postSections(ko, 'ko'),
		'## Projects',
		'',
		...PROJECTS.map((p) => `- [${p.name}](${p.href}): ${p.descEn}`),
		'',
	];
	return text(lines.join('\n'));
}

export async function fullText(lang: Lang) {
	const posts = (await getPosts(lang)).slice().reverse();
	return text(posts.map((p) => postMarkdown(p, lang)).join('\n---\n\n'));
}
