---
title: "Naru 2. Building HTTPS into a Reverse Proxy: Multi-Domain SAN, Wildcard, and Self-Signed Certificates"
description: "How I put multiple domains on one Let's Encrypt certificate, added wildcard and self-signed certificate support, and moved the admin UI itself behind the HTTPS proxy."
pubDate: 2026-07-29
tags: [naru, https, reverse-proxy]
---

Shelf (today's Naru) in its first week could only get **one certificate per domain**, with **only HTTP-01** for validation. So over three days I put multiple domains on one certificate. I also added wildcard and self-signed certificates and moved the admin UI itself behind the HTTPS proxy. But a lot of what I built then disappears later, when v2 switches its web server engine to Caddy.

In the [last post](/en/blog/naru-01-why/) I said I started out with "let's put deployment, logs, and monitoring on top of NPM." Once I actually got building, though, before putting anything on top I had to catch up with **what NPM already did**. The first thing I ran into was certificates.

## The certificate features weren't enough to replace NPM

- To serve `example.com` and `www.example.com`, I had to get two separate certificates.
- I couldn't get wildcard certificates like `*.example.com` at all. Let's Encrypt only issues wildcards through DNS-01 validation.
- On a home network with no domain, there was no way to use HTTPS.
- Per-host settings like "this site is HTTPS only" couldn't be chosen in the UI.

Each one is small, but put together, there was no way this could replace NPM. So I spent three days, July 27 to 29, on certificates. The commit title that day says it outright:

> feat: NPM-level SSL — SAN/wildcard certs, DNS-01, HSTS, self-signed, host SSL editor

## Multiple domains on one certificate

The original issuing function looked like `issue(domain, email)`, taking a single domain string. I changed it to take a bundle of options.

```ts
export interface IssueOptions {
  domains: string[] // First entry is the primary domain. May include *.example.com (requires DNS-01)
  email?: string
  challenge?: 'http' | 'dns'
  dnsProvider?: 'cloudflare'
  dnsToken?: string
}
```

The first domain becomes the primary name, and the rest go into the same certificate as SANs (Subject Alternative Names). I kept the rules as simple as possible. If the list has even one wildcard, it's automatically DNS-01, and choosing HTTP-01 in that case gets rejected.

DNS-01 means creating and then deleting an `_acme-challenge` TXT record in DNS yourself, so you need an API token from the DNS provider. I only hooked up Cloudflare. If I got greedy about other providers, I felt it would never end.

That token worried me a bit. It has to be stored in the DB since it's needed again when auto-renewing the certificate, but it must not leak out through the UI or API responses. So responses strip the token and only return a "has a token" (`has_dns_token`) flag. I also wrote "never expose in API responses" in the migration file.

## Wildcards meant the proxy had to change too

Once one certificate covers several names, the proxy has to find "which certificate do I give this connection?" differently. When an HTTPS connection comes in, the browser says which domain it wants via SNI, and that's what picks the certificate.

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

For a request to `blog.example.com`, it first looks up that exact name, and if there's nothing, it looks for `*.example.com`. Exact match first, wildcard second. Written out it's nothing special, but if you flip this order, a certificate you deliberately got separately gets ignored.

## Self-signed when there's no domain

For cases with no domain, like a server used only at home, I made it possible to create self-signed certificates too. Give it a name and it uses `openssl` to make a 10-year certificate covering both `name` and `*.name`. Because of this I also added `openssl` to the Docker image.

The browser will warn "Not secure," but at least the traffic is encrypted.

## SSL settings chosen per host

Like NPM's SSL tab, I made three things selectable per host.

- Use SSL
- Redirect HTTP to HTTPS (301)
- HSTS (and whether to include subdomains)

HSTS is a header that tells the browser, "From now on, only come to this site over HTTPS." Once sent, the browser remembers it and it's a pain to undo, so it's only added when the site is actually being served over HTTPS and it's turned on for that host.

```
Strict-Transport-Security: max-age=63072000; includeSubDomains
```

I split the certificate dialog into three tabs: Let's Encrypt / Self-signed / Upload your own.

## I made the admin UI register itself behind the proxy

Once I got this far, things got a little funny. All the apps were going out nicely over HTTPS on 80/443, but the Shelf UI that manages them had to be reached by opening a separate port, `:81`. Over HTTP, no less.

So the same day I added `ADMIN_DOMAIN`. If you put a domain in that environment variable, Shelf registers its own admin UI as a proxy host when it starts up.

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

The target is always `127.0.0.1` because the proxy and the admin UI live in the same process. With this, the admin UI gets a certificate and opens over HTTPS just like the apps, and `:81` no longer needs to be open to the outside. This idea, "put the admin UI behind the proxy as just another service," carries all the way through to today's Naru.

## I wrote 26 tests first and checked by hand too

Around this time I built proper tests for the first time. With no new library, just the test runner built into Node, I first wrote 26 unit and integration tests, and added the features above while making them pass.

I also checked things by hand, one by one.

- Whether a self-signed certificate is issued and HTTPS responds, and whether the handshake works for both the exact name and the wildcard
- Whether the HSTS header is added, whether HTTP gets a 301 redirect, and whether the token is stripped from API responses
- Whether the admin UI registers itself right on startup, and whether login works through the proxy over both HTTP and HTTPS

## Locking up before going to the production server

Right before putting it on the production server, I did one round of locking up in a commit called "pre-production hardening pass."

- Block an IP for 15 minutes after 5 failed logins
- Add `Secure` to the session cookie if logged in over HTTPS
- Remove the global CORS setting, since the admin UI and API are only used from the same origin
- Limit request bodies to 1MB on the webhook server that's exposed to the outside
- Validate the repository URL, branch, and image name used for deployment

I also wrote this, along with recommended settings for running it, in the README.

## A lot of what I built in those three days was gone in v2

To be honest, a lot of what I built in those three days disappears later. In v2, when I switched the web server engine to Caddy, Caddy took over issuing certificates on its own, and things like uploaded certificates, self-signed certificates, and DNS-01 went onto the "not carried over from v1" list. I also decided not to have per-host HTTPS/HSTS options in v2.

Still, it mattered that I learned firsthand that "NPM was doing a lot more than I thought." Once I knew how many choices there are in even a single certificate, when I later looked at Caddy I could see right away how much it takes off your hands.

## Next post

As features grew, I also reworked the shape of the code quite a bit. The next post is about **structural experiments**: leaving not a single comment, the Strategy, Adapter, and Composite patterns, Page classes and a runtime element builder, and enforcing specs with tests. I'll also talk about the parts that, looking back, went a bit too far.
