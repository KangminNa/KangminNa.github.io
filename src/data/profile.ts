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
		'ERP 코어와 사내 ORM·검색엔진을 만드는 백엔드 개발자 Kangmin Na의 경력과 프로젝트. 리버스 프록시 Naru, 여러 AI의 세션을 관리하는 에이전트 Moida를 만들었습니다.',
	headline: '코드가 바뀌어도 규칙은 남도록, 상태와 정책의 경계를 설계하는 백엔드 개발자입니다.',
	intro: [
		'이카운트의 코어 개발자로서 사내 ORM·검색엔진과 여러 업무가 함께 쓰는 비즈니스 코어를 개발하고, 팀 위키와 RAG를 만들며 개발 조직의 AX를 맡고 있습니다.',
		'서비스 기능보다 그 뒤에서 시스템이 안전하게 돌아가는 구조를 고민합니다. 개인 프로젝트에서는 같은 고민을 LLM과 런타임 사이로 넓혀, 모델이 할 일과 코드가 지킬 일을 나누고 있습니다. 고민은 직접 만들어 운영해 보며 확인합니다.',
	],
	headings: { career: '경력', projects: '개인 프로젝트', team: '팀 프로젝트', education: '학력' },
	career: [
		{
			org: '이카운트',
			role: '선임연구원 · 코어 개발 · 정규직',
			period: '2024.12 – 현재',
			summary: 'ERP 서버와 사내 프레임워크(C++, TypeScript, 자체 JS 인터프리터)를 개발합니다.',
			items: [
				{
					title: '사내 ORM·검색엔진',
					q: '개발자는 무엇을 찾을지만 말하고, 빠르게 찾는 방법은 엔진이 책임지게 하려면?',
					points: [
						'회사가 설정한 권한과 사용자가 설정한 허용 권한을 조회에 함께 적용하는 공통 방식 개발. 매번 하드코딩하던 조건을 옵션 하나로 설정하고, 기본 권한을 적용',
						'업무 개발자가 view를 직접 작성하지 않고 쓰는 조회 함수를 제공해 학습 비용을 줄임',
					],
				},
				{
					title: 'ERP 비즈니스 코어 일반화',
					q: '여러 업무에 공통된 데이터 모델을 어떤 규칙으로 정리해야, 코드가 바뀌어도 규칙이 남을까?',
					points: ['공통은 규칙으로 풀고 업무 고유 항목은 따로 관리', '상태가 특정 정책에 직접 의존하지 않도록 관심사를 나누는 기준을 세움'],
				},
				{
					title: '팀 위키와 문서 점수화',
					q: '팀 규칙이 계속 바뀔 때, 지금 믿어도 되는 문서를 어떻게 가려낼까?',
					points: ['팀 위키를 만들어 규칙과 변경 이력을 관리', '계속 쓰이는 문서에 높은 점수를 줘 팀의 공통 context로 사용'],
				},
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
			stack: 'TypeScript · NestJS · Next.js · PostgreSQL · MCP · Tauri',
			q: '지난 작업의 맥락을 AI에게 정확히 전달하려면?',
			points: [
				'기억은 서버에 모으고 생각과 실행은 각 컴퓨터에서. 서버에는 AI를 두지 않고 원본 세션·권한·승인만 맡김',
				'벡터 검색 대신 빠른 모델이 세션을 고르고, 개수·시간·순서는 코드가 제한',
				'낱말 점수로 고를 때보다 필요한 세션을 찾은 비율 43% → 84~86%, 고른 세션이 맞은 비율 10% → 84~88% (질문 22개, 본인 세션 기준)',
				'되돌리기 어려운 일은 사람이 승인. 동료의 세션을 이어받아도 그 사람의 권한은 넘어오지 않음',
			],
		},
		{
			name: 'Naru',
			href: 'https://github.com/KangminNa/Naru',
			period: '2026.07 – 2026.10',
			stack: 'Go · Caddy · Docker · SQLite',
			q: '설정 변경과 배포가 실패해도 서비스가 끊기지 않으려면?',
			points: [
				'Caddy 설정을 통째로 생성해 관리 소켓으로 적용, 웹서버가 거절하면 이전 설정으로 자동 롤백',
				'새 컨테이너가 응답한 뒤에만 옛 것을 내리는 무중단 배포. 재배포 중 요청 3,657건 모두 200 (로컬 측정)',
				'v1(Node) → v2(Go) 재작성, 설계 규칙은 아키텍처 테스트로 강제하고 외부 의존성은 2개',
			],
		},
		{
			name: '여백 (yeobaek)',
			href: 'https://github.com/KangminNa/yeobaek',
			period: '2026.12 – 현재',
			stack: 'Rust · Tauri 2 · TypeScript · CodeMirror 6 · SQLite',
			q: 'AI가 글을 대신 쓰지 않으면서 쓰는 사람을 도우려면?',
			points: ['글은 사람이 쓰고, AI는 옆 패널에서 맥락·자료·반박만 건넴. 자동 제안은 기본으로 꺼 둠'],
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
		'Career and projects of Kangmin Na, a backend developer building ERP core and an in-house ORM and search engine. Built Naru, a reverse proxy in Go, and Moida, an agent that manages sessions from many AIs.',
	headline: 'Backend developer who designs the line between state and policy, so rules outlive the code.',
	intro: [
		'As a core developer at ECOUNT I build the in-house ORM and search engine and the business core shared by many domains, set up our team wiki and RAG, and work on AI transformation (AX) for the engineering org.',
		'I care less about service features and more about the structure that keeps systems running safely behind them. In my own projects I take the same question to the space between LLMs and the runtime, separating what the model decides from what code must guarantee. I check these ideas by building and running them myself.',
	],
	headings: { career: 'Experience', projects: 'Personal projects', team: 'Team projects', education: 'Education' },
	career: [
		{
			org: 'ECOUNT',
			role: 'Senior Researcher · Core development · Full-time',
			period: '2024.12 – present',
			summary: 'I develop the ERP server and in-house frameworks (C++, TypeScript, an in-house JS interpreter).',
			items: [
				{
					title: 'In-house ORM and search engine',
					q: 'How do developers say only what to find, while the engine takes care of finding it fast?',
					points: [
						'Built a shared way to apply company-set permissions and user-set allowances to every query. Conditions once hardcoded each time became a single option, with default permissions applied',
						'Provided query functions so product developers no longer write views by hand, which cut the learning cost',
					],
				},
				{
					title: 'Generalizing the ERP business core',
					q: 'What rules should organize the data model shared by many business domains, so the rules outlive the code?',
					points: ['Common parts are expressed as rules, and domain-specific items are managed separately', 'Set criteria for separating concerns so that state does not depend directly on a specific policy'],
				},
				{
					title: 'Team wiki and document scoring',
					q: 'When team rules keep changing, how do you tell which documents to trust now?',
					points: ['Built a team wiki to manage rules and their history', 'Documents that keep being used score higher and become the shared context of the team'],
				},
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
			stack: 'TypeScript · NestJS · Next.js · PostgreSQL · MCP · Tauri',
			q: 'How do you hand an AI the right context from past work?',
			points: [
				'Memory lives on the server, thinking and execution on each computer. No AI on the server: it only holds original sessions, permissions and approvals',
				'A fast model picks sessions instead of vector search, while code limits count, time and order',
				'Compared with keyword scoring, needed sessions found rose from 43% to 84–86%, and picked sessions that were right from 10% to 84–88% (22 questions, my own sessions)',
				'A human approves anything hard to undo. Taking over a teammate’s session never carries over their permissions',
			],
		},
		{
			name: 'Naru',
			href: 'https://github.com/KangminNa/Naru',
			period: '2026.07 – 2026.10',
			stack: 'Go · Caddy · Docker · SQLite',
			q: 'How do you keep a service up when a config change or a deploy fails?',
			points: [
				'Generates the whole Caddy config and applies it through the admin socket; if the web server rejects it, rolls back automatically',
				'Zero-downtime deploys that stop the old container only after the new one responds. All 3,657 requests during a redeploy returned 200 (local measurement)',
				'Rewrote v1 (Node) as v2 (Go); design rules enforced by architecture tests, only 2 external dependencies',
			],
		},
		{
			name: 'yeobaek',
			href: 'https://github.com/KangminNa/yeobaek',
			period: '2026.12 – present',
			stack: 'Rust · Tauri 2 · TypeScript · CodeMirror 6 · SQLite',
			q: 'How can AI help a writer without writing for them?',
			points: ['The person writes; AI only offers context, sources and counterarguments in a side panel. Automatic suggestions are off by default'],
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
