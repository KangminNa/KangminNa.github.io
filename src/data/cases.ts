import type { Lang } from '../i18n';

// 프로젝트 사례(/projects/<slug>/). 무엇을 골랐고 버렸는지, 어떻게 쟀는지, 무엇이 틀렸는지를 적는다.
// 숫자는 저장소 문서와 글에 있는 측정값만 쓰고, 한국어와 영어를 같이 고친다.

type Step = { name: string; note: string };
type Case = {
	name: string;
	tagline: string;
	period: string;
	stack: string;
	q: string;
	problem: string;
	options: { title: string; head: [string, string, string]; rows: { name: string; verdict: string; why: string; picked?: boolean }[] };
	flow: { title: string; steps: Step[]; note?: string };
	proof: { title: string; head: string[]; rows: string[][]; notes: { label: string; text: string }[] };
	wrong: { title: string; items: string[] };
	roles?: { title: string; items: { label: string; text: string }[] };
};

export const CASE_SLUGS = ['moida', 'naru'] as const;
export type CaseSlug = (typeof CASE_SLUGS)[number];

export const CASE_REPO: Record<CaseSlug, string> = {
	moida: 'https://github.com/KangminNa/Moida',
	naru: 'https://github.com/KangminNa/Naru',
};

export const CASES: Record<Lang, Record<CaseSlug, Case>> = {
	ko: {
		moida: {
			name: 'Moida',
			tagline: '여러 AI의 세션을 한곳에서 관리하는 오픈소스 에이전트',
			period: '2026.10 – 현재',
			stack: 'TypeScript · NestJS · Next.js · PostgreSQL · MCP · Tauri',
			q: '지난 작업의 맥락을 AI에게 정확히 전달하려면?',
			problem: 'AI 도구가 늘면서 작업 기록이 도구마다, 컴퓨터마다 따로 쌓였습니다. 새 대화를 열면 지난 일을 처음부터 다시 설명해야 했습니다.',
			options: {
				title: '지난 세션을 무엇으로 고를까',
				head: ['방법', '판단', '이유'],
				rows: [
					{ name: '낱말과 파일이 겹친 점수', verdict: '예비로만', why: '낱말만 보므로 "구글 독스 같은 거"가 "문서 같이 쓰기"를 뜻하는지 모름' },
					{ name: '벡터 검색', verdict: '쓰지 않음', why: '필요한 것은 비슷한 글이 아니라 "그때 무엇을 정했고 어디를 고쳤나"' },
					{ name: '빠른 모델이 목록을 읽고 고르기', verdict: '선택', why: '뜻을 읽을 수 있음. 개수·시간·순서는 코드가 정하고, 늦거나 실패하면 점수로 고름', picked: true },
				],
			},
			flow: {
				title: '판단은 모델이, 한도는 코드가 맡는다',
				steps: [
					{ name: '세션 목록', note: '150개까지' },
					{ name: '볼 세션', note: '모델이 5개까지' },
					{ name: '볼 회차', note: '모델이 10개까지' },
					{ name: '첫 질문에 붙임', note: '정한 글자 수 안에서' },
				],
			},
			proof: {
				title: '새 질문 22개로 쟀다',
				head: ['고르는 방법', '필요한 세션을 찾음', '고른 세션이 맞음', '"없음"을 맞힘'],
				rows: [
					['점수', '43%', '10%', '5개 중 0개'],
					['빠른 모델', '84~86%', '84~88%', '5개 중 5개'],
				],
				notes: [
					{ label: '방법', text: '조건은 다른 질문 25개로 먼저 맞추고, 그 뒤 새 질문 22개로 쟀습니다.' },
					{ label: '대가', text: '고르는 데 보통 7~8초가 걸립니다.' },
					{ label: '한계', text: '제 세션 하나를 나눠 만든 자료이고 정답도 직접 적었습니다. 벡터 검색과는 비교해 재지 않았습니다.' },
				],
			},
			wrong: {
				title: '틀렸던 것',
				items: [
					'같은 파일을 고친 세션끼리 이어서 알려 주면 더 잘 고를 줄 알았습니다. 찾은 비율이 77%로 떨어져 뺐습니다.',
					'AI를 팀장과 팀원으로 조직했다가 2주 만에 없앴습니다. 역할별 에이전트도 지워서 지금은 에이전트 하나가 일을 나눠 합니다.',
				],
			},
			roles: {
				title: 'AI와 나의 몫',
				items: [
					{ label: 'AI', text: '인터페이스와 대안을 먼저 제시하고, 승인된 설계를 코드로 썼습니다. 12월 초 기준 커밋 978개 중 900개에 Claude가 함께 쓴 기록이 있습니다.' },
					{ label: '나', text: '무엇을 만들고 버릴지 정했습니다. 서버에 AI를 두지 않기, 벡터 확장 빼기, 역할 에이전트 지우기를 정하고 이유를 결정 기록에 남겼습니다.' },
				],
			},
		},
		naru: {
			name: 'Naru',
			tagline: '리버스 프록시·배포 플랫폼',
			period: '2026.07 – 2026.10',
			stack: 'Go · Caddy · Docker · SQLite',
			q: '설정 변경이나 배포가 실패해도 서비스가 끊기지 않으려면?',
			problem: '첫 버전은 관리 도구와 프록시가 한 프로세스였습니다. 관리 화면의 버그 하나로 서버의 모든 사이트가 함께 멈출 수 있었습니다.',
			options: {
				title: '트래픽을 누가 받을까',
				head: ['방법', '판단', '이유'],
				rows: [
					{ name: '직접 만든 프록시 유지', verdict: '버림', why: 'HTTP/1.1만 지원하고, 도구가 죽으면 모든 사이트가 멈춤' },
					{ name: '두 프록시를 스위치로 선택', verdict: '버림', why: '두 벌을 계속 유지해야 함. 되돌릴 때는 예전 이미지로 충분' },
					{ name: 'Caddy를 엔진으로 사용', verdict: '선택', why: '트래픽은 Caddy가 받고 Naru는 설정만 맡음. Naru가 죽어도 사이트는 계속 동작', picked: true },
				],
			},
			flow: {
				title: '새 컨테이너가 응답한 뒤에만 옛 컨테이너를 내린다',
				steps: [
					{ name: 'git push', note: '빌드' },
					{ name: '새 컨테이너', note: '옛 것 옆에 띄움' },
					{ name: '응답 확인', note: '실패하면 옛 것 유지' },
					{ name: '교체', note: '옛 컨테이너 내림' },
				],
				note: '설정의 원본은 DB 하나입니다. 바뀔 때마다 Caddy 설정 전체를 새로 만들어 통째로 적용하고, 거절되면 이전 설정으로 돌아갑니다.',
			},
			proof: {
				title: '배포는 끊기지 않았고, 엔진 교체는 0.6초 끊겼다',
				head: ['확인한 것', '결과'],
				rows: [
					['배포하는 동안 보낸 요청 (로컬 측정)', '3,657건 모두 200 응답'],
					['실서버를 v1(Node)에서 v2(Go)로 교체', 'HTTP 0.6초, HTTPS 6.7초 끊김'],
					['v2에서 v1으로 되돌리기', '1.5초 끊김'],
				],
				notes: [{ label: '한계', text: '웹서버 자체를 바꿀 때는 끊김을 없애지 못했습니다. HTTPS는 인증서를 새로 받느라 더 걸렸습니다.' }],
			},
			wrong: {
				title: '틀렸던 것',
				items: [
					'관리 소켓 설정을 빠뜨린 채 보내면 Caddy는 200으로 받아들이고, 그 뒤로 제어할 수 없게 됩니다. 재시작해도 돌아오지 않습니다. 직접 띄워 보고 찾아서, 항상 넣고 보내기 전에 확인하고 테스트로 고정했습니다.',
					'첫 버전을 두 달 가까이 쓰며 불편 열한 가지를 모았습니다. 여럿이 앱과 프록시가 도메인을 나눠 갖는 구조에서 나왔고, 서비스 하나로 합쳐 다시 만들었습니다.',
				],
			},
		},
	},
	en: {
		moida: {
			name: 'Moida',
			tagline: 'An open-source agent that manages sessions from many AIs in one place',
			period: '2026.10 – present',
			stack: 'TypeScript · NestJS · Next.js · PostgreSQL · MCP · Tauri',
			q: 'How do you hand an AI the right context from past work?',
			problem: 'As I used more AI tools, my work history piled up separately in each tool and on each computer. Every new chat meant explaining past work from scratch.',
			options: {
				title: 'How to pick past sessions',
				head: ['Method', 'Verdict', 'Why'],
				rows: [
					{ name: 'Score by overlapping words and files', verdict: 'Fallback only', why: 'It only sees words, so it can’t tell that "something like Google Docs" means "writing documents together"' },
					{ name: 'Vector search', verdict: 'Not used', why: 'I don’t need similar text. I need "what did we decide then, and what did we change"' },
					{ name: 'A fast model reads the list and picks', verdict: 'Chosen', why: 'It reads meaning. Code sets the count, time and order, and falls back to scores when the model is late or fails', picked: true },
				],
			},
			flow: {
				title: 'The model judges, the code sets the limits',
				steps: [
					{ name: 'Session list', note: 'up to 150' },
					{ name: 'Sessions to read', note: 'model picks up to 5' },
					{ name: 'Turns to read', note: 'model picks up to 10' },
					{ name: 'Added to the first question', note: 'within a set length' },
				],
			},
			proof: {
				title: 'Measured with 22 new questions',
				head: ['Method', 'Needed sessions found', 'Picked sessions that were right', 'Correctly said "none"'],
				rows: [
					['Score', '43%', '10%', '0 of 5'],
					['Fast model', '84–86%', '84–88%', '5 of 5'],
				],
				notes: [
					{ label: 'Method', text: 'I tuned it on 25 other questions first, then measured on 22 new ones.' },
					{ label: 'Cost', text: 'Picking usually takes 7 to 8 seconds.' },
					{ label: 'Limits', text: 'The data came from splitting one of my own sessions, and I wrote the answers myself. I did not measure it against vector search.' },
				],
			},
			wrong: {
				title: 'What I got wrong',
				items: [
					'I expected better picks if I told the model which sessions had edited the same file. The share found dropped to 77%, so I removed it.',
					'I organized AI agents into leads and members, then scrapped that after two weeks. I removed role-based agents too, and now a single agent splits the work.',
				],
			},
			roles: {
				title: 'What AI did and what I did',
				items: [
					{ label: 'AI', text: 'Proposed interfaces and alternatives first, then wrote code for the approved design. As of early December, 900 of 978 commits record Claude as a co-author.' },
					{ label: 'Me', text: 'Decided what to build and what to drop. I chose to keep AI off the server, remove the vector extension and delete role-based agents, and logged the reasons.' },
				],
			},
		},
		naru: {
			name: 'Naru',
			tagline: 'A reverse proxy and deploy platform',
			period: '2026.07 – 2026.10',
			stack: 'Go · Caddy · Docker · SQLite',
			q: 'How do you keep a service up when a config change or a deploy fails?',
			problem: 'In the first version, the admin tool and the proxy were one process. A single bug in the admin UI could take down every site on the server.',
			options: {
				title: 'Who should take the traffic',
				head: ['Method', 'Verdict', 'Why'],
				rows: [
					{ name: 'Keep my homemade proxy', verdict: 'Dropped', why: 'It only spoke HTTP/1.1, and every site stopped when the tool died' },
					{ name: 'Switch between two proxies', verdict: 'Dropped', why: 'I would have to maintain both. The old image is enough for going back' },
					{ name: 'Use Caddy as the engine', verdict: 'Chosen', why: 'Caddy takes the traffic and Naru only handles config. Sites keep running even if Naru dies', picked: true },
				],
			},
			flow: {
				title: 'The old container stops only after the new one responds',
				steps: [
					{ name: 'git push', note: 'build' },
					{ name: 'New container', note: 'starts next to the old one' },
					{ name: 'Response check', note: 'keep the old one on failure' },
					{ name: 'Swap', note: 'stop the old container' },
				],
				note: 'The database is the single source of config. On every change Naru generates the whole Caddy config and applies it at once, and goes back to the previous one if it is rejected.',
			},
			proof: {
				title: 'Deploys dropped nothing, replacing the engine took 0.6 seconds',
				head: ['What I checked', 'Result'],
				rows: [
					['Requests sent during a deploy (local measurement)', 'All 3,657 returned 200'],
					['Replacing v1 (Node) with v2 (Go) in production', '0.6s down on HTTP, 6.7s on HTTPS'],
					['Going back from v2 to v1', '1.5s down'],
				],
				notes: [{ label: 'Limits', text: 'I could not avoid downtime when replacing the web server itself. HTTPS took longer because it had to get new certificates.' }],
			},
			wrong: {
				title: 'What I got wrong',
				items: [
					'If you send a config without the admin socket setting, Caddy accepts it with a 200 and you lose control of it. A restart does not bring it back. I found this by running it myself, so now the setting is always included, checked before sending, and pinned by a test.',
					'I used the first version for almost two months and collected eleven pain points. Many came from apps and proxies each owning part of a domain, so I rebuilt it around a single unit, the service.',
				],
			},
		},
	},
};
