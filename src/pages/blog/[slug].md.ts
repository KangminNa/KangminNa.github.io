import type { APIRoute, GetStaticPaths } from 'astro';
import { postMarkdown } from '../../lib/markdown';
import { getPosts, type Post } from '../../lib/posts';

// 글마다 마크다운 원문: /blog/<글>.md. llms.txt에서 이 주소를 가리킨다.
export const getStaticPaths = (async () => {
	const posts = await getPosts();
	return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
	new Response(postMarkdown((props as { post: Post }).post), {
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
	});
