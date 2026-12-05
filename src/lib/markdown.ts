import { personOf, SITE_TITLE } from '../consts';
import { type Lang, localize } from '../i18n';
import type { Post } from './posts';

const SITE = 'https://kangminna.github.io';

export const postURL = (p: Post, lang: Lang = 'ko') => `${SITE}${localize(`/blog/${p.id}/`, lang)}`;
export const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** AI가 읽기 좋은 글 한 편의 마크다운. 앞머리에 제목·주소·날짜를 붙이고, 로컬 이미지는 설명만 남긴다. */
const LABELS = {
	ko: { url: '주소', author: '글쓴이', written: '작성', updated: '수정', tags: '태그', source: '출처', figure: '그림' },
	en: { url: 'URL', author: 'Author', written: 'Published', updated: 'Updated', tags: 'Tags', source: 'Source', figure: 'Figure' },
};

export function postMarkdown(p: Post, lang: Lang = 'ko') {
	const L = LABELS[lang];
	const PERSON = personOf(lang);
	const { title, description, pubDate, updatedDate, tags } = p.data;
	const body = (p.body ?? '')
		.replace(/!\[([^\]]*)\]\((?!https?:)[^)]*\)/g, (_, alt) => (alt ? `(${L.figure}: ${alt})` : ''))
		.trim();
	const meta = [
		`# ${title}`,
		'',
		description ? `> ${description}` : '',
		'',
		`- ${L.url}: ${postURL(p, lang)}`,
		`- ${L.author}: ${PERSON.name} (${PERSON.url})`,
		`- ${L.written}: ${ymd(pubDate)}${updatedDate ? ` · ${L.updated}: ${ymd(updatedDate)}` : ''}`,
		tags.length ? `- ${L.tags}: ${tags.join(', ')}` : '',
		`- ${L.source}: ${SITE_TITLE}`,
	]
		.filter((l, i, a) => l || a[i - 1])
		.join('\n');
	return `${meta}\n\n${body}\n`;
}

/** 글마다 마크다운 원문 페이지(/blog/<글>.md)의 경로 목록과 응답. */
export async function markdownPaths(lang: Lang) {
	const { getPosts } = await import('./posts');
	return (await getPosts(lang)).map((post) => ({ params: { slug: post.id }, props: { post } }));
}

export const markdownResponse = (post: Post, lang: Lang) =>
	new Response(postMarkdown(post, lang), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
