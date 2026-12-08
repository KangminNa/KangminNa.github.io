// 글쓰기 가이드(WRITING.md)의 기계적으로 잡을 수 있는 규칙을 검사합니다.
// 사용법: npm run check:writing            (모든 글)
//         npm run check:writing -- naru-12-logs-monitoring   (글 하나)
// 오류가 하나라도 있으면 종료 코드 1. 경고는 살펴보라는 뜻이고 통과를 막지 않습니다.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'src/content/blog';

/** 머리말과 본문을 나누고, 본문에서 코드·인라인 코드·HTML 주석을 걷어 낸 "읽는 글"을 만든다. */
function parse(file) {
	const raw = readFileSync(file, 'utf8');
	const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
	const fm = m?.[1] ?? '';
	const body = m?.[2] ?? raw;
	const field = (k) => fm.match(new RegExp(`^${k}:\\s*"?(.*?)"?\\s*$`, 'm'))?.[1];
	const lines = body.split('\n');
	let inCode = false;
	const prose = [];
	lines.forEach((line, i) => {
		if (/^\s*(```|~~~)/.test(line)) {
			inCode = !inCode;
			return;
		}
		if (inCode) return;
		prose.push({ n: i + 1 + fm.split('\n').length + 2, text: line.replace(/`[^`]*`/g, '``') });
	});
	return {
		title: field('title') ?? '',
		description: field('description') ?? '',
		body,
		prose,
		headings: lines.filter((l, i) => /^#{2,6}\s/.test(l) && !isInCode(lines, i)).length,
		fences: lines.filter((l) => /^\s*(```|~~~)/.test(l)).length,
		images: (body.match(/!\[[^\]]*\]\([^)]+\)|<video[\s>]/g) ?? []).length,
		longRuns: longTextRuns(lines, fm.split('\n').length + 2),
	};
}

/**
 * 그림·영상·표·코드 블록 없이 글만 이어지는 구간을 찾는다. 소제목은 끊김으로 치지 않는다.
 * 반환: [{ from: 시작 행, chars: 글자 수 }]
 */
function longTextRuns(lines, offset = 0, limit = 1500) {
	const runs = [];
	let from = 0;
	let chars = 0;
	let inCode = false;
	const close = (i) => {
		if (chars > limit) runs.push({ from: from + offset, to: i + offset, chars });
		chars = 0;
		from = i + 1;
	};
	lines.forEach((line, i) => {
		if (/^\s*(```|~~~)/.test(line)) {
			inCode = !inCode;
			return close(i);
		}
		if (inCode) return;
		if (/!\[[^\]]*\]\(|<video[\s>]|<img[\s>]|^\s*\|/.test(line)) return close(i);
		if (/^#{2,6}\s/.test(line)) return;
		if (!chars) from = i + 1;
		chars += line.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '').trim().length;
	});
	close(lines.length);
	return runs;
}

function isInCode(lines, idx) {
	let inCode = false;
	for (let i = 0; i < idx; i++) if (/^\s*(```|~~~)/.test(lines[i])) inCode = !inCode;
	return inCode;
}

// [정규식, 설명, 등급]. 등급 'error'는 고쳐야 하고, 'warn'은 살펴볼 것.
const KO_RULES = [
	[/[—–]/, '줄표(—, –)는 본문에 쓰지 않습니다. 쉼표나 마침표로 끊고, 범위는 ~로', 'error'],
	[/(되어지|되어진|보여지|보여진|여겨지|여겨진|잊혀지|쓰여지|쓰여진)/, '이중 피동입니다 (판단된다, 보인다)', 'error'],
	[/(획기적|혁신적|압도적|자리매김|새 지평|이정표를 세)/, '과장어입니다. 숫자나 사실로', 'error'],
	[/(메세지|컨텐츠|메소드|할께|됬|되요(?![가-힣]))/, '맞춤법: 메시지, 콘텐츠, 메서드, 할게, 됐, 돼요', 'error'],
	[/(디렉토리|어플리케이션|어플(?![가-힣])|리포지토리|(?<!모노)레포(?![가-힣]))/, '표기: 디렉터리, 애플리케이션(앱), 저장소', 'warn'],
	[/(아시다시피|앞서 (설명|말)했듯이|알아보겠습니다|살펴보겠습니다|결론적으로|요약하자면|요약하면|시사하는 바|주목할 만한)/, '메타 담화·AI 상투구입니다. 지우고 바로 말하기', 'warn'],
	[/[을를]\s?통해/, '"~를 통해" → "~로"', 'warn'],
	[/에 있어서(는|의|도)\s/, '"~에 있어서" → "~에서"', 'warn'],
	[/(수행하|수행합|진행하|진행합|실시하)/, '군더더기 동사일 수 있습니다 ("백업 작업을 수행합니다" → "백업합니다")', 'warn'],
	[/(완벽한|강력한|놀라운)/, '과장일 수 있습니다', 'warn'],
	[/(다음과 같습니다|아래와 같습니다):\s*$/, '문장 끝 영어식 쌍점입니다. 문장을 마치고 목록을 시작하기', 'warn'],
	[/도움이 되(었으면|길|기를) (좋겠|바랍)/, '챗봇식 마무리입니다. 실행할 수 있는 조언으로', 'warn'],
];

const EN_RULES = [
	[/\b(revolutionary|game-?chang\w*|cutting-edge|seamless(ly)?|leverag\w+|delv(e|es|ing)|robust|groundbreaking)\b/i, 'Marketing/AI word. Say the concrete thing', 'warn'],
	[/\b(As you (may )?know|In conclusion|It's worth noting that|It is important to note)\b/i, 'Meta talk. Cut it', 'warn'],
	[/[가-힣]/, 'Korean text left in the English post (fine only when quoting UI text)', 'warn'],
];

function check(slug) {
	const problems = [];
	const add = (lang, level, line, msg) => problems.push({ lang, level, line, msg });

	for (const [lang, file] of [
		['ko', join(DIR, slug, 'index.md')],
		['en', join(DIR, slug, 'index.en.md')],
	]) {
		if (!existsSync(file)) {
			if (lang === 'en') add('en', 'warn', 0, '영어판(index.en.md)이 없습니다');
			continue;
		}
		const doc = parse(file);
		const rules = lang === 'ko' ? KO_RULES : EN_RULES;

		// 머리말
		const len = [...doc.description].length;
		if (!doc.description) add(lang, 'error', 1, 'description이 비어 있습니다');
		else if (lang === 'ko' && (len < 60 || len > 140)) add(lang, 'warn', 1, `description ${len}자 (권장 80~120자)`);
		if (/^[a-z]+-\d+-/.test(slug) && !/^\S+ \d+\. /.test(doc.title)) add(lang, 'warn', 1, '연재 글 제목은 "<연재> N. 내용" 형식');

		// 본문. 인용문(> …)은 커밋 메시지·문서를 그대로 옮긴 것이라 검사하지 않는다.
		const commas = [];
		for (const { n, text } of doc.prose) {
			if (/^\s*>/.test(text)) continue;
			// 큰따옴표 안은 남의 말이나 문서 제목을 그대로 옮긴 것이라 규칙 검사에서 뺀다.
			const own = text.replace(/"[^"]*"|“[^”]*”/g, '""');
			// 연결어미 바로 뒤 쉼표: 줄마다 말하면 시끄러우니 모아서 한 번만 알린다.
			for (const m of text.matchAll(/[가-힣]*[가-힣](고|며|면서|지만|는데|아서|어서|여서|니까|므로|으면|면),(?=\s)/g)) commas.push(`${n}행 "${m[0]}"`);
			for (const [re, msg, level] of rules) if (re.test(own)) add(lang, level, n, `${msg}  ← ${text.trim().slice(0, 60)}`);
			const bold = (text.match(/\*\*[^*]+\*\*/g) ?? []).length;
			if (bold > 2) add(lang, 'warn', n, `한 문단에 굵게 ${bold}개 (문단당 하나 권장)`);
			if (lang === 'ko' && /[가-힣]!/.test(text)) add(lang, 'warn', n, `느낌표  ← ${text.trim().slice(0, 60)}`);
		}
		// 글이 길게 이어지면 그림·영상·표가 먼저 (WRITING.md 6절). 영어는 같은 분량이 대략 1.8배 길다.
		if (lang === 'ko')
			for (const r of doc.longRuns)
				add('ko', 'warn', 0, `${r.from}~${r.to}행: 그림·표·코드 없이 ${r.chars}자가 이어집니다. 보여 줄 자료([그림 필요: …])를 넣을 자리`);
		if (lang === 'ko' && commas.length > 5)
			add('ko', 'warn', 0, `연결어미 바로 뒤 쉼표 ${commas.length}곳 (사람 글은 드뭅니다). 예: ${commas.slice(0, 3).join(', ')}`);
		if (lang === 'en') {
			const dashes = doc.prose.reduce((s, p) => s + (p.text.match(/—/g) ?? []).length, 0);
			if (dashes > 3) add('en', 'warn', 0, `em dash ${dashes}개 (아껴 쓰기)`);
		}
	}

	// 영어판 구조가 원문과 같은지
	const ko = join(DIR, slug, 'index.md');
	const en = join(DIR, slug, 'index.en.md');
	if (existsSync(ko) && existsSync(en)) {
		const a = parse(ko);
		const b = parse(en);
		for (const [k, label] of [
			['headings', '소제목 수'],
			['fences', '코드 블록 수'],
			['images', '이미지·영상 수'],
		])
			if (a[k] !== b[k]) add('en', 'error', 0, `${label}가 원문과 다릅니다 (ko ${a[k]}, en ${b[k]})`);
	}
	return problems;
}

const only = process.argv[2];
const slugs = only ? [only] : readdirSync(DIR).filter((d) => existsSync(join(DIR, d, 'index.md')));
let errors = 0;
let warns = 0;
for (const slug of slugs) {
	const ps = check(slug);
	if (!ps.length) continue;
	console.log(`\n■ ${slug}`);
	for (const p of ps) {
		const mark = p.level === 'error' ? '✗ 오류' : '△ 경고';
		console.log(`  ${mark} [${p.lang}${p.line ? `:${p.line}` : ''}] ${p.msg}`);
		p.level === 'error' ? errors++ : warns++;
	}
}
console.log(`\n오류 ${errors}개, 경고 ${warns}개 (글 ${slugs.length}편)`);
process.exit(errors ? 1 : 0);
