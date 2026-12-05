export const SITE_TITLE = 'Kangmin Na | Backend Developer';

export const LINKS = {
	github: 'https://github.com/KangminNa',
	linkedin: 'https://www.linkedin.com/in/kangminna',
	email: 'mailto:nkm@moida.ai.kr',
};

// 글쓴이 정보. 구조화 데이터(schema.org Person)로 모든 페이지에 들어간다.
export const PERSON = {
	'@type': 'Person',
	'@id': 'https://kangminna.github.io/#person',
	name: 'Kangmin Na',
	url: 'https://kangminna.github.io/about/',
	jobTitle: '백엔드 개발자',
	worksFor: { '@type': 'Organization', name: '이카운트' },
	alumniOf: { '@type': 'CollegeOrUniversity', name: '고려대학교 세종캠퍼스' },
	knowsAbout: ['백엔드', 'Go', 'TypeScript', 'NestJS', 'Docker', 'Caddy', '리버스 프록시', '무중단 배포', 'AI 에이전트', 'MCP'],
	sameAs: ['https://github.com/KangminNa', 'https://www.linkedin.com/in/kangminna'],
};

/** 영어 페이지용 글쓴이 정보. 같은 사람(@id)이고 표기만 영어. */
export const PERSON_EN = {
	...PERSON,
	url: 'https://kangminna.github.io/en/about/',
	jobTitle: 'Backend Developer',
	worksFor: { '@type': 'Organization', name: 'ECOUNT' },
	alumniOf: { '@type': 'CollegeOrUniversity', name: 'Korea University Sejong Campus' },
	knowsAbout: ['Backend', 'Go', 'TypeScript', 'NestJS', 'Docker', 'Caddy', 'Reverse proxy', 'Zero-downtime deployment', 'AI agents', 'MCP'],
};

export const personOf = (lang: 'ko' | 'en') => (lang === 'en' ? PERSON_EN : PERSON);

export const PROJECTS = [
	{
		name: 'Moida',
		href: 'https://github.com/KangminNa/Moida',
		desc: '지시를 늘 따르지는 않는 AI에게 권한을 어떻게 줄까 — AI 에이전트 런타임',
		descEn: 'How do you give file, shell and network access to an AI that does not always follow instructions? An AI agent runtime',
		lang: 'TypeScript',
	},
	{
		name: 'Naru',
		href: 'https://github.com/KangminNa/Naru',
		desc: '설정·배포가 실패해도 서비스가 끊기지 않으려면 — 리버스 프록시·배포 도구',
		descEn: 'How do you keep a service up when a config change or deploy fails? A reverse proxy and deploy tool',
		lang: 'Go',
	},
	{
		name: 'ProjectSignal',
		href: 'https://github.com/KangminNa/ProjectSignal',
		desc: '이벤트를 잃지 않고 다시 보내려면 — 멀티테넌트 이벤트 딜리버리',
		descEn: 'How do you deliver events without losing them, and resend on failure? Multi-tenant event delivery',
		lang: 'TypeScript',
	},
	{
		name: 'ZAP',
		href: 'https://github.com/KangminNa/ZAP',
		desc: '서버를 거치지 않고 지정한 사람에게만 — 같은 Wi-Fi 파일 전송',
		descEn: 'Send files only to chosen people, without the server relaying them. Same-Wi-Fi file transfer',
		lang: 'TypeScript',
	},
	{
		name: 'url-preview-engine',
		href: 'https://github.com/KangminNa/url-preview-engine',
		desc: '다른 HTML에서 본문만 일관되게 — URL 미리보기 엔진',
		descEn: 'Extract the main content consistently from very different HTML. A URL preview engine',
		lang: 'TypeScript',
	},
];
