// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

const SITE = 'https://kangminna.github.io';

// sitemap의 lastmod용: 글 주소 → 마지막으로 고친 날(updatedDate, 없으면 pubDate).
// 한국어는 index.md → /blog/<글>/, 영어는 index.en.md → /en/blog/<글>/.
function postDates() {
	const dir = 'src/content/blog';
	/** @type {Map<string, string>} */
	const dates = new Map();
	for (const name of fs.readdirSync(dir)) {
		for (const [file, prefix] of [['index.md', ''], ['index.en.md', '/en']]) {
			const full = path.join(dir, name, file);
			if (!fs.existsSync(full)) continue;
			const fm = fs.readFileSync(full, 'utf8').split('---')[1] ?? '';
			if (/^draft:\s*true/m.test(fm)) continue;
			const date = fm.match(/^updatedDate:\s*(\S+)/m)?.[1] ?? fm.match(/^pubDate:\s*(\S+)/m)?.[1];
			if (date) dates.set(`${SITE}${prefix}/blog/${name}/`, new Date(date).toISOString());
		}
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
			filter: (page) => !['/blog/', '/search/', '/en/blog/', '/en/search/'].some((p) => page === `${SITE}${p}`),
			// 같은 페이지의 한국어·영어 판을 서로 짝지어 sitemap에 적는다(hreflang).
			i18n: { defaultLocale: 'ko', locales: { ko: 'ko-KR', en: 'en-US' } },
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
