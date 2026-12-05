import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const schema = z.object({
	title: z.string(),
	description: z.string().optional(),
	pubDate: z.coerce.date(),
	updatedDate: z.coerce.date().optional(),
	tags: z.array(z.string()).default([]),
	// true면 빌드에서 빠집니다. 쓰는 중인 글은 draft: true로 두세요.
	draft: z.boolean().default(false),
});

// 글 하나는 폴더 하나: 한국어는 index.md, 영어 번역은 같은 폴더의 index.en.md.
// 같은 폴더라 이미지(./그림.png)를 두 언어가 같이 쓴다. 글 id는 폴더 이름.
const folderId = ({ entry }: { entry: string }) => entry.split('/')[0];

const blog = defineCollection({
	loader: glob({ base: './src/content/blog', pattern: '*/index.{md,mdx}', generateId: folderId }),
	schema,
});

const blogEn = defineCollection({
	loader: glob({ base: './src/content/blog', pattern: '*/index.en.{md,mdx}', generateId: folderId }),
	schema,
});

export const collections = { blog, blogEn };
