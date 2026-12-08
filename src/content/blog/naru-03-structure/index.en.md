---
title: "Naru 3. Comment-Free Code and Tests That Enforce Docs: A Refactoring Experiment Retrospective"
description: "Zero comments, naming design patterns, an HTML builder, and tests that break when docs and code drift apart. What stuck and what went too far when I tried to clean up my code structure."
pubDate: 2026-08-17T10:00:00+09:00
tags: [naru, refactoring, architecture]
---

As features piled up and the code grew, from late July to August 17 I had more commits changing the **shape of the code** than adding features. Experiments like zero comments, pattern names, and an HTML builder I let go of later, when I rebuilt it in Go. What stayed, and is still at the center of how I build Naru, is **tests that break when docs and code drift apart**.

My hands were itching when I started these experiments, so some worked out, and some look a bit excessive now.

## Readable through method names instead of comments

It started with comments. The deploy pipeline code had a row of numbered comments like "Step 1: fetch the repository", "Step 2: record the commit". Looking at them, I thought: if something needs a comment to explain it, why not just pull that part out into a function and give it a name?

So I pulled each step out into a method.

```ts
private async buildFromGit(project, deploymentId, journal, rollbackCommit?) {
  const repoDir = join(this.reposDir, project.name)
  await this.syncRepository(project, repoDir, journal, rollbackCommit)
  await this.recordCommit(deploymentId, repoDir)
  this.ensureDockerfile(repoDir)
  await this.buildImage(project, repoDir, journal)
}
```

It reads in order without any comments. I also split the proxy's long request handler into `serveAcmeChallenge`, `rejectUnknownHost`, `redirectToHttps`, and `forward`, and put what each test checks into the test's name. That brought the whole of `core/` down to zero comments. I wrote it down as a rule too.

> Write code that reads without comments — if it needs explaining, extract a method and give it a name

## Splitting SslManager into Strategy and Adapter

Next up was the certificate code. After piling certificate features in during the [last post](/en/blog/naru-02-proxy-https/), a single `SslManager` had grown to 286 lines. ACME, self-signed, manual upload, renewal, and Cloudflare API calls were all in one class.

I split it up by what each part does.

```
issuers/
├── types.ts              CertificateIssuer contract
├── certificate-store.ts  paths, file writes, expiry dates
├── lets-encrypt.ts       ACME + challenges
├── self-signed.ts        openssl
└── manual-upload.ts      PEM validation
dns/
└── cloudflare.ts         DnsProvider adapter
```

In the docs, I wrote down the issuing methods as **Strategy** and the DNS providers as **Adapter**. A new issuing method means adding one class. A new DNS provider means one class in this folder. While I was at it, I also added validation for the PEM format of manually uploaded certificates, so uploading a weird file returns a 400 instead of a 500.

I touched the controllers too. `ProxyController` was taking 7 separate components and `DeployController` 6. I changed them to take a single system that owns those components, and both dropped to 2. The code now reads like `this.proxy.hosts`, so you can see right away whose component it is. I liked that.

## An HTML builder so escaping can't be forgotten

On the UI side, there were 12 functions returning HTML strings. Looking closer, there was a fair amount of duplication. The form styles were defined 4 times under different names, and the HTML escape function was defined 3 times with different implementations.

So I turned every page into a class that extends `Page`, and unified how they're called.

```ts
new HostsPage(props).render()
```

Then I built an **element builder**. Instead of concatenating strings, you compose tags as functions, and text and attribute values are escaped by default. Only trusted markup gets wrapped in `raw()` and inserted as-is. The idea was to make it impossible to forget escaping in the first place. I wrote this one down as **Composite**.

```ts
el.div({ class: 'sub' }, this.subtitle)
```

While I was at it, I also got rid of the per-page browser JavaScript. Pages only **declare intent**, like "clicking this button calls this API", and a single file, `ui/runtime.ts`, handles the actual behavior. The 161 lines of script that only the deploy page had disappeared at this point.

## Routes just return values

All 28 API routes were wrapping responses in `c.json({ ok: true, data })` and repeating `if … return` for every error. I gathered this into one place too. Handlers just return values, and on failure they throw `notFound()`, `invalid()`, or `conflict()`.

```ts
this.get('/hosts/:id', (req) => this.host(req.id))

this.patch('/hosts/:id', (req) => {
  const patch = fields<ProxyHost>(req.body, HOST_FIELDS)
  if (!Object.keys(patch).length) invalid('No fields to update')
  return this.applied(this.proxy.hosts.update(req.id, patch) ?? notFound('Host'))
})
```

Which error maps to which status code is decided in just one place. The proxy controller went from 227 lines to 178, and the deploy controller from 245 to 192.

## Making tests break when docs and code drift apart

That same day, connection problems blew up on the production server a few times. I'll go into detail in the [next post](/en/blog/naru-04-self-deploy/), but after fixing them I left this diagnosis in a commit.

> the recent production failures (...) were all gaps in undefined responsibility rather than coding mistakes.

In other words, the problems weren't from writing bad code, but from **nobody being assigned to that job**. So I made four documents.

- **SPEC**: the feature list. For each feature I wrote a status marker and even "what it won't do".
- **OBJECTS**: one sentence of responsibility per class.
- **HISTORY**: changes of direction and failures on the production server.
- **PROCESS**: the steps for adding a feature.

```
F-number in SPEC → owner in OBJECTS → implement → verify with the result → status ✅
```

Docs alone drift from the code quickly, so I also made `architecture.test.ts`, which fails when they drift. It has 8 checks, like: systems don't import each other directly, SQL is only written inside `db/`, and no class exists that isn't in OBJECTS. The very first time I ran this test, it caught 6 classes and 7 events missing from OBJECTS. The docs were already out of sync on the day I wrote them.

## Looking back, it went a bit too far

These experiments came at a cost.

The day I added the element builder, the proxy and deploy pages showed HTML tags as literal text. You know, where `<div>` shows up on screen as `<div>`. Those two pages were still building HTML as strings and passing them to the builder, and the builder escaped them a second time.

What hurt more was that I'd written "all 9 pages 200" in that commit. All nine pages returned 200, so I figured it was fine. I wrote the cause in HISTORY like this.

> Checked only for HTTP 200 and **did not check the content**

As a quick fix I added an exception class to block it, then deleted that class again the same day when I moved both pages fully onto the builder. Looking back, I was changing the structure faster than I was verifying it.

Later, when I rebuilt it in Go, I revisited these experiments one by one.

| What I tried then | In v2 |
|---|---|
| Zero comments | Comments came back. Caddy rules are numbered, and code comments point to those numbers |
| Element builder | Go's `html/template` handles it. The language does the escaping for you |
| Browser runtime JS | Carried over as-is |
| `{ok, data}` responses and error codes | As-is |
| SPEC/OBJECTS docs and architecture tests | Adapted for v2 and carried over; the tests were rewritten in Go |
| Pattern names | Instead of pattern names, things are named by what they do (`ImagePuller`, `PortChecker`) |

To sum up: where the language or tools could do the job (like escaping), I let go of the contraptions I'd built myself. What I kept was **making tests break when docs and code drift apart**. That's still at the center of how I build Naru today.

## Next post

The problems I mentioned as "blowing up on the production server the same day" are the topic of the next post: **a tool that deploys itself**. Having Shelf redeploy itself via a webhook, letting the proxy reach apps over a shared Docker network, and attaching already-running app containers to that network on startup. It was also the day I first tackled head-on the "just one network bridge" problem I grumbled about in [post 1](/en/blog/naru-01-why/).
