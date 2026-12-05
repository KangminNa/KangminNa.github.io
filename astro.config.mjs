// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

const SITE = 'https://kangminna.github.io';

// sitemap의 lastmod용: 글 주소 → 마지막으로 고친 날(updatedDate, 없으면 pubDate).
function postDates() {
	const dir = 'src/content/blog';
	/** @type {Map<string, string>} */
	const dates = new Map();
	for (const name of fs.readdirSync(dir)) {
		const file = path.join(dir, name, 'index.md');
		if (!fs.existsSync(file)) continue;
		const fm = fs.readFileSync(file, 'utf8').split('---')[1] ?? '';
		if (/^draft:\s*true/m.test(fm)) continue;
		const date = fm.match(/^updatedDate:\s*(\S+)/m)?.[1] ?? fm.match(/^pubDate:\s*(\S+)/m)?.[1];
		if (date) dates.set(`${SITE}/blog/${name}/`, new Date(date).toISOString());
	}
	return dates;
}
const dates = postDates();

export default defineConfig({
	site: SITE,
	integrations: [
		mdx(),
		sitemap({
			// 옛 주소 리다이렉트(/blog/)와 검색 결과 페이지는 색인할 필요가 없다.
			filter: (page) => !['/blog/', '/search/'].some((p) => page === `${SITE}${p}`),
			serialize: (item) => {
				const lastmod = dates.get(item.url);
				return lastmod ? { ...item, lastmod } : item;
			},
		}),
	],
	markdown: {
		shikiConfig: {
			themes: { light: 'github-light', dark: 'github-dark' },
		},
	},
});
