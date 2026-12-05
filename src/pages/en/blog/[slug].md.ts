import type { APIRoute, GetStaticPaths } from 'astro';
import { markdownPaths, markdownResponse } from '../../../lib/markdown';
import type { Post } from '../../../lib/posts';

// 글마다 마크다운 원문: /en/blog/<글>.md. llms.txt에서 이 주소를 가리킨다.
export const getStaticPaths = (() => markdownPaths('en')) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) => markdownResponse((props as { post: Post }).post, 'en');
