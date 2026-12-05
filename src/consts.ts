export const SITE_TITLE = 'Kangmin Na | Backend Developer';
export const SITE_DESCRIPTION = 'ERP 코어와 사내 프레임워크를 만드는 백엔드 개발자입니다. 서비스 뒤에서 시스템이 안전하게 돌아가는 구조를 고민하고, 직접 만들어 운영해 보며 확인합니다.';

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

export const PROJECTS = [
	{
		name: 'Moida',
		href: 'https://github.com/KangminNa/Moida',
		desc: '지시를 늘 따르지는 않는 AI에게 권한을 어떻게 줄까 — AI 에이전트 런타임',
		lang: 'TypeScript',
	},
	{
		name: 'Naru',
		href: 'https://github.com/KangminNa/Naru',
		desc: '설정·배포가 실패해도 서비스가 끊기지 않으려면 — 리버스 프록시·배포 도구',
		lang: 'Go',
	},
	{
		name: 'ProjectSignal',
		href: 'https://github.com/KangminNa/ProjectSignal',
		desc: '이벤트를 잃지 않고 다시 보내려면 — 멀티테넌트 이벤트 딜리버리',
		lang: 'TypeScript',
	},
	{
		name: 'ZAP',
		href: 'https://github.com/KangminNa/ZAP',
		desc: '서버를 거치지 않고 지정한 사람에게만 — 같은 Wi-Fi 파일 전송',
		lang: 'TypeScript',
	},
	{
		name: 'url-preview-engine',
		href: 'https://github.com/KangminNa/url-preview-engine',
		desc: '다른 HTML에서 본문만 일관되게 — URL 미리보기 엔진',
		lang: 'TypeScript',
	},
];
