---
title: "Naru 14. A Docker Admin UI Without JavaScript: What I Built Instead of Portainer, and Its Design"
description: "A container admin UI built from only the Portainer features I actually used. It runs on forms and a checkbox menu with no JS, plus how the theme is sent down without a dark mode flash, and the design decisions."
pubDate: 2026-11-27T18:00:00+09:00
tags: [naru, design, css, html]
---

Naru's admin UI has **no JavaScript.** Even so, you can select several containers and restart them at once. Opening it in dark mode doesn't flash, and on narrow screens you can open and close the menu. The trick is a table that's one form, a theme the server writes from the start, and a checkbox menu.

The server renders HTML, and everything works through forms and links only. The CSP in the response headers is locked to `default-src 'self'`. Most of the decisions in this post came from that premise.

The day I finished the Compose work from the [last post](/en/blog/naru-13-compose-data/), I built a screen showing every container on this server, made the other screens match it, and finally settled on a design of Naru's own. Of the eight decisions, the first three are about the container screen and the last five are about the design. This is the last post in the series.

## Decision 1. Only what I actually used in Portainer

Until then, Naru only showed the services it had started itself. But the server also runs containers started by hand and other compose groups.

So I brought over only **what I actually used** in Portainer. Viewing; restart, stop, and start; logs; cleaning up images and volumes. I also wrote down clearly what I decided not to include.

```
Not included:
    shell inside a container (terminal)   ← if the admin UI is breached, the server shell is wide open
    bulk cleanup (prune)                  ← can't be undone
    creating containers from the UI
```

Everything the screen can do is gathered into one interface, and the protection rules are enforced there too.

```go
// Container screen. Every container on this server. Protection rules are enforced here:
// containers of Naru itself, the web server, and Naru services → ErrProtected; removing a running one → ErrRunning.
type ContainerBoard interface {
	List(ctx) ([]model.ContainerGroup, error)            // by compose group, sorted by name
	Detail(ctx, name, query string) (model.ContainerView, error)
	Act(ctx, name string, a model.ContainerAction) error
	ActProject(ctx, project string, a model.ContainerAction) error // leaves finished one-off containers alone
}
```

```
Naru itself, web server          → can't be touched anywhere
Containers of Naru services      → points you to the service screen
                                   (stopping it here would conflict with the service's stopped flag and deployment history)
Everything else                  → can be managed. No forced removal
```

## Decision 2. The whole table is one form

The list is a table per compose group. At the top there's a summary of running, stopped, failed health checks, and CPU/memory, and clicking one filters by that state. Search and filters live in the URL (`?q=`, `?state=`). So the same screen comes back when you refresh or send someone the link.

Selecting several containers and restarting them at once also works without JavaScript. The trick is simple. Make **the whole table one form**, put a checkbox on each row, and have each button send a different value.

```html
<form method="post" action="/containers">
  <button name="action" value="restart">Restart</button>
  <button name="action" value="stop">Stop</button>
  ...
  <td><input type="checkbox" name="c" value="{{.Name}}"></td>
  ...
  <button formaction="/containers/projects/{{.Project}}/stop">Stop group</button>
</form>
<form id="find" method="get" action="/containers">...</form>
```

There were two snags.

- The buttons on a group row need to go to a different URL. I handled that with `formaction`, changing the URL per button.
- The search box appears above the table, but it needs to go as a GET. And you can't put a form inside a form. So I put the search form separately outside the table and gave the input `form="find"` so it belongs to that form.

Protected containers show a lock instead of a checkbox. Even if one somehow gets selected and sent, it's skipped, and you're told it was skipped.

## Decision 3. Removing several shows you one more time

When you select some and press [Remove], they aren't removed right away. You go to a **confirmation screen**.

```go
// Removes several containers. Draws the confirmation screen (Plan) first, then removes. Protected ones are skipped.
type RemovalBoard interface {
	Plan(ctx, names []string) ([]model.RemovalRow, error)
	Remove(ctx, names []string, o model.RemoveOptions) (model.RemovalResult, error)
}
```

```
Plan:   for each selected → remove / skip (Naru, web server, service) / running now
        [ ] Stop and remove          ← off by default
        [ ] Unnamed volumes too      ← off by default
        Type "remove"                ← must be typed to run

Remove: running ones → only if "Stop and remove" was chosen: stop, then remove the normal way
        unnamed volumes → removed too only if chosen
        named volumes → Docker doesn't remove them either. They stay
```

Whether you remove one or several, I made you type the name or a word again. It's a hassle, but a container removed by a slip of the hand can't be brought back.

Networks were built with the same thinking.

```go
// Network screen, and attach/detach in container detail. Protection rules are enforced here:
// the default networks aren't managed, the app network isn't removed, and networks of Naru itself, the web server, and Naru services aren't touched.
type NetworkBoard interface {
	List(ctx) ([]model.NetworkRow, error)
	Create(ctx, name model.NetworkName, internal bool) error
	Remove(ctx, name string) error
	Attach(ctx, container string, network model.NetworkName, alias string) error
	Detach(ctx, container, network string) error
}
```

Removal isn't forced here either. If containers are attached, Docker refuses, and Naru shows that refusal as is.

In the lab, I selected the web server and a container with volumes together and removed them. On the confirmation screen the web server showed as "skipped," and it was still there after the removal. The container and its anonymous volume were gone, and the named volume remained. When I created an internal-only network and attached a container with the alias `api`, another container on the same network could reach it at `api`.

## The other screens use the container screen's tables and badges

I used the container screen's tables, badges, and summary row on the other screens too. Home became a dashboard with a summary row and a services table, and service detail got fixed tabs (Status, Deployments, Domains, Compose, Web server, Settings, Logs). I also made every screen the same width. That way the top doesn't jump around as you move between menus.

## Decision 4. Not looking like an admin UI you've seen somewhere

Once the shapes matched, something else bothered me. It looked like "an admin UI I've seen a hundred times." Purple accents, a gradient logo, identical rounded cards with identical shadows. So I redid the design. I set the order like this.

```
pick from the theme → plan colors and sizes as tokens → compare each against common defaults one by one → build → critique myself
```

The theme came from the name. **Naru, the place where boats come in** (나루 is Korean for a ferry landing). A harbor control room where one person docks, launches, and watches over the apps and containers on a server.

| What I chose | What I avoided instead |
|---|---|
| Fog gray background, harbor navy text, one sea-colored accent | Purple accents, gradient logo |
| Navy sidebar, a Korean name tag "나루", a wave waterline | Only this one thing is memorable; everything else stays quiet |
| No shadows, 1px lines dividing surfaces, corners 6px for controls and 10px for surfaces | Identical rounded cards with identical shadows |
| Summary as a one-line gauge, status as dot + text, alerts with a left status bar | Many cards, filled pill badges |
| Dropped the arrows at the end of links and buttons, and headings joined with `·` | Template feel |

The tokens are gathered in CSS variables.

```css
:root {
  --bg: #f3f5f6;      /* fog gray */
  --text: #142430;    /* harbor navy */
  --accent: #1d6f8e;  /* sea color */
  --shadow: none;
}
```

## Decision 5. The server writes the theme from the start

There are three themes: auto (system setting), light, and dark. Usually you'd read the saved value with JavaScript and switch, but then the page flashes light and then dark the moment it opens. Naru has no JavaScript, so I went another way.

```
chosen value → naru_theme cookie
when a request comes in:
    cookie present → the server writes it from the start, like <html data-theme="dark">
    no cookie      → no attribute → CSS follows the system setting
```

```css
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { --bg: #0c171f; /* ... */ }
}
:root[data-theme="dark"] { --bg: #0c171f; /* ... */ }
```

The dark values are written identically in two places. With CSS alone, the inside and outside of a media query can't share the same rule. It's a bit wasteful, but I chose the side without the flash.

## Decision 6. The mobile menu is a checkbox

On narrow screens the sidebar hides, and a bar with a menu button appears at the top. Opening and closing it is done with a hidden checkbox and a `<label>`.

```html
<input type="checkbox" id="nav-open" class="nav-open">
<header class="mtop"><label for="nav-open" class="mtop-menu"><svg>...</svg></label></header>
<aside class="side">...</aside>
```

```css
.nav-open:checked ~ .side { transform: none; }
.nav-open:checked ~ .side-scrim { display: block; }
```

When the checkbox gets keyboard focus, the menu button shows an outline, and with the reduced motion setting, the slide effect is turned off.

## Decision 7. Tests block inline styles

Because the CSP is `default-src 'self'`, the browser ignores `style="..."` attributes in HTML. The scary part is that the screen just breaks quietly, **with no error**. So I'd already had a test that fails if a template contains even one `style=`.

```go
if strings.Contains(string(body), "style=") {
	t.Errorf("%s has an inline style attribute — CSP blocks it; use a class", e.Name())
}
```

During a big UI change like this one, the test earned its keep. Every time I wanted to drop in a quick `style=` and move on, it stopped me, and thanks to that every bit of styling ended up in classes. The "tests keep the rules" idea from [post 8](/en/blog/naru-08-objects/) worked for the UI too.

## Decision 8. Serving the font myself

For the font, I bundled the Pretendard 1.3.9 variable font (SIL OFL 1.1, about 2MB) inside Naru along with its license file. Loading it from an outside CDN would mean opening the CSP to that address too. Serving it myself lets me keep `default-src 'self'` as is. While it loads, the system font is shown (`font-display: swap`).

## What's left: port checks and picking a container per service

Here's the next work still in the design doc.

- Checking open ports, setting which IPs can reach the admin UI, a block list. I'm still not going to edit server firewall rules directly from the UI.
- For Compose services, logs, CPU, memory, and restart detection currently use the first domain target container as the representative. Picking one per service is for later.

## Wrapping up

Shelf started in July as a module framework, became a container deployment tool, and was rebuilt in Go to become Naru. At first I just thought I'd bolt some logs onto Nginx Proxy Manager, and now it handles receiving, starting, and watching over the apps on my server.

Looking back, what I learned the most from was **the things I decided not to do**. I piled up patterns until they caused trouble and then tore them out, I deleted an install method that was four days old, and I never added editing the firewall from the UI, a shell, or prune. I think deciding what to leave out to keep the server safe took more time than adding any one more feature. If you're building a similar tool, write down what you won't add, and why, before you write the feature list.

This is where the series ends. Thank you for reading.
