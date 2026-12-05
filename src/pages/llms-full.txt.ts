import type { APIRoute } from 'astro';
import { postMarkdown } from '../lib/markdown';
import { getPosts } from '../lib/posts';

// 모든 글 본문을 한 파일로. 오래된 글부터.
export const GET: APIRoute = async () => {
	const posts = (await getPosts()).slice().reverse();
	return new Response(posts.map(postMarkdown).join('\n---\n\n'), {
		headers: { 'Content-Type': 'text/plain; charset=utf-8' },
	});
};
