import rss from '@astrojs/rss';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { render } from 'astro:content';
import { SITE_DESCRIPTION, SITE_TITLE } from '../consts';
import { getPosts } from '../lib/posts';

// 피드에 본문 전체를 싣는다. 이미지·링크의 사이트 기준 경로(/...)는 절대 주소로 바꾼다.
export async function GET(context) {
	const posts = await getPosts();
	const container = await AstroContainer.create();
	const site = context.site.href.replace(/\/$/, '');

	const items = [];
	for (const post of posts) {
		const { Content } = await render(post);
		const html = (await container.renderToString(Content)).replace(
			/(src|href)="\/(?!\/)/g,
			`$1="${site}/`,
		);
		items.push({
			title: post.data.title,
			description: post.data.description,
			pubDate: post.data.pubDate,
			categories: post.data.tags,
			link: `/blog/${post.id}/`,
			content: html,
		});
	}

	return rss({ title: SITE_TITLE, description: SITE_DESCRIPTION, site: context.site, items, customData: '<language>ko-kr</language>' });
}
