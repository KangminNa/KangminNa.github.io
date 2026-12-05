import type { APIRoute } from 'astro';
import { fullText } from '../lib/llms';

// 모든 한국어 글 본문을 한 파일로. 오래된 글부터.
export const GET: APIRoute = () => fullText('ko');
