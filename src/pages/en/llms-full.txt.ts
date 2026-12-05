import type { APIRoute } from 'astro';
import { fullText } from '../../lib/llms';

// Every English post in one file, oldest first.
export const GET: APIRoute = () => fullText('en');
