import { type CollectionEntry, getCollection } from 'astro:content';

export type Post = CollectionEntry<'blog'>;

export async function getPosts() {
	const posts = await getCollection('blog', ({ data }) => !data.draft);
	return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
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
	return { prev: same[i - 1], next: same[i + 1], total: same.length };
}
