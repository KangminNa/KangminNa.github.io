---
title: "나루 13. Docker Compose 배포와 컨테이너 데이터가 사라지던 버그, SQLite CHECK 제약 바꾸기"
description: "compose 파일을 통째로 배포하게 만들고, 작업 폴더를 바꿔 끼우다 컨테이너 데이터를 지우던 버그를 고치고, SQLite CHECK 제약 하나 바꾸려고 테이블을 다시 만든 기록."
pubDate: 2026-11-27T10:00:00+09:00
tags: [naru, docker-compose, sqlite, docker]
---

나루가 compose 파일을 통째로 배포하게 만들고 이틀 뒤, 배포할 때마다 컨테이너가 쓴 데이터가 조용히 사라지는 버그를 찾았습니다. 작업 폴더를 통째로 바꿔 끼우던 탓에, 다시 만들어진 컨테이너는 빈 폴더를 봤고 그대로 둔 컨테이너는 이미 지워진 폴더에 에러 없이 계속 썼습니다. 이 글은 compose 배포를 넣은 과정과, 작업 폴더를 그 자리에서 맞추는 방식으로 그 버그를 고친 이야기입니다.

[지난 글](/blog/naru-12-logs-monitoring/) 끝에서 빌드 타깃 문제의 뿌리는 **여러 앱이 같이 도는 저장소**였다고 했죠. 그런 저장소는 보통 compose 파일 하나로 웹, API, 일꾼, DB를 같이 띄웁니다. 중간에는 SQLite CHECK 제약 하나를 바꾸려고 테이블을 다시 만든 이야기도 나옵니다.

## 앱 하나만 골라서는 안 되는 저장소

그때까지 나루의 저장소 서비스는 "Dockerfile 하나로 컨테이너 하나"였습니다. 빌드 타깃으로 앱 하나를 골라 띄울 수는 있지만 여러 앱이 같이 도는 저장소에서 하나만 떼어 내면 깨지는 게 많습니다.

- 서비스 사이의 순서 (DB가 뜬 뒤에 API)
- 서비스끼리 같이 쓰는 볼륨
- 한 번 돌고 끝나는 작업 (마이그레이션 같은 것)

이걸 나루가 하나하나 흉내 낼 수도 있었습니다. 하지만 그건 compose를 다시 만드는 일이죠. 그래서 **compose 파일 자체를 배포 단위로** 삼기로 했습니다.

## 결정 1. compose는 compose에게 맡긴다

나루 이미지 안에 `docker compose` 실행 파일을 넣고 나루는 그걸 부르기만 합니다.

```go
// 나루 이미지 안의 docker compose 실행 파일로 compose 프로젝트 하나를 다룬다.
type ComposeRunner interface {
	Build(ctx, p model.ComposeProject, log io.Writer) error // compose build --pull
	Up(ctx, p model.ComposeProject, log io.Writer) error    // compose up -d --remove-orphans
	Switch(ctx, p model.ComposeProject, on bool) error      // compose start · stop
	Down(ctx, p model.ComposeProject) error                 // 컨테이너·네트워크만. 볼륨은 남긴다
}
```

배포 흐름은 이렇게 됩니다.

```
push
 → 작업 폴더에 코드 맞추기, .env 쓰기 (권한 600)
 → compose build --pull
 → compose up -d --remove-orphans
 → 주소가 가리키는 서비스·포트가 응답하면 성공 (최대 5분)
    기다리는 동안 다시 시작되면 바로 실패      ← 지난 글에서 고친 것 그대로
 → 지난 배포의 이미지는 ID로 지움 (prune은 안 씀)
```

되돌리기는 그 커밋을 다시 받아서 빌드하고 `up`합니다. 서비스를 지우면 `Down`을 하되 볼륨은 남깁니다.

[8번 글](/blog/naru-08-objects/)에서 종류마다 다섯 담당자 묶음(`KindTools`)을 만들어 뒀던 게 여기서도 쓸모가 있었습니다. Compose는 종류 하나로 들어갔습니다. 컨테이너가 여러 개라 멈추기, 켜기, 지우기만 하나 더 필요했습니다.

```go
// 여러 컨테이너로 도는 서비스를 통째로 멈추고·켜고·지운다.
type ServiceRuntime interface {
	TurnOff(ctx, s model.Service) error
	TurnOn(ctx, s model.Service) error
	Remove(ctx, s model.Service) error // 컨테이너·네트워크·작업 폴더. 데이터 볼륨은 남긴다
}
```

`KindTools`에 `Runtime` 칸이 생겼습니다. 비어 있으면 지금처럼 컨테이너 하나로 다룹니다. 배포 코드는 여전히 종류를 모릅니다.

## 결정 2. 주소는 서비스·포트에 붙인다

compose 안에는 서비스가 여럿이니, 도메인마다 **어느 서비스의 어느 포트로** 보낼지 적게 했습니다.

```
example.com      → web:3000
api.example.com  → server:8080
```

웹서버는 compose가 붙인 컨테이너 이름(`<프로젝트>-<서비스>-1`)으로 보냅니다. 대상만 바꿀 때는 다시 배포하지 않고 웹서버만 따라가게 했습니다.

```go
// 주소가 가리킬 대상(Compose의 서비스·포트)을 바꾼다. 다시 배포하지 않고 웹서버만 따라간다.
type TargetEditor interface {
	SetTarget(ctx, id model.ServiceID, d model.DomainID, t model.DomainTarget) error
}
```

프로젝트 이름은 기본으로 `naru-<서비스>`인데, 바꿀 수 있습니다. 이미 서버에서 돌던 compose를 넘겨받으려면 그 이름을 그대로 적어야 하거든요. 이름 있는 볼륨이 프로젝트 이름에 묶여 있어서 이름이 바뀌면 빈 볼륨으로 새로 시작해 버립니다.

## 결정 3. 밖으로 꺼내는 건 주소 대상만

compose가 띄운 컨테이너는 자기 프로젝트 네트워크에만 있습니다. 나루와 웹서버가 닿으려면 어딘가 이어 줘야 하는데 전부 이으면 DB까지 밖에서 닿게 됩니다.

```
up 할 때마다:
    for each 주소 대상 컨테이너:
        나루의 앱 네트워크에 붙인다       ← 웹서버와 응답 확인이 이름으로 닿게
    나머지(DB, 일꾼 …)는 프로젝트 네트워크에만

배포 없이 대상만 바꿨다면:
    새 대상은 아직 프로젝트 네트워크에만 있다
    → 이번엔 거꾸로 웹서버가 그 프로젝트 네트워크에 붙는다
```

## 결정 4. 작업 폴더는 서버와 같은 경로로

compose 파일의 상대 경로(`./uploads` 같은 것)는 Docker가 **서버에서** 찾습니다. 그런데 compose를 실행하는 건 나루 컨테이너 안이죠. 나루 컨테이너 안에서 보이는 경로와 서버의 경로가 다르면 Docker는 엉뚱한 폴더를 붙입니다.

그래서 작업 폴더를 서버와 나루 컨테이너에서 **같은 경로**로 보이게 마운트하도록 했습니다(`NARU_HOST_DATA`). 이 설정이 없으면 Compose 방식은 "설정이 필요해요"라고 막습니다. 틀린 경로로 조용히 도는 것보다 처음부터 막히는 게 낫다고 봤습니다.

## CHECK를 바꿀 땐 외래 키를 끄고 테이블을 다시 만든다

종류에 `compose`를 더하려면 DB도 바꿔야 했습니다. `services` 테이블의 `kind` 열에는 처음부터 CHECK가 걸려 있었거든요.

```sql
kind TEXT NOT NULL CHECK (kind IN ('repo', 'image', 'static', 'external'))
```

SQLite는 이미 있는 CHECK를 고칠 수 없습니다. 새 테이블을 만들고 옮기고 옛 테이블을 지우고 이름을 바꾸는 수밖에 없죠.

그런데 여기에 함정이 있었습니다. 주소, 배포 기록, 웹서버 설정 테이블이 `services`를 외래 키로 가리키고 `ON DELETE CASCADE`가 걸려 있습니다. 외래 키를 켠 채로 `DROP TABLE services`를 하면 **자식 테이블의 줄이 같이 지워집니다.** 종류 하나 더하려다 모든 서비스의 주소가 날아가는 거죠.

그래서 마이그레이션 파일에 "테이블을 다시 만드는 파일"이라는 표시를 달고 그 표시가 있으면 SQLite가 권하는 순서대로 돌게 했습니다.

```go
// 연결 하나에서 외래 키를 끄고 (트랜잭션 안에서는 바뀌지 않는다)
conn.ExecContext(ctx, `PRAGMA foreign_keys = OFF`)
defer conn.ExecContext(ctx, `PRAGMA foreign_keys = ON`)

tx, _ := conn.BeginTx(ctx, nil)
tx.Exec(body) // 새 표 만들기 → 옮기기 → 옛 표 지우기 → 이름 바꾸기

// 외래 키가 깨진 곳이 없어야 커밋
rows, _ := tx.Query(`PRAGMA foreign_key_check`)
if rows.Next() { tx.Rollback() }
```

서비스 번호도 그대로 옮깁니다. [9번 글](/blog/naru-09-switch/)에서 말했듯 웹훅 주소가 그 번호니까요.

## 확인: 다섯 서비스짜리 저장소가 12초에 배포됐다

Docker 안에 Docker를 띄운 실험실에 운영 구성을 올리고 db, migrate, server, web, worker 다섯 서비스가 있는 저장소로 확인했습니다. 빌드 타깃 4개, `depends_on: service_completed_successfully`, 상대 경로 볼륨 `./uploads`, `env_file: .env`가 다 들어 있는 저장소입니다.

- 주소를 `web:3000`으로 만들기 → 12초에 성공. migrate는 끝났고(`Exited (0)`), 나머지는 돌고 있음. web만 앱 네트워크에 붙고 server는 이름으로 닿지 않음
- 커밋 하나 더 → 성공, 지난 이미지 1개를 ID로 지움. 되돌리기 → 그 커밋으로 다시 빌드
- 배포 없이 대상을 `server:8080`으로 → 웹서버가 프로젝트 네트워크에 붙어서 server가 응답
- compose 파일이 깨진 커밋 → `docker compose build가 실패했어요`와 yaml 오류 줄. 돌던 것은 그대로
- 지우기 → 컨테이너 0개, 이름 있는 볼륨은 남음

여기까지는 좋았습니다.

## 이틀 뒤: 작업 폴더를 바꿔 끼우면 데이터가 사라졌다

처음엔 배포할 때마다 **새 폴더에 코드를 받고 작업 폴더를 통째로 바꿔 끼웠습니다.** 깔끔해 보이는 방법이죠. 반쯤 바뀐 상태가 생기지 않으니까요.

그런데 compose 파일에 이런 볼륨이 있으면 얘기가 달라집니다.

```yaml
volumes:
  - ./docker-data:/var/mail
```

컨테이너가 작업 폴더 안의 `docker-data`에 데이터를 씁니다. 다음 배포에서 작업 폴더를 바꿔 끼우면 이렇게 됩니다.

```
배포 1   작업 폴더 A ── docker-data/  ← 컨테이너가 여기에 씀
배포 2   새로 받은 코드뿐인 폴더 B로 바꿔 끼움, A는 지움
         ├─ 다시 만들어진 컨테이너        → 빈 docker-data를 봄. 데이터가 없어짐
         └─ 안 바뀌어서 그대로 둔 컨테이너 → 지워진 A의 폴더에 계속 씀. 조용히 사라짐
```

두 번째가 특히 무서웠습니다. bind mount는 경로가 아니라 **마운트할 때의 그 폴더**를 붙잡고 있습니다. compose가 "이 컨테이너는 바뀐 게 없네" 하고 그대로 두면 그 컨테이너는 이미 지워진 폴더에 계속 씁니다. 에러도 없이요. 메일 서버를 이렇게 올렸다면 받은 메일이 하나도 안 남았을 겁니다.

## 결정 5. 바꿔 끼우지 않고 그 자리에서 맞춘다

작업 폴더는 이제 바꿔 끼우지 않습니다. 새 폴더에 코드를 받는 데까지는 같고 그다음 **작업 폴더에 그 자리에서 맞춥니다.**

```go
// Compose 프로젝트의 작업 폴더. 서비스마다 하나, 배포 사이에도 남는다.
// 서버와 나루 컨테이너에서 같은 경로로 보여야 한다.
type ProjectFolders interface {
	Fresh(s model.ServiceName) (string, error)                                             // 코드를 받을 빈 폴더
	Promote(s model.ServiceName, fresh string, env []byte, c model.Commit) (string, error) // 작업 폴더에 그 자리에서 맞춘다
	Commit(s model.ServiceName) string
	Dir(s model.ServiceName) string
	Remove(s model.ServiceName) error // 저장소에서 온 파일만 지운다. 컨테이너가 쓴 데이터는 남는다
}
```

`Promote`가 하는 일은 이렇습니다.

```
Promote(fresh → 작업 폴더):
    for each 저장소 파일 in fresh:
        이미 있으면 → 같은 파일(inode)을 열어 내용을 덮어씀
        없으면      → 새로 만듦
    지난번 목록(.naru-files)에 있었는데 이번엔 없는 파일 → 지움
    그 밖의 것 → 건드리지 않음            ← 컨테이너가 쓴 데이터는 목록에 없다
    이번 목록을 .naru-files에 적음
```

"같은 파일에 덮어쓴다"가 중요합니다. 새 파일을 만들어 바꿔 끼우면 설정 파일 하나만 붙여 둔 컨테이너는 옛 파일을 계속 봅니다. 폴더 때와 똑같은 문제죠.

```go
// 이미 있는 파일이면 같은 파일(inode)에 써서, 붙여 둔 컨테이너가 바뀐 내용을 본다.
f, err := os.OpenFile(target, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, perm)
```

지우는 쪽은 최대한 겁쟁이로 만들었습니다.

```
목록 파일이 없다 (예전 나루가 만든 폴더)           → 아무것도 안 지움
목록의 경로가 폴더 밖을 가리키거나 링크를 거친다   → 안 지움
저장소 파일 자리에 내용이 든 폴더가 있다           → 안 지우고 실패 (데이터일 수 있으니까)
서비스를 지운다                                    → 저장소에서 온 파일만 지움
                                                     데이터가 남으면 폴더도 남기고, 화면에 안내
```

버린 것도 있습니다. 통째로 바꿔 끼우기가 주던 "반쯤 바뀐 상태가 없다"는 장점이요. 이제는 맞추는 도중에 멈추면 일부만 바뀐 채로 남습니다. 그건 다음 배포가 다시 맞추면 되는 일로 받아들였습니다. 반쯤 바뀐 코드는 다시 배포하면 되지만 지워진 데이터는 되돌릴 수 없으니까요.

테스트는 "정말 같은 폴더, 같은 파일인가"를 직접 봅니다.

```go
if now, _ := os.Stat(filepath.Join(dir, "docker-data")); !os.SameFile(dataDir, now) {
	t.Fatal("a mounted data folder is the very same folder")
}
if now, _ := os.Stat(filepath.Join(dir, "conf/app.toml")); !os.SameFile(conf, now) {
	t.Fatal("a mounted file is rewritten in place")
}
```

## 결정 6. "한 번 돌고 끝난" 건 compose에게 묻는다

같은 날 판단 하나를 더 바꿨습니다. migrate처럼 한 번 돌고 끝나는 컨테이너는 "멈춤"이 아니라 "끝남"으로 보여야 하고 묶음을 다시 켤 때 또 돌리면 안 됩니다.

먼저 떠오르는 기준은 종료 코드 0입니다. 그런데 멈추라고 해서 얌전히 끝난 DB도 0이에요. 그래서 compose가 남기는 라벨을 보기로 했습니다.

```
한 번 도는 서비스인가?
    = 같은 묶음의 다른 서비스가 depends_on: service_completed_successfully로 기다리는가
      (compose가 com.docker.compose.depends_on 라벨에 적어 둔다)
```

redis, 한 번 도는 migrate, web으로 된 앱으로 확인했습니다. 묶음을 멈췄다가 켜니 migrate만 빼고 켜졌고 migrate는 시작 시각이 그대로였습니다.

## 덤: 멈추기는 부른 쪽의 시간까지 기다린다

실험실에서 하나 더 찾았습니다. 멈추기와 다시 시작이 Docker 호출의 기본 제한 시간 10초에 끊기고 있었습니다. 그런데 Docker가 멈추라고 한 뒤 기다려 주는 시간도 10초입니다. 그러니 SIGTERM을 무시하는 앱은 늘 "실패"로 보였죠. 게다가 Docker는 뒤에서 계속 멈추는 중인데, 그 사이에 켜기가 끼어들어 상태가 엉켰습니다.

```
전:  멈추기 호출 ── 10초 제한 ──✕  (Docker는 뒤에서 아직 멈추는 중)
후:  멈추기 호출 ── 부른 쪽의 시간까지 기다림
         화면에서 누른 것: 60초·120초
         배포 중:          30분
```

## 다음 글

다음 글이 이 연재의 마지막입니다. 같은 날 만든 **컨테이너 화면**, 그리고 자바스크립트 없이 만든 관리 화면 전체의 디자인 이야기입니다.
