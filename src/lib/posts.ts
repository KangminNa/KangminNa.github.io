import { type CollectionEntry, getCollection } from 'astro:content';
import type { Lang } from '../i18n';

export type Post = CollectionEntry<'blog'> | CollectionEntry<'blogEn'>;

const COLLECTION = { ko: 'blog', en: 'blogEn' } as const;

export async function getPosts(lang: Lang = 'ko'): Promise<Post[]> {
	const posts: Post[] = await getCollection(COLLECTION[lang], ({ data }) => !data.draft);
	return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

/** 다른 언어 판이 있는 글 id. 언어 전환 링크와 hreflang에 쓴다. */
export async function translatedIds(lang: Lang) {
	return new Set((await getPosts(lang)).map((p) => p.id));
}

// 연재는 글 주소 앞부분으로 묶는다: naru-01-why → 연재 'naru'의 1편.
const SERIES = /^([a-z0-9]+)-(\d+)-/;

export function seriesOf(post: Post) {
	const m = post.id.match(SERIES);
	return m ? { key: m[1], no: Number(m[2]) } : undefined;
}

/** 같은 연재의 이전 편·다음 편. 연재가 아니면 둘 다 없다. */
export function neighbors(post: Post, posts: Post[]) {
	const s = seriesOf(post);
	if (!s) return {};
	const same = posts
		.filter((p) => seriesOf(p)?.key === s.key)
		.sort((a, b) => seriesOf(a)!.no - seriesOf(b)!.no);
	const i = same.findIndex((p) => p.id === post.id);
	return { prev: same[i - 1], next: same[i + 1] };
}
