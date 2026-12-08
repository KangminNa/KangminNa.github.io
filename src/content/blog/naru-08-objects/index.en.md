---
title: "Naru 8. Replacing if Branches with Go Interfaces, and Architecture Tests That Enforce the Structure"
description: "A design record of turning per-kind if branches into bundles of Go interfaces, and enforcing a rule that packages can't reference each other directly with architecture tests."
pubDate: 2026-10-10T10:00:00+09:00
tags: [naru, go, architecture]
---

The code I put up in Go in a single day in the [last post](/en/blog/naru-07-go-rewrite/) had 20 places branching on service kind with `if` and 12 places where UI code called the DB directly. So for two days I didn't add a single feature and changed **only the shape of the code**. I split what differs by kind into a bundle of five interfaces, and I enforced the rule that packages can't reference each other directly with architecture tests. 93 files changed, yet all 3,657 requests I sent during a webhook deployment came back 200.

Service creation, deployment, webhooks, and rollback all worked. But when I opened the code to add the next feature (per-service web server settings), I thought: this won't do as it is.

## The quickly written code had 20 `if`s on kind

The deploy code looked roughly like this.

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
    db.save(...)            ← also called directly from UI code
    webserver.changed()     ← also called directly from UI code
```

When I counted, there were 20 places branching on service kind with `if`, 12 places where UI code called the DB directly, and 10 places where the UI directly announced "web server config changed."

If per-service web server settings (headers, compression, access control) came in on top of that, those `if`s would obviously double. And every time a kind was added, I'd have to hunt down all 20 places.

## Decision 1. Only five things differ by kind

When I took apart the 20 `if`s one by one, there were only five things that actually differ by kind.

| Job | Repository | Image | Static site | External |
|---|---|---|---|---|
| Check input | Repo URL · branch | Image name | Repo or folder | Target address |
| Build a new version | clone + build | pull | Files into release folder | None |
| Swap in | Zero-downtime swap | Zero-downtime swap | Switch the served release | None |
| Where to send requests | container:port | container:port | Folder | Address |
| Read status | Container state | Container state | Serving if a release exists | Always "forward only" |

So I made each of these five into an interface, and defined a kind as **a bundle of five workers**. The code below shows only the bundle and one worker; the other interfaces are in the [repository](https://github.com/KangminNa/Naru).

```go
// one kind = a bundle of five workers
type KindTools struct {
	Input       InputChecker
	Builder     VersionBuilder
	Swapper     VersionSwapper
	Destination DestinationFinder
	Status      StatusReader
}

// every worker is a one-method interface, e.g. the builder:
type VersionBuilder interface {
	Build(ctx, req model.BuildRequest, log DeployLogWriter) (model.Version, error)
}
```

With this, the `if`s disappear from the deploy code.

```
deploy(service):
    tools = kinds.Find(service.kind)
    lock(service)                      ← only one at a time per service
    version = tools.Builder.Build(...)
    live    = tools.Swapper.Swap(version)
    save(live)
    publish("site list changed")
    unlock(service)
```

The deploy code now only knows "build a new version → swap it in → record it." It doesn't know whether that's a clone or a pull. When a new kind is added, I only need to make one new bundle, and the deploy code doesn't need to be touched.

The zero-downtime swap (start new container → confirm response → stop old one) also lives in just one place. The repository kind and image kind share the same `VersionSwapper` implementation.

## Decision 2. Don't let them see each other directly

The second thing I decided was how much packages are allowed to know about each other.

```
              contract   ← where only interfaces live
            ▲    ▲    ▲
 access · settings · services · kinds · deploy · webhook · webserver · tools · web
            ▼
              model      ← data only. Knows nothing but the standard library

 app = the only place that knows the real types. Builds them and plugs them into interface slots
```

Every package except `app` can import only two: `model` and `contract`. The deploy code doesn't know what Docker looks like; it only knows there's something called a `VersionBuilder`. The UI code doesn't know the DB; it only knows `ServiceEditor`.

```go
type ServiceEditor interface {
	Create(ctx, in model.ServiceInput) (model.ServiceID, error)
	Update(ctx, id model.ServiceID, in model.ServiceInput) (needsRedeploy bool, err error)
	AddDomain(ctx, id model.ServiceID, d model.DomainInput) error
	RemoveDomain(ctx, id model.ServiceID, d model.DomainID) error
}
```

All 12 places where the UI called the DB directly went behind interfaces like this.

## Decision 3. The web server doesn't wait to be told; it listens on its own

For the 10 places where the UI directly announced "web server config changed," I flipped the flow.

```
Before: UI → save → webserver.changed()     (forget it and the change isn't applied)
After:  whoever saves → "site list changed" event
        web server sync → hears the event → re-renders the whole config → loads it into Caddy
```

Now the UI doesn't even know a web server exists. Even if I forget the notify call while building a new screen, the web server follows along by itself. It also fit nicely with the rule from [post 6](/en/blog/naru-06-caddy/): "the config is re-rendered as a whole every time."

## Decision 4. Values are checked only once, when they're created

Values like domains, service names, and ports only become their type by passing validation.

```
"Example.COM "  ── ParseDomainName ──▶  DomainName("example.com")
"exa mple"      ── ParseDomainName ──▶  error
```

The storage, deploy, and web server code take a `DomainName`, not a `string`. So there's no need to check "is this a valid domain?" again. The type already guarantees it. Before, if you entered something non-numeric in the port field, it quietly became 0. Now it's stopped the moment it comes in with "Port must be 1–65535."

## No DI container, no message queue

On the flip side, there are things I decided not to use.

DI containers, generic repositories, async message queues, inheritance hierarchies. All good tools, but I didn't use them.

For a program that's one server and one process, I judged the cost to outweigh the benefit. Considering how things went wrong in [post 3](/en/blog/naru-03-structure/) when I kept stacking patterns, leaving them out was the right call this time.

## Names say what they do

I named interfaces by **what they do** (`ImagePuller`, `PortChecker`), and implementations by **how they do it** (`ScryptHasher`, `SocketSender`). I don't use words like `Handler`, `Processor`, `Helper`, `Util`, `Info`, or `Data`. You can't tell what something does from those names alone.

## Tests keep the rules

Rules that live only in docs get forgotten fast. So I made tests that read the source code directly to check the rules. Break one and `go test` fails.

```
archtest:
    for each package except app:
        imports ⊆ {model, contract, standard library}     else fail
    for each interface:
        method count ≤ 5                                  else fail
    for each exported type in model, contract:
        is `TypeName` in the design doc?                  if not, fail
        does the name contain a banned word?              if so, fail
    SQL strings only in the store package
    code branching on kind names only in the kinds package
    UI doesn't use service secrets or password hashes
```

The design doc check was especially nice. When you create a new type, you also have to write a line in the doc for the test to pass.

```go
if !strings.Contains(text, "`"+ts.Name.Name+"`") {
	t.Errorf("%s.%s is not described in docs/design/v2-objects.md", ...)
}
```

There was one funny moment too. In the design doc I first called the five-worker bundle `KindHandlers`, but when moving it into code, `Handler` turned out to be a word I'd banned myself. The test caught it. So it became `KindTools`. The nice thing about tests is they don't go easy on the person who wrote them, either.

## Signatures before code

From this point on, I also changed the order I work in.

```
Design note   where it belongs / new interfaces as Go signatures / rules to keep / alternatives not chosen
   ↓ revise here until it makes sense (0 lines of code)
Tests         tests against the interfaces first, with fake implementations
   ↓
Implementation
   ↓
Check         structure tests pass + design doc updated
```

Finding out the shape is wrong after all the code is written makes fixing it painful. If you catch a mistake at the interface signature stage, you just erase it and you're done.

## 93 files changed, and nothing looked different

Since this work kept features the same and only changed the shape, the checks were aimed at "is it really identical?"

- All tests pass, including the structure tests
- The Caddy config before and after the move is identical down to the character
- When restarted with existing data, requests go to the same places
- All 3,657 requests sent during a webhook deployment came back 200

93 files changed, and on the surface nothing happened. For this kind of work, that's success.

## Next post

The next post is **Switching the production server**. Before replacing the server where v1 was actually running with v2, I built a fake production server to rehearse on, and ran v2 alongside as a shadow first. I'll also write about how many seconds the sites paused on the day I actually swapped it in.
