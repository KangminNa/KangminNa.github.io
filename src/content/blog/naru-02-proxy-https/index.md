---
title: "나루 2. 리버스 프록시 HTTPS 직접 구현: 멀티 도메인·와일드카드 인증서와 자체 서명"
description: "Let's Encrypt로 도메인 여러 개를 인증서 한 장에 담고, 와일드카드 인증서와 자체 서명 인증서를 지원하고, 관리 화면까지 HTTPS 프록시 뒤로 옮긴 과정."
pubDate: 2026-07-29
tags: [naru, https, reverse-proxy]
---

첫 주의 Shelf(지금의 나루)는 인증서를 **도메인 하나에 한 장**, 인증 방식은 **HTTP-01 하나**로만 받을 수 있었습니다. 그래서 사흘 동안 인증서 한 장에 도메인 여러 개를 담았습니다. 와일드카드와 자체 서명 인증서도 받게 했고 관리 화면까지 HTTPS 프록시 뒤로 옮겼습니다. 다만 이때 만든 것 중 꽤 많은 게 v2에서 웹서버 엔진을 Caddy로 바꾸면서 사라집니다.

[지난 글](/blog/naru-01-why/)에서 "NPM에 배포랑 로그랑 감시를 얹자"고 시작했다고 했는데요. 막상 만들어 보니 얹기 전에 **NPM이 원래 해 주던 것**부터 따라잡아야 했습니다. 그중 제일 먼저 부딪힌 게 인증서였습니다.

## NPM을 대신하기엔 인증서 기능이 모자랐다

- `example.com`이랑 `www.example.com`을 붙이려면 인증서를 두 장 따로 받아야 했습니다.
- `*.example.com` 같은 와일드카드 인증서는 아예 못 받았습니다. Let's Encrypt는 와일드카드를 DNS-01 인증으로만 내주거든요.
- 도메인이 없는 집 안 네트워크에서는 HTTPS를 쓸 방법이 없었습니다.
- "이 사이트는 무조건 HTTPS로만" 같은 호스트별 설정도 화면에서 고를 수 없었습니다.

하나하나는 작은데 다 모아 놓고 보니 이 상태로는 NPM을 대신할 수가 없겠더라고요. 그래서 7월 27일부터 29일까지 사흘을 인증서에 썼습니다. 그날 커밋 제목도 대놓고 이렇습니다.

> feat: NPM-level SSL — SAN/wildcard certs, DNS-01, HSTS, self-signed, host SSL editor

## 인증서 한 장에 도메인 여러 개

처음 발급 함수는 `issue(domain, email)`, 도메인 문자열 하나를 받는 모양이었습니다. 이걸 옵션 묶음을 받게 바꿨습니다.

```ts
export interface IssueOptions {
  domains: string[] // 첫 항목이 대표 도메인. *.example.com 포함 가능(DNS-01 필수)
  email?: string
  challenge?: 'http' | 'dns'
  dnsProvider?: 'cloudflare'
  dnsToken?: string
}
```

첫 번째 도메인이 대표 이름이 되고 나머지는 SAN(Subject Alternative Name)으로 같은 인증서에 들어갑니다. 규칙은 최대한 단순하게 뒀습니다. 목록에 와일드카드가 하나라도 있으면 자동으로 DNS-01이고 그 상태에서 HTTP-01을 고르면 거절합니다.

DNS-01을 하려면 DNS에 `_acme-challenge` TXT 레코드를 직접 만들었다 지워야 해서, DNS 업체의 API 토큰이 필요합니다. 저는 Cloudflare만 붙였습니다. 다른 업체까지 욕심내면 끝이 없을 것 같아서요.

이 토큰이 조금 신경 쓰였습니다. 인증서를 자동 갱신할 때 다시 써야 하니 DB에 저장은 해야 하는데 화면이나 API 응답으로 새어 나가면 안 되니까요. 그래서 응답에서는 토큰을 지우고 "토큰 있음(`has_dns_token`)" 표시만 돌려주게 했습니다. 마이그레이션 파일에도 "API 응답에 노출 금지"라고 적어 뒀습니다.

## 와일드카드가 생기니 프록시도 바뀌어야 했다

인증서 한 장이 이름을 여러 개 덮게 되면 프록시도 "이 접속에는 어떤 인증서를 줘야 하지?"를 다르게 찾아야 합니다. HTTPS 접속이 들어오면 브라우저가 SNI로 어떤 도메인에 접속하려는지 알려 주는데 이걸로 인증서를 고릅니다.

```ts
private contextFor(servername: string) {
  const name = servername.toLowerCase()
  const exact = this.secureContexts.get(name)
  if (exact) return exact
  const dot = name.indexOf('.')
  if (dot === -1) return undefined
  return this.secureContexts.get(`*${name.slice(dot)}`)
}
```

`blog.example.com`으로 들어오면 먼저 그 이름 그대로 찾아보고 없으면 `*.example.com`을 찾습니다. 정확히 맞는 게 먼저, 와일드카드는 그다음. 써 놓고 보면 별거 아닌데, 이 순서를 거꾸로 하면 일부러 따로 받아 둔 인증서가 무시됩니다.

## 도메인이 없을 때는 자체 서명

집 안에서만 쓰는 서버처럼 도메인이 없는 경우를 위해 자체 서명 인증서도 만들 수 있게 했습니다. 이름 하나를 주면 `이름`과 `*.이름`을 같이 덮는 10년짜리 인증서를 `openssl`로 만듭니다. 이것 때문에 Docker 이미지에 `openssl`도 넣었습니다.

브라우저가 "안전하지 않음"이라고 경고는 하겠지만 적어도 통신은 암호화됩니다.

## 호스트마다 고르는 SSL 설정

NPM의 SSL 탭처럼, 호스트마다 세 가지를 고를 수 있게 했습니다.

- SSL 사용
- HTTP로 들어오면 HTTPS로 보내기(301)
- HSTS (하위 도메인까지 포함할지도)

HSTS는 브라우저에게 "앞으로 이 사이트는 HTTPS로만 와"라고 알려 주는 헤더입니다. 한 번 보내면 브라우저가 기억해서 되돌리기가 번거롭기 때문에, 실제로 HTTPS로 서비스하는 중이고 그 호스트에서 켰을 때만 붙입니다.

```
Strict-Transport-Security: max-age=63072000; includeSubDomains
```

인증서 받는 창은 Let's Encrypt / 자체 서명 / 직접 올리기, 이렇게 세 탭으로 나눴습니다.

## 관리 화면도 프록시 뒤에 스스로 등록하게 했다

여기까지 하고 나니 좀 웃긴 상황이 됐습니다. 앱들은 전부 80/443에서 HTTPS로 잘 나가는데 정작 이걸 관리하는 Shelf 화면은 `:81` 포트를 따로 열어서 들어가야 했던 겁니다. 그것도 HTTP로요.

그래서 같은 날 `ADMIN_DOMAIN`을 넣었습니다. 환경 변수에 도메인을 하나 적어 두면 Shelf가 켜질 때 자기 관리 화면을 프록시 호스트로 스스로 등록합니다.

```ts
private registerAdminDomain(port: number): void {
  const domain = process.env.ADMIN_DOMAIN
  if (!domain) return
  this.proxy.hosts.upsert({
    domain,
    target_host: '127.0.0.1',
    target_port: port,
    description: 'Shelf admin (auto-registered via ADMIN_DOMAIN)',
  })
  this.proxy.server.reloadHosts()
}
```

보내는 곳이 늘 `127.0.0.1`인 건 프록시와 관리 화면이 같은 프로세스 안에 있어서입니다. 이렇게 하니 관리 화면도 앱들과 똑같이 인증서를 받아 HTTPS로 열리고 `:81`은 바깥에 열 필요가 없어졌습니다. 이 "관리 화면도 그냥 서비스 중 하나로 프록시 뒤에 둔다"는 생각은 지금 나루까지 그대로 이어집니다.

## 테스트 26개를 먼저 만들고 손으로도 확인했다

이 무렵 처음으로 테스트를 제대로 만들었습니다. 새 라이브러리 없이 Node에 들어 있는 테스트 러너로 단위·통합 테스트 26개를 먼저 만들고 위 기능들은 그걸 통과시키면서 넣었습니다.

손으로도 하나씩 확인했습니다.

- 자체 서명 인증서를 받아서 HTTPS로 응답이 오는지, 정확한 이름과 와일드카드 둘 다 핸드셰이크가 되는지
- HSTS 헤더가 붙는지, HTTP로 오면 301로 넘어가는지, API 응답에서 토큰이 빠졌는지
- 켜지자마자 관리 화면이 자동으로 등록되고 프록시를 거쳐 HTTP와 HTTPS 양쪽으로 로그인이 되는지

## 실서버에 올리기 전에 문단속

실서버에 올리기 직전에 "pre-production hardening pass"라는 커밋으로 문단속을 한 번 했습니다.

- 같은 IP에서 로그인을 5번 틀리면 15분 동안 막기
- HTTPS로 로그인했으면 세션 쿠키에 `Secure` 붙이기
- 관리 화면과 API는 같은 출처에서만 쓰니까 전역 CORS 설정 빼기
- 바깥에 열린 웹훅 서버는 요청 본문을 1MB로 제한하기
- 배포에 쓰는 저장소 주소·브랜치·이미지 이름은 입력값 검사하기

README에도 이 내용과 운영할 때 권하는 설정을 같이 적었습니다.

## 사흘 동안 만든 것 중 꽤 많은 게 v2에서 사라졌다

솔직히 말하면 이 사흘 동안 만든 것 중 꽤 많은 게 나중에 사라집니다. v2에서 웹서버 엔진을 Caddy로 바꾸면서 인증서 발급은 Caddy가 알아서 하게 됐고, 직접 올린 인증서나 자체 서명, DNS-01 같은 건 "v1에서 옮겨 오지 않은 것" 목록에 들어갔습니다. 호스트마다 HTTPS·HSTS를 고르는 칸도 v2에서는 두지 않기로 했습니다.

그래도 이때 "NPM이 해 주던 게 생각보다 많구나"를 몸으로 알게 된 게 컸습니다. 인증서 하나에도 이렇게 고를 게 많다는 걸 알고 나니, 나중에 Caddy를 봤을 때 그게 얼마나 많은 걸 대신해 주는지 바로 보였거든요.

## 다음 글

기능이 늘어나면서 코드 모양에도 꽤 손을 댔습니다. 다음 글은 **구조 실험**입니다. 주석을 한 줄도 안 남기기, Strategy·Adapter·Composite 패턴, Page 클래스와 런타임 엘리먼트 빌더, 스펙을 테스트로 강제하기까지. 돌아보면 좀 과했던 이야기도 같이 해 보겠습니다.
