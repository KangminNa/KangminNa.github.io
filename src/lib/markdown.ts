import { PERSON, SITE_TITLE } from '../consts';
import type { Post } from './posts';

const SITE = 'https://kangminna.github.io';

export const postURL = (p: Post) => `${SITE}/blog/${p.id}/`;
export const ymd = (d: Date) => d.toISOString().slice(0, 10);

/** AI가 읽기 좋은 글 한 편의 마크다운. 앞머리에 제목·주소·날짜를 붙이고, 로컬 이미지는 설명만 남긴다. */
export function postMarkdown(p: Post) {
	const { title, description, pubDate, updatedDate, tags } = p.data;
	const body = (p.body ?? '')
		.replace(/!\[([^\]]*)\]\((?!https?:)[^)]*\)/g, (_, alt) => (alt ? `(그림: ${alt})` : ''))
		.trim();
	const meta = [
		`# ${title}`,
		'',
		description ? `> ${description}` : '',
		'',
		`- 주소: ${postURL(p)}`,
		`- 글쓴이: ${PERSON.name} (${PERSON.url})`,
		`- 작성: ${ymd(pubDate)}${updatedDate ? ` · 수정: ${ymd(updatedDate)}` : ''}`,
		tags.length ? `- 태그: ${tags.join(', ')}` : '',
		`- 출처: ${SITE_TITLE}`,
	]
		.filter((l, i, a) => l || a[i - 1])
		.join('\n');
	return `${meta}\n\n${body}\n`;
}
