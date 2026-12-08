---
title: "나루 3. 주석 없는 코드와 문서를 강제하는 테스트, 리팩터링 실험 회고"
description: "주석 0줄, 패턴 이름 붙이기, HTML 빌더, 문서와 코드가 어긋나면 깨지는 테스트까지. 코드 구조를 다듬으려 해 본 실험에서 남긴 것과 과했던 것."
pubDate: 2026-08-17T10:00:00+09:00
tags: [naru, refactoring, architecture]
---

기능이 붙으며 코드가 커지자 7월 말부터 8월 17일까지는 기능보다 **코드 모양**을 바꾸는 커밋이 더 많았습니다. 주석 0줄, 패턴 이름, HTML 빌더 같은 실험은 나중에 Go로 다시 만들면서 내려놓았습니다. 지금도 나루를 만드는 방식의 중심으로 남은 건 **문서와 코드가 어긋나면 깨지는 테스트**입니다.

손이 근질근질해서 시작한 실험들이라 잘된 것도 있고 지금 보면 좀 과했던 것도 있습니다.

## 주석 대신 메서드 이름으로 읽히게

시작은 주석이었습니다. 배포 파이프라인 코드에 "1단계: 저장소 받기", "2단계: 커밋 기록" 같은 번호 주석이 줄줄이 달려 있었는데 보다 보니 이런 생각이 들었습니다. 주석으로 설명해야 할 만큼이면 그냥 그 부분을 함수로 빼서 이름을 붙이면 되지 않나?

그래서 단계마다 메서드로 꺼냈습니다.

```ts
private async buildFromGit(project, deploymentId, journal, rollbackCommit?) {
  const repoDir = join(this.reposDir, project.name)
  await this.syncRepository(project, repoDir, journal, rollbackCommit)
  await this.recordCommit(deploymentId, repoDir)
  this.ensureDockerfile(repoDir)
  await this.buildImage(project, repoDir, journal)
}
```

주석이 없어도 순서대로 읽힙니다. 프록시의 긴 요청 처리 함수도 `serveAcmeChallenge`, `rejectUnknownHost`, `redirectToHttps`, `forward`로 쪼갰고 테스트가 뭘 확인하는지는 테스트 이름에 담았습니다. 그렇게 `core/` 전체에서 주석이 0줄이 됐습니다. 규칙으로도 적어 뒀습니다.

> 주석 없이 읽히게 쓴다 — 설명이 필요하면 메서드로 추출해 이름을 붙인다

## SslManager를 Strategy와 Adapter로 쪼개게

다음은 인증서 코드였습니다. [지난 글](/blog/naru-02-proxy-https/)에서 인증서 기능을 잔뜩 넣었더니 `SslManager` 하나가 286줄이 돼 있었습니다. ACME, 자체 서명, 직접 올리기, 갱신, Cloudflare API 호출까지 전부 한 클래스에 있었어요.

이걸 하는 일별로 쪼갰습니다.

```
issuers/
├── types.ts              CertificateIssuer 계약
├── certificate-store.ts  경로·파일 쓰기·만료일
├── lets-encrypt.ts       ACME + 챌린지
├── self-signed.ts        openssl
└── manual-upload.ts      PEM 검사
dns/
└── cloudflare.ts         DnsProvider 어댑터
```

발급 방식은 **Strategy**, DNS 업체는 **Adapter**라고 문서에 적었습니다. 새 발급 방식이 생기면 클래스 하나 추가하면 끝, DNS 업체가 늘면 이 폴더에 클래스 하나. 하는 김에 직접 올리는 인증서의 PEM 모양도 검사해서, 이상한 파일을 올리면 500 대신 400이 나가게 고쳤습니다.

컨트롤러도 손봤습니다. `ProxyController`는 부품을 7개, `DeployController`는 6개씩 따로 받고 있었는데 그 부품들을 가진 시스템 하나를 받게 바꿨더니 둘 다 2개로 줄었습니다. 코드에서 `this.proxy.hosts`처럼 읽히니까 이 부품이 누구 것인지 바로 보여서 좋았습니다.

## 이스케이프를 깜빡할 수 없게 HTML 빌더로

화면 쪽은 HTML 문자열을 돌려주는 함수가 12개였습니다. 들여다보니 중복이 꽤 있었습니다. 폼 스타일이 이름만 다르게 4번, HTML 이스케이프 함수가 서로 다른 구현으로 3번 정의돼 있었어요.

그래서 모든 화면을 `Page`를 상속한 클래스로 바꾸고 부르는 모양도 하나로 맞췄습니다.

```ts
new HostsPage(props).render()
```

그다음에 **엘리먼트 빌더**를 만들었습니다. 문자열을 이어 붙이는 대신 태그를 함수로 조합하고 글자나 속성값은 기본으로 이스케이프합니다. 믿을 수 있는 마크업만 `raw()`로 감싸서 그대로 넣고요. 이스케이프를 깜빡하는 실수 자체가 생길 수 없게 하려는 거였습니다. 이건 **Composite**라고 적었습니다.

```ts
el.div({ class: 'sub' }, this.subtitle)
```

하는 김에 화면마다 따로 쓰던 브라우저 자바스크립트도 없앴습니다. 화면은 "이 버튼을 누르면 이 API를 부른다"는 **의도만 선언**하고 실제 동작은 `ui/runtime.ts` 파일 하나가 맡습니다. 배포 화면에만 있던 스크립트 161줄이 이때 사라졌습니다.

## 라우트는 값만 돌려주게

API 라우트 28개는 전부 `c.json({ ok: true, data })`로 감싸고 에러가 날 때마다 `if … return`을 반복하고 있었습니다. 이것도 한곳으로 모았습니다. 핸들러는 값만 돌려주고 실패하면 `notFound()`, `invalid()`, `conflict()`를 던집니다.

```ts
this.get('/hosts/:id', (req) => this.host(req.id))

this.patch('/hosts/:id', (req) => {
  const patch = fields<ProxyHost>(req.body, HOST_FIELDS)
  if (!Object.keys(patch).length) invalid('No fields to update')
  return this.applied(this.proxy.hosts.update(req.id, patch) ?? notFound('Host'))
})
```

어떤 에러가 몇 번 상태 코드가 되는지도 한곳에서만 정합니다. 프록시 컨트롤러는 227줄에서 178줄로, 배포 컨트롤러는 245줄에서 192줄로 줄었습니다.

## 문서와 코드가 어긋나면 테스트가 깨지게

같은 날 실서버에서 연결 문제가 몇 번 터졌습니다. 자세한 건 [다음 글](/blog/naru-04-self-deploy/)에서 쓰겠지만 그걸 고치고 나서 커밋에 이런 진단을 남겼습니다.

> the recent production failures (...) were all gaps in undefined responsibility rather than coding mistakes.

코드를 잘못 짠 게 아니라 **그 일을 누가 맡는지 정해져 있지 않아서** 생긴 문제였다는 겁니다. 그래서 문서를 네 개 만들었습니다.

- **SPEC**: 기능 목록. 기능마다 상태 표시와 "하지 않을 것"까지 적었습니다.
- **OBJECTS**: 클래스마다 책임 한 문장.
- **HISTORY**: 방향을 바꾼 일과 실서버에서 실패한 일.
- **PROCESS**: 기능을 추가하는 순서.

```
SPEC에 F-번호 → OBJECTS에서 담당자 → 구현 → 결과물로 검증 → 상태 ✅
```

문서만 있으면 금방 코드와 어긋나니까, 어긋나면 실패하는 `architecture.test.ts`도 만들었습니다. 시스템끼리 직접 import하지 않기, SQL은 `db/` 안에서만 쓰기, OBJECTS에 없는 클래스 만들지 않기 같은 검사 8개입니다. 이 테스트를 처음 돌리자마자 OBJECTS에 빠져 있던 클래스 6개와 이벤트 7개가 걸렸습니다. 문서를 만든 그날 이미 어긋나 있었던 거죠.

## 돌아보면 좀 과했다

이 실험들에는 대가도 있었습니다.

엘리먼트 빌더를 넣은 날, 프록시와 배포 화면에 HTML 태그가 글자 그대로 찍혀 나왔습니다. `<div>`가 화면에 `<div>`라고 보이는 그거요. 이 두 화면은 아직 문자열로 HTML을 만들어서 빌더에 넘기고 있었는데 빌더가 그걸 한 번 더 이스케이프해 버린 겁니다.

더 아팠던 건 그 커밋에 제가 "all 9 pages 200"이라고 적어 놨다는 점입니다. 아홉 화면 다 200이 떴으니 됐다고 생각한 거죠. HISTORY에 원인을 이렇게 적었습니다.

> HTTP 200만 확인하고 **내용을 확인하지 않음**

급한 대로 예외 클래스를 하나 만들어서 막았다가, 같은 날 두 화면을 빌더로 다 옮기면서 그 클래스를 다시 지웠습니다. 지금 보면 구조를 바꾸는 속도가 확인하는 속도보다 빨랐던 겁니다.

나중에 Go로 다시 만들면서 이 실험들을 하나씩 다시 봤습니다.

| 그때 해 본 것 | v2에서는 |
|---|---|
| 주석 0줄 | 주석이 돌아왔습니다. Caddy 규칙에 번호를 매기고 코드 주석이 그 번호를 가리킵니다 |
| 엘리먼트 빌더 | Go의 `html/template`이 대신합니다. 이스케이프를 언어가 해 주니까요 |
| 브라우저 런타임 JS | 그대로 가져갔습니다 |
| `{ok, data}` 응답과 에러 코드 | 그대로 |
| SPEC·OBJECTS 문서와 아키텍처 테스트 | v2에 맞게 고쳐서 가져갔고 테스트는 Go로 다시 썼습니다 |
| 패턴 이름 | 패턴 이름 대신 하는 일로 이름을 짓습니다(`ImagePuller`, `PortChecker`) |

정리하면 언어나 도구가 대신해 줄 수 있는 건(이스케이프 같은) 직접 만든 장치를 내려놓았고, **문서와 코드가 어긋나면 테스트가 깨지게 하는 방식**은 남겼습니다. 이건 지금도 나루를 만드는 방식의 중심입니다.

## 다음 글

이 글에서 "같은 날 실서버에서 터졌다"고 한 문제들이 다음 글 주제입니다. **자기 자신을 배포하는 도구**. 웹훅으로 Shelf가 스스로를 다시 배포하게 한 일, 프록시가 공유 Docker 네트워크로 앱에 닿게 한 일, 켜질 때 이미 떠 있던 앱 컨테이너를 그 네트워크에 붙인 이야기입니다. [1번 글](/blog/naru-01-why/)에서 투덜댔던 "네트워크 브리지 하나" 문제를 처음으로 정면으로 다룬 날이기도 합니다.
