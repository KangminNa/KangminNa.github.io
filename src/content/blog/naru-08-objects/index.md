---
title: "나루 8. Go 인터페이스로 if 분기 없애기와 구조를 지키는 아키텍처 테스트"
description: "종류마다 갈라지던 if를 Go 인터페이스 묶음으로 바꾸고, 패키지끼리 직접 참조하지 못하게 한 규칙을 아키텍처 테스트로 강제한 설계 기록."
pubDate: 2026-10-10T10:00:00+09:00
tags: [naru, go, architecture]
---

지난 글에서 하루 만에 Go로 서비스 추가, 배포, 웹훅, 되돌리기까지 올렸다고 했죠. 돌아가긴 했습니다. 그런데 다음 기능(서비스마다 웹서버 설정 넣기)을 붙이려고 코드를 열어 보니, 이대로는 안 되겠다 싶었습니다. 그래서 기능을 하나도 늘리지 않고 이틀 동안 **코드 모양만** 바꿨습니다.

## 빨리 만든 코드는 이렇게 생겼다

배포 코드가 대충 이런 모양이었습니다.

```
deploy(service):
    if service.kind == "repo":
        clone → build image → start container → swap
    else if service.kind == "image":
        pull image → start container → swap
    else if service.kind == "static":
        copy files to release folder
    else if service.kind == "external":
        nothing to build

    if service.kind == "repo" or "image":
        caddy target = container name : port
    else if service.kind == "static":
        caddy target = folder
    ...
    db.save(...)            ← 화면 코드에서도 직접
    webserver.changed()     ← 화면 코드에서도 직접
```

세어 보니 서비스 종류로 갈라지는 `if`가 20곳, 화면 코드가 DB를 직접 부르는 곳이 12곳, 화면이 "웹서버 설정 바뀌었어"라고 직접 알리는 곳이 10곳이었습니다.

여기에 서비스마다 웹서버 설정(헤더, 압축, 접근 제어)이 들어오면 저 `if`가 두 배가 될 게 뻔했습니다. 종류가 하나 늘면 20곳을 다 찾아다녀야 하고요.

## 결정 1. 종류마다 다른 건 다섯 가지뿐

20곳의 `if`를 하나씩 뜯어보니, 종류마다 실제로 다른 건 다섯 가지였습니다.

| 하는 일 | 저장소 | 이미지 | 정적 사이트 | 외부 연결 |
|---|---|---|---|---|
| 입력 확인 | 저장소 주소·브랜치 | 이미지 이름 | 저장소나 폴더 | 보낼 주소 |
| 새 버전 만들기 | clone + build | pull | 파일을 배포본 폴더로 | 없음 |
| 바꿔 끼우기 | 무중단 교체 | 무중단 교체 | 서빙할 배포본 바꾸기 | 없음 |
| 요청 보낼 곳 | 컨테이너:포트 | 컨테이너:포트 | 폴더 | 주소 |
| 상태 읽기 | 컨테이너 상태 | 컨테이너 상태 | 배포본이 있으면 서빙 중 | 항상 "연결만 함" |

그래서 이 다섯 가지를 각각 인터페이스로 만들고, 종류 하나를 **다섯 담당자의 묶음**으로 정의했습니다.

```go
type InputChecker interface {
	Check(in model.ServiceInput) (model.ServiceInput, error)
}
type VersionBuilder interface {
	Build(ctx, req model.BuildRequest, log DeployLogWriter) (model.Version, error)
}
type VersionSwapper interface {
	Swap(ctx, req model.SwapRequest, v model.Version, log DeployLogWriter) (model.LiveState, error)
}
type DestinationFinder interface {
	Find(s model.Service) model.Destination
}
type StatusReader interface {
	Read(s model.Service, containers model.ContainerStates) model.ServiceStatus
}

type KindTools struct {
	Input       InputChecker
	Builder     VersionBuilder
	Swapper     VersionSwapper
	Destination DestinationFinder
	Status      StatusReader
}

type KindLookup interface {
	Find(k model.KindName) (KindTools, bool)
}
```

이렇게 하면 배포 코드에서 `if`가 사라집니다.

```
deploy(service):
    tools = kinds.Find(service.kind)
    lock(service)                      ← 같은 서비스는 한 번에 하나만
    version = tools.Builder.Build(...)
    live    = tools.Swapper.Swap(version)
    save(live)
    publish("사이트 목록이 바뀌었다")
    unlock(service)
```

배포 코드는 이제 "새 버전 만들고 → 바꿔 끼우고 → 기록한다"만 압니다. 그게 clone인지 pull인지는 모릅니다. 종류가 하나 늘어도 묶음 하나만 새로 만들면 되고, 배포 코드는 손댈 필요가 없습니다.

무중단 교체(새 컨테이너 띄우고 → 응답 확인 → 옛 것 내리기)도 한 곳에만 있습니다. 저장소 종류와 이미지 종류가 같은 `VersionSwapper` 구현을 같이 씁니다.

## 결정 2. 서로를 직접 볼 수 없게 한다

두 번째로 정한 건 패키지끼리 아는 범위였습니다.

```
              contract   ← 인터페이스만 모아 둔 곳
            ▲    ▲    ▲
 access · settings · services · kinds · deploy · webhook · webserver · 도구들 · web
            ▼
              model      ← 데이터만. 표준 라이브러리 말고는 모른다

 app = 진짜 타입을 아는 유일한 곳. 만들어서 인터페이스 자리에 꽂는다
```

`app`을 뺀 모든 패키지는 `model`과 `contract` 두 개만 import할 수 있습니다. 배포 코드는 Docker가 어떻게 생겼는지 모르고 `VersionBuilder`라는 게 있다는 것만 압니다. 화면 코드는 DB를 모르고 `ServiceEditor`만 압니다.

```go
type ServiceEditor interface {
	Create(ctx, in model.ServiceInput) (model.ServiceID, error)
	Update(ctx, id model.ServiceID, in model.ServiceInput) (needsRedeploy bool, err error)
	AddDomain(ctx, id model.ServiceID, d model.DomainInput) error
	RemoveDomain(ctx, id model.ServiceID, d model.DomainID) error
}
```

화면이 DB를 직접 부르던 12곳은 전부 이런 인터페이스 뒤로 들어갔습니다.

## 결정 3. 웹서버는 알림을 기다리지 않고 스스로 듣는다

화면이 "웹서버 설정 바뀌었어"라고 직접 알리던 10곳은 흐름을 뒤집었습니다.

```
전:  화면 → 저장 → webserver.changed()     (깜빡하면 반영 안 됨)
후:  누가 저장하든 → "사이트 목록 바뀜" 이벤트
     웹서버 맞추기 → 이벤트를 듣고 → 전체 설정 다시 그림 → Caddy에 넣음
```

이제 화면은 웹서버가 있는지도 모릅니다. 새 화면을 만들다 알림 호출을 깜빡해도, 웹서버는 알아서 따라옵니다. 6번 글에서 정한 "설정은 매번 통째로 다시 그린다"와도 잘 맞았습니다.

## 결정 4. 값은 만들 때 한 번만 검사한다

도메인, 서비스 이름, 포트 같은 값은 검사를 통과해야만 그 타입이 됩니다.

```
"Example.COM "  ── ParseDomainName ──▶  DomainName("example.com")
"exa mple"      ── ParseDomainName ──▶  error
```

저장, 배포, 웹서버 코드는 `string`이 아니라 `DomainName`을 받습니다. 그래서 "이거 올바른 도메인인가?"를 다시 검사할 필요가 없습니다. 타입이 이미 보증하니까요. 예전엔 포트 칸에 숫자가 아닌 걸 넣으면 조용히 0이 됐는데, 이제는 들어오는 순간 "포트는 1~65535"라고 막힙니다.

## 쓰지 않기로 한 것

반대로 안 쓰기로 정한 것도 있습니다.

DI 컨테이너, 제네릭 Repository, 비동기 메시지 큐, 상속 계층. 다 좋은 도구지만 쓰지 않았습니다.

서버 한 대, 프로세스 하나짜리 프로그램에서는 이득보다 비용이 크다고 봤습니다. 3번 글에서 패턴을 쌓다가 탈이 났던 걸 생각하면, 이번엔 빼는 쪽이 맞았습니다.

## 이름에서 하는 일이 보이게

인터페이스 이름은 **무엇을 하는지**(`ImagePuller`, `PortChecker`), 구현 이름은 **어떻게 하는지**(`ScryptHasher`, `SocketSender`)로 지었습니다. `Handler`, `Processor`, `Helper`, `Util`, `Info`, `Data` 같은 말은 쓰지 않습니다. 이름만 보고 뭘 하는지 알 수 없는 말들이라서요.

## 규칙은 테스트가 지킨다

규칙을 문서에만 두면 금방 잊힙니다. 그래서 소스 코드를 직접 읽어서 규칙을 확인하는 테스트를 만들었습니다. 어기면 `go test`가 실패합니다.

```
archtest:
    for each package except app:
        imports ⊆ {model, contract, 표준 라이브러리}      아니면 실패
    for each interface:
        메서드 수 ≤ 5                                   아니면 실패
    for each exported type in model, contract:
        설계 문서에 `타입이름`이 있는가                  없으면 실패
        이름에 금지어가 있는가                           있으면 실패
    SQL 문자열은 store 패키지에만
    종류 이름으로 분기하는 코드는 kinds 패키지에만
    화면은 서비스 비밀값과 비밀번호 해시를 쓰지 않음
```

설계 문서 검사가 특히 좋았습니다. 타입을 하나 새로 만들면 문서에도 한 줄을 써야 테스트가 통과합니다.

```go
if !strings.Contains(text, "`"+ts.Name.Name+"`") {
	t.Errorf("%s.%s is not described in docs/design/v2-objects.md", ...)
}
```

재밌는 일도 하나 있었습니다. 설계 문서에서 다섯 담당자 묶음을 처음엔 `KindHandlers`라고 불렀는데, 코드로 옮기다 보니 `Handler`는 제가 금지한 말이었습니다. 테스트에 걸렸죠. 그래서 `KindTools`가 됐습니다. 만든 사람도 봐주지 않는 게 테스트의 좋은 점입니다.

## 코드보다 시그니처가 먼저

이때부터 일하는 순서도 바꿨습니다.

```
설계 노트    어디에 속하나 / 새 인터페이스를 Go 시그니처로 / 지킬 규칙 / 고르지 않은 대안
   ↓ 납득될 때까지 여기서 고친다 (코드 0줄)
테스트       인터페이스에 대한 테스트를 가짜 구현으로 먼저
   ↓
구현
   ↓
확인         구조 테스트 통과 + 설계 문서 갱신
```

코드를 다 짜고 나서 모양이 이상하다는 걸 알면 고치기가 아픕니다. 인터페이스 시그니처 단계에서 틀린 걸 찾으면 지우개로 지우면 끝이고요.

## 정말 아무것도 안 바뀌었나

기능은 그대로 두고 모양만 바꾸는 작업이라, 확인도 "정말 똑같은가"에 맞췄습니다.

- 구조 테스트를 포함한 전체 테스트 통과
- 옮기기 전과 후의 Caddy 설정이 글자 하나까지 같은지
- 기존 데이터로 다시 띄웠을 때 요청이 같은 곳으로 가는지
- 웹훅으로 배포하는 동안 보낸 요청 3,657개가 전부 200

파일 93개가 바뀌었는데 겉으로는 아무 일도 없었습니다. 이런 작업은 그게 성공입니다.

## 다음 글

다음 글은 **실서버 전환**입니다. v1이 실제로 돌고 있는 서버를 v2로 바꾸기 전에, 가짜 실서버를 만들어 리허설하고, v2를 옆에 그림자로 먼저 띄워 본 이야기예요. 실제로 바꿔 끼운 날 사이트가 몇 초 멈췄는지도 적어 보겠습니다.
