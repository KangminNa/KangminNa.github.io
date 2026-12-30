// 한국어가 기본(주소 앞에 아무것도 없음), 영어는 /en/ 아래.
// 페이지는 주소만 보고 자기 언어를 안다: langOf(Astro.url.pathname).

export type Lang = 'ko' | 'en';
export const LANGS: Lang[] = ['ko', 'en'];

export const langOf = (pathname: string): Lang => (/^\/en(\/|$)/.test(pathname) ? 'en' : 'ko');

/** '/about/' 같은 한국어 기준 경로를 그 언어의 경로로. */
export const localize = (path: string, lang: Lang) => (lang === 'en' ? `/en${path}` : path);

/** 지금 주소의 한국어 기준 경로. '/en/about/' → '/about/' */
export const basePath = (pathname: string) => pathname.replace(/^\/en(?=\/|$)/, '') || '/';

export const HTML_LANG: Record<Lang, string> = { ko: 'ko', en: 'en' };
export const OG_LOCALE: Record<Lang, string> = { ko: 'ko_KR', en: 'en_US' };
export const SCHEMA_LANG: Record<Lang, string> = { ko: 'ko-KR', en: 'en-US' };

export const UI = {
	ko: {
		siteDescription:
			'ERP 코어와 사내 프레임워크를 만드는 백엔드 개발자입니다. 서비스 뒤에서 시스템이 안전하게 돌아가는 구조를 고민하고, 직접 만들어 운영해 보며 확인합니다.',
		nav: { posts: '글', about: '소개', projects: '프로젝트', search: '검색' },
		switchTo: 'English',
		switchLabel: 'Read in English',
		noPosts: '아직 올린 글이 없어요.',
		searchPosts: '글 검색',
		featured: '대표 글',
		allPosts: '전체 글',
		newsTitle: '뉴스 정리',
		newsDescription: 'Hacker News와 GitHub 트렌딩을 정리한 글',
		newsLink: (n: number) => `뉴스 정리 글 ${n}편 →`,
		seriesAll: (n: number) => `연재 ${n}편 모두 보기 →`,
		caseLink: '사례 보기: 고른 것, 버린 것, 잰 것 →',
		backToProjects: '← 프로젝트',
		readMore: '더 읽기',
		backToList: '← 글 목록',
		prev: '← 이전 글',
		next: '다음 글 →',
		seriesNav: '연재 이전 글, 다음 글',
		updated: '수정',
		privacy: '개인정보처리방침',
		projectsTitle: '프로젝트',
		projectsDescription: '직접 만든 프로젝트',
		tagDescription: (tag: string) => `${tag} 태그가 붙은 글`,
		search: {
			title: '검색',
			description: '글 본문을 줄 단위로 검색합니다.',
			placeholder: '찾을 말 (정규식은 /패턴/)',
			noscript: '검색은 자바스크립트가 켜져 있어야 동작합니다.',
			lines: '줄',
			more: '줄 더 보기',
			none: '찾은 내용이 없습니다.',
			regexError: '정규식 오류',
		},
	},
	en: {
		siteDescription:
			'Backend developer building ERP core and in-house frameworks. I think about how systems keep running safely behind a service, and check my ideas by building and operating them myself.',
		nav: { posts: 'Posts', about: 'About', projects: 'Projects', search: 'Search' },
		switchTo: '한국어',
		switchLabel: '한국어로 읽기',
		noPosts: 'No posts yet.',
		searchPosts: 'Search posts',
		featured: 'Featured',
		allPosts: 'All posts',
		newsTitle: 'News roundups',
		newsDescription: 'Roundups of Hacker News and GitHub trending',
		newsLink: (n: number) => `${n} news roundups →`,
		seriesAll: (n: number) => `All ${n} posts in this series →`,
		caseLink: 'Case study: what I chose, dropped and measured →',
		backToProjects: '← Projects',
		readMore: 'Read more',
		backToList: '← All posts',
		prev: '← Previous',
		next: 'Next →',
		seriesNav: 'Previous and next post in this series',
		updated: 'updated',
		privacy: 'Privacy',
		projectsTitle: 'Projects',
		projectsDescription: 'Projects I have built',
		tagDescription: (tag: string) => `Posts tagged ${tag}`,
		search: {
			title: 'Search',
			description: 'Search post bodies line by line.',
			placeholder: 'Search text (use /pattern/ for regex)',
			noscript: 'Search needs JavaScript enabled.',
			lines: ' lines',
			more: ' more lines',
			none: 'Nothing found.',
			regexError: 'Regex error',
		},
	},
} as const;

export const ui = (lang: Lang) => UI[lang];
