import type { Lang } from '../i18n';

// 소개 페이지 내용. 한국어와 영어를 나란히 둬서 하나를 고치면 다른 하나도 보이게 한다.

type Career = {
	org: string;
	role: string;
	period: string;
	summary: string;
	items: { title: string; q?: string; points: string[] }[];
};
type Project = { name: string; href: string; period: string; stack: string; q: string; points: string[] };
type Team = { name: string; period: string; text: string };

type Profile = {
	title: string;
	description: string;
	headline: string;
	intro: string[];
	headings: { career: string; projects: string; team: string; education: string };
	career: Career[];
	projects: Project[];
	team: Team[];
	education: { school: string; period: string; degree: string };
};

const ko: Profile = {
	title: '소개',
	description:
		'ERP 코어와 사내 프레임워크를 만드는 백엔드 개발자 Kangmin Na의 경력과 프로젝트. Go·TypeScript로 리버스 프록시 Naru, AI 에이전트 런타임 Moida를 만들었습니다.',
	headline: 'ERP 코어와 사내 프레임워크를 만드는 백엔드 개발자입니다.',
	intro: [
		'이카운트에서 여러 업무 도메인이 함께 쓰는 비즈니스 코어와 검색엔진 프레임워크를 개발하고, 팀 RAG를 구축하며 개발 조직의 AX를 맡고 있습니다.',
		'서비스 기능보다 그 뒤에서 시스템이 안전하게 돌아가는 구조를 고민합니다. 중복 없는 공통 코어, 실패해도 끊기지 않는 배포, 모델이 지시를 어겨도 사고로 번지지 않는 AI 실행 환경처럼요. 고민은 직접 만들어 운영해 보며 확인합니다.',
	],
	headings: { career: '경력', projects: '개인 프로젝트', team: '팀 프로젝트', education: '학력' },
	career: [
		{
			org: '이카운트',
			role: '선임연구원 · 정규직',
			period: '2024.12 – 현재',
			summary: 'ERP 서버와 사내 프레임워크(C++, TypeScript, 자체 JS 인터프리터)를 개발합니다.',
			items: [
				{
					title: 'ERP 비즈니스 코어 일반화',
					q: '여러 업무 도메인이 같은 규칙을 각자 구현하는 중복을 어떻게 없앨까?',
					points: ['도메인마다 흩어진 공통 로직을 하나의 코어로 묶어 설계·개발'],
				},
				{ title: '검색엔진 프레임워크', points: ['프레임워크 안의 검색엔진 관련 기능 개발'] },
				{ title: '팀 RAG 구축 · AX', points: ['개발 조직의 AI 전환 업무, 팀 RAG 구축'] },
			],
		},
		{
			org: '다돌',
			role: 'App Developer · 인턴',
			period: '2023.06 – 2024.12',
			summary: '커넥티드 키로 차량을 여닫는 모바일 앱(Kotlin, iOS)을 개발했습니다.',
			items: [
				{
					title: '페어링 없는 차량 제어',
					q: '페어링 없이도 차량과 안정적으로 통신하려면?',
					points: [
						'느리고 불안정하던 iBeacon 통신을 BLE GATT 구조로 전환',
						'AES-256(CBC)·SHA-256 보안 통신, WebView ↔ Native 양방향 동기화',
						'BLE 디버깅 환경을 직접 만들어 불안정한 구간을 재현하고 개선',
						'2024 미래내일 일경험 지원사업 성과발표회 대상',
					],
				},
			],
		},
	],
	projects: [
		{
			name: 'Moida',
			href: 'https://github.com/KangminNa/Moida',
			period: '2026.10 – 현재',
			stack: 'NestJS · PostgreSQL · MCP · Docker',
			q: '지시를 늘 따르지는 않는 AI에게 파일·셸·네트워크 권한을 어떻게 줄까?',
			points: [
				'서버·러너·작업공간을 분리. 서버에는 AI를 두지 않고 데이터·권한·승인만 맡김',
				'AI가 바깥과 닿는 창구를 Skill(하는 법)과 함수(MCP 도구) 두 가지로 한정, 작업마다 일회성 토큰',
				'지시를 어긴 규칙이 보안·돈·되돌릴 수 없는 일에 닿으면 런타임 검사로 승격',
				'발행·전송·삭제는 사람 승인 뒤 AI 없는 러너가 실행',
			],
		},
		{
			name: 'Naru',
			href: 'https://github.com/KangminNa/Naru',
			period: '2026.09 – 2026.10',
			stack: 'Go · Caddy · Docker · SQLite',
			q: '설정 변경과 배포가 실패해도 서비스가 끊기지 않으려면?',
			points: [
				'Caddy 설정을 통째로 생성해 관리 소켓으로 적용, 웹서버가 거절하면 이전 설정으로 자동 롤백',
				'새 컨테이너가 응답한 뒤에만 옛 것을 내리는 무중단 배포. 재배포 중 요청 3,657건 모두 200 (로컬 측정)',
				'v1(Node) → v2(Go) 재작성, 설계 규칙은 아키텍처 테스트로 강제하고 외부 의존성은 2개',
			],
		},
		{
			name: 'ProjectSignal',
			href: 'https://github.com/KangminNa/ProjectSignal',
			period: '2026.03 – 2026.04',
			stack: 'NestJS · PostgreSQL · NATS · Redis · BullMQ',
			q: '이벤트를 잃지 않고, 실패해도 다시 보낼 수 있게 배달하려면?',
			points: [
				'Ingest → Route(NATS) → Dispatch → Transport → Log 파이프라인, 채널은 Strategy + Registry로 분리',
				'Outbox 패턴으로 저장 후 비동기 릴레이, BullMQ 재시도와 배달 로그로 추적',
				'프로젝트별로 격리한 멀티테넌트 구조',
			],
		},
		{
			name: 'ZAP',
			href: 'https://github.com/KangminNa/ZAP',
			period: '2026.04',
			stack: 'Fastify · WebSocket · MinIO · Valkey',
			q: '서버가 파일을 중계하지 않으면서, 지정한 사람만 받게 하려면?',
			points: [
				'서버는 메타데이터와 알림만, 파일은 presigned URL로 서버를 거치지 않고 전송',
				'HMAC 기기 토큰, 30초 일회용 WS 티켓, 지정 수신자 전송 토큰. 자체 점검으로 찾은 19건 수정',
			],
		},
		{
			name: 'url-preview-engine',
			href: 'https://github.com/KangminNa/url-preview-engine',
			period: '2026.03',
			stack: 'TypeScript · Playwright',
			q: '사이트마다 다른 HTML에서 쓸 만한 본문만 일관되게 뽑으려면?',
			points: [
				'provider·리소스 유형·페이지 종류·상호작용 4축으로 분류, 사이트별 추출 규칙을 Strategy로 주입하고 품질 점수로 본문 선택',
			],
		},
	],
	team: [
		{ name: '시퀀스', period: '2024.10 – 2025.02', text: '16인 팀 개발 리드. MSA 설계, Docker·Jenkins CI/CD, Redis Pub/Sub 실시간 알림' },
		{ name: '단잠', period: '2024.03 – 2025.02', text: '기숙사 커뮤니티. RabbitMQ 채팅, FCM 푸시, MinIO 이미지 저장. 창업경진대회 우수상' },
		{
			name: 'Heal:IN',
			period: '2024.07 – 2024.08',
			text: '기획·총괄. Flutter와 네이티브 모듈로 건강 데이터 수집. SW 융합 해커톤 특별상, 창업경진대회 최우수상',
		},
		{ name: 'D4D 해커톤', period: '2026.07', text: '24시간 안에 API 명세 → 구현 → GitHub Webhook + Caddy 자동 배포까지. Track 5 본선' },
	],
	education: { school: '고려대학교 세종캠퍼스', period: '2021 – 2025', degree: '컴퓨터소프트웨어학과 학사' },
};

const en: Profile = {
	title: 'About',
	description:
		'Career and projects of Kangmin Na, a backend developer building ERP core and in-house frameworks. Built Naru, a reverse proxy in Go, and Moida, an AI agent runtime in TypeScript.',
	headline: 'Backend developer building ERP core and in-house frameworks.',
	intro: [
		'At ECOUNT I build the business core shared by many business domains and a search engine framework, set up our team RAG, and lead AI transformation (AX) for the engineering org.',
		'I care less about service features and more about the structure that keeps systems running safely behind them: a shared core with no duplication, deploys that do not drop traffic when they fail, and an AI runtime where a model ignoring instructions does not turn into an incident. I check these ideas by building and running them myself.',
	],
	headings: { career: 'Experience', projects: 'Personal projects', team: 'Team projects', education: 'Education' },
	career: [
		{
			org: 'ECOUNT',
			role: 'Senior Researcher · Full-time',
			period: '2024.12 – present',
			summary: 'I develop the ERP server and in-house frameworks (C++, TypeScript, an in-house JS interpreter).',
			items: [
				{
					title: 'Generalizing the ERP business core',
					q: 'How do we remove the duplication of each business domain implementing the same rules on its own?',
					points: ['Designed and built one core that gathers common logic scattered across domains'],
				},
				{ title: 'Search engine framework', points: ['Developed search engine features inside the framework'] },
				{ title: 'Team RAG · AX', points: ['AI transformation work for the engineering org, building the team RAG'] },
			],
		},
		{
			org: 'Dadol',
			role: 'App Developer · Intern',
			period: '2023.06 – 2024.12',
			summary: 'Built mobile apps (Kotlin, iOS) that lock and unlock cars with a connected key.',
			items: [
				{
					title: 'Car control without pairing',
					q: 'How do you talk to a car reliably without Bluetooth pairing?',
					points: [
						'Moved slow, unstable iBeacon communication to a BLE GATT design',
						'AES-256 (CBC) and SHA-256 secured messages, two-way WebView ↔ Native sync',
						'Built my own BLE debugging setup to reproduce and fix unstable cases',
						'Grand prize at the 2024 Future Tomorrow work-experience program showcase',
					],
				},
			],
		},
	],
	projects: [
		{
			name: 'Moida',
			href: 'https://github.com/KangminNa/Moida',
			period: '2026.10 – present',
			stack: 'NestJS · PostgreSQL · MCP · Docker',
			q: 'How do you give file, shell and network access to an AI that does not always follow instructions?',
			points: [
				'Split server, runner and workspace. No AI on the server: it only holds data, permissions and approvals',
				'AI reaches the outside world through two doors only, Skills (how-to) and functions (MCP tools), with a one-time token per task',
				'When a rule the model broke touches security, money or something irreversible, it is promoted to a runtime check',
				'Publishing, sending and deleting run on an AI-free runner only after a human approves',
			],
		},
		{
			name: 'Naru',
			href: 'https://github.com/KangminNa/Naru',
			period: '2026.09 – 2026.10',
			stack: 'Go · Caddy · Docker · SQLite',
			q: 'How do you keep a service up when a config change or a deploy fails?',
			points: [
				'Generates the whole Caddy config and applies it through the admin socket; if the web server rejects it, rolls back automatically',
				'Zero-downtime deploys that stop the old container only after the new one responds. All 3,657 requests during a redeploy returned 200 (local measurement)',
				'Rewrote v1 (Node) as v2 (Go); design rules enforced by architecture tests, only 2 external dependencies',
			],
		},
		{
			name: 'ProjectSignal',
			href: 'https://github.com/KangminNa/ProjectSignal',
			period: '2026.03 – 2026.04',
			stack: 'NestJS · PostgreSQL · NATS · Redis · BullMQ',
			q: 'How do you deliver events without losing them, and resend them when delivery fails?',
			points: [
				'Ingest → Route (NATS) → Dispatch → Transport → Log pipeline, channels split with Strategy + Registry',
				'Outbox pattern: store first, relay asynchronously, tracked with BullMQ retries and delivery logs',
				'Multi-tenant design isolated per project',
			],
		},
		{
			name: 'ZAP',
			href: 'https://github.com/KangminNa/ZAP',
			period: '2026.04',
			stack: 'Fastify · WebSocket · MinIO · Valkey',
			q: 'How do you let only chosen people receive a file, without the server relaying it?',
			points: [
				'The server handles only metadata and notifications; files move through presigned URLs without passing through it',
				'HMAC device tokens, 30-second one-time WS tickets, per-recipient transfer tokens. Fixed 19 issues found in my own review',
			],
		},
		{
			name: 'url-preview-engine',
			href: 'https://github.com/KangminNa/url-preview-engine',
			period: '2026.03',
			stack: 'TypeScript · Playwright',
			q: 'How do you consistently extract the useful main content from HTML that differs on every site?',
			points: [
				'Classifies pages on four axes (provider, resource type, page kind, interaction), injects per-site extraction rules as Strategies, and picks the body by quality score',
			],
		},
	],
	team: [
		{
			name: 'Sequence',
			period: '2024.10 – 2025.02',
			text: 'Dev lead of a 16-person team. MSA design, Docker and Jenkins CI/CD, real-time notifications with Redis Pub/Sub',
		},
		{
			name: 'Danjam',
			period: '2024.03 – 2025.02',
			text: 'Dormitory community. RabbitMQ chat, FCM push, MinIO image storage. Excellence award at a startup competition',
		},
		{
			name: 'Heal:IN',
			period: '2024.07 – 2024.08',
			text: 'Planning and lead. Health data collection with Flutter and native modules. Special prize at an SW convergence hackathon, grand prize at a startup competition',
		},
		{
			name: 'D4D Hackathon',
			period: '2026.07',
			text: 'API spec → implementation → auto-deploy with GitHub Webhook + Caddy, all within 24 hours. Track 5 finalist',
		},
	],
	education: { school: 'Korea University Sejong Campus', period: '2021 – 2025', degree: 'B.S. in Computer and Software' },
};

export const PROFILE: Record<Lang, Profile> = { ko, en };
