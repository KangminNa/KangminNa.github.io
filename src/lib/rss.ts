import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { render } from 'astro:content';
import { SITE_TITLE } from '../consts';
import { type Lang, localize, ui } from '../i18n';
import { getPosts } from './posts';

// 피드에 본문 전체를 싣는다. 이미지·링크의 사이트 기준 경로(/...)는 절대 주소로 바꾼다.
export async function feed(context: APIContext, lang: Lang) {
	const posts = await getPosts(lang);
	const container = await AstroContainer.create();
	const site = context.site!.href.replace(/\/$/, '');

	const items = [];
	for (const post of posts) {
		const { Content } = await render(post);
		const html = (await container.renderToString(Content)).replace(/(src|href)="\/(?!\/)/g, `$1="${site}/`);
		items.push({
			title: post.data.title,
			description: post.data.description,
			pubDate: post.data.pubDate,
			categories: post.data.tags,
			link: localize(`/blog/${post.id}/`, lang),
			content: html,
		});
	}

	return rss({
		title: SITE_TITLE,
		description: ui(lang).siteDescription,
		site: new URL(localize('/', lang), context.site).href,
		items,
		customData: `<language>${lang === 'en' ? 'en-us' : 'ko-kr'}</language>`,
	});
}
