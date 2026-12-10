---
title: "Hacker News Top 10 Dev News (Dec 2026): NSA Post-Quantum Advisory, Ladybird Alpha, Nginx RCE"
description: "The 10 dev stories with the highest Hacker News scores from 2026-11-10 to 12-10: NSA advisory, Ladybird alpha, 1Password incident, Nginx and Java4Shell flaws, and how to patch."
pubDate: 2026-12-10
tags: [hacker-news, dev-news, security, ai]
draft: false
---

If you run Nginx or OpenJDK, two stories from this month need a check today. Both are unauthenticated remote code execution bugs with a CVSS 4.0 score of 9.2. This post covers the 10 dev stories with the highest Hacker News (HN) scores over the last month (2026-11-10 to 12-10), as a ranking table plus a short summary of each.

> **3-line summary**
>
> - 5 of the 10 are security stories: the NSA advisory, the 1Password incident, the Nginx RCE, the Anthropic and OpenAI cryptography statement, and Java4Shell.
> - Two things to do now. Upgrade Nginx to 1.30.7 (stable) or 1.31.9 (mainline), and patch OpenJDK or block the bug with `-XX:-UseBASE64Intrinsics`.
> - The ranking uses **HN points, not page views.** Data was queried on 2026-12-10.

Here is how I picked them. I scanned the HN Algolia API for stories with more than 1,000 points in the period and chose 10 that matter to developers' work. The order is by points. I left out politics, business, and science, so this table is not the overall HN ranking. It is my pick of dev news, ordered by score.

## Ranking Table: The Top 2 Passed 2,000 Points

Points are HN votes, comments are HN comments, and the date is the HN posting date. The source is the [HN Algolia API](https://hn.algolia.com/api/v1/search?tags=story&numericFilters=points>1000,created_at_i>1794268800&hitsPerPage=100).

| Rank | Title | HN points | Comments | Posted |
|---|---|---|---|---|
| 1 | NSA advises immediate transition to post-quantum cryptography | 2,783 | 1,300 | 12-02 |
| 2 | Ladybird is now in alpha | 2,492 | 748 | 11-23 |
| 3 | Amazon Ergo open-weights model | 1,839 | 717 | 12-01 |
| 4 | 1Password security incident | 1,729 | 744 | 11-25 |
| 5 | Unauthenticated RCE in Nginx (HTTP/2) | 1,521 | 649 | 11-18 |
| 6 | In memoriam: Tim Peters (Python) | 1,446 | 208 | 11-11 |
| 7 | GPT-6.2 Astra and Sol | 1,348 | 869 | 11-17 |
| 8 | All AI-generated code should be Open Source | 1,293 | 674 | 11-15 |
| 9 | Joint statement from Anthropic and OpenAI on cryptography | 1,260 | 837 | 12-05 |
| 10 | Java4Shell (OpenJDK RCE) | 1,188 | 342 | 11-17 |

![A horizontal bar chart of the HN top 10. From the NSA advisory at 2,783 points in first place to Java4Shell at 1,188 in tenth, with security in blue, AI in orange, browser in green, and language in purple.](./hn-score-top10.png)

The blue bars, meaning security, make up half the chart. The next figure groups the 10 stories into four categories.

![An infographic grouping the top 10 into 5 security, 3 AI, 1 browser, and 1 language story. Each entry shows its rank and HN points.](./hn-categories.png)

## #1. The NSA Advisory Drew the Most Attention

The NSA advised an immediate move to post-quantum cryptography (PQC) on December 2, and it got 2,783 points and 1,300 comments on HN. The NSA page returned HTTP 403, so I could not read it. **Body not verified, title and metrics only.**

I did read another source that mentions the same advisory. The joint statement from Anthropic and OpenAI (#9) says the government referred to their findings in its December 2 announcement, and it supports the government's call to speed up the PQC move.

- HN: [2,783 points · 1,300 comments](https://news.ycombinator.com/item?id=50730738)
- Source: [NSA press release](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) (403, not verified)
- Related source I read: [Anthropic and OpenAI joint statement](https://www.anthropic.com/news/joint-statement-cryptography)

## #2. Ladybird Shipped an Alpha With Its Own Engine

Ladybird released its alpha on November 23. The engine is built from scratch, not a fork, and you can download it for macOS and Linux. The team says some sites won't load, it will crash sometimes, and it makes no security promises yet.

- It's a rolling channel, so you get automatic updates regularly.
- It supports WebDriver for automated testing and the Firefox DevTools protocol.
- If you build websites, they ask you to try yours and report what breaks.

- HN: [2,492 points · 748 comments](https://news.ycombinator.com/item?id=50614249)
- Source: [Ladybird is now in alpha](https://ladybird.org/posts/alpha/) (2026-11-23)

## #3. Amazon Ergo Is an Open-Weights Coding and Agent Model

Amazon released Ergo on December 1. It's a reasoning model aimed at software development and agent work, and Amazon describes it as an open-weights model. Every score below is a number Amazon published.

- It scores 74.2 on DeepSWE (pass@1), second in the table. Kimi K3.1 Pro is first at 77.9.
- On Amazon's own FMR-Bench AI SWE it scores 65.4. In the same table Opus 5.5 scores 85.3 and GPT-6 Astra scores 80.8.
- I could not confirm the license terms.

- HN: [1,839 points · 717 comments](https://news.ycombinator.com/item?id=50718402)
- Source: [Introducing Amazon Ergo](https://www.aboutamazon.com/amazon-ergo) (2026-12-01). I read only the intro and the benchmark tables near the top of the page.

## #4. 1Password Was Breached Through One Employee GitHub Account

According to 1Password, it began investigating on November 19 after signs that an employee's corporate GitHub account had been taken over. The attacker used it to reach source code and push malicious code to backend services, and downloaded account information such as names and email addresses for some customers. 1Password says vault data and vault keys were not affected.

![A timeline card for the 1Password incident. Investigation began November 19, public post November 25, customer notification completed December 1, plus the longer invitation and recovery codes.](./card-1password.png)

The last line of the card is the one to notice. Codes in invitation and recovery emails grew from 6 digits to 10 alphanumeric characters.

- On December 1 it finished notifying the affected customers.
- It promised a root cause analysis (RCA) once the investigation is complete.
- It tells users to treat unexpected invitation or recovery emails as phishing.

- HN: [1,729 points · 744 comments](https://news.ycombinator.com/item?id=50644817)
- Source: [1Password incident update](https://1password.com/blog/update-on-nov-2026-security-incident) (2026-11-25, updated 12-01)

## #5. Nginx Patched Two HTTP/2 RCE Bugs

On November 18, Wiz disclosed two unauthenticated remote code execution (RCE) vulnerabilities in Nginx. They are CVE-2026-123633 and CVE-2026-123007, both CVSS 4.0 9.2. Both need HTTP/2 enabled, and CVE-2026-123007 affects versions back to 1.9.5, released in 2015.

![A summary card for the Nginx HTTP/2 flaws. The fixed versions are 1.30.7 stable and 1.31.9 mainline, and if you can't upgrade yet, turn HTTP/2 off as a stopgap.](./card-nginx-patch.png)

- The fixed versions are 1.30.7 (stable) and 1.31.9 (mainline).
- If you can't upgrade right away, add `http2 off;` to the server block on 1.25.1 or later, and turn it back on after patching.
- Wiz says it reproduced CVE-2026-123007 on Nginx serving only static files.

- HN: [1,521 points · 649 comments](https://news.ycombinator.com/item?id=50547374)
- Source: [Wiz blog](https://www.wiz.io/blog/nginx-http2-rce-vulnerabilities) (2026-11-18)

## #6. A Memorial Post Remembered Python's Tim Peters

On November 11, Guido van Rossum told the Python forum that Tim Peters died earlier this year, on July 15. Tim Peters wrote the Zen of Python (PEP 20), which sums up Python's philosophy. In 2002 he created Timsort, a sorting algorithm for Python lists that Java and Android later adopted.

- The score is high, but with 208 comments it has the fewest comments in the top 10. I read that as more remembering than debating.
- The forum thread is full of memories from colleagues.

- HN: [1,446 points · 208 comments](https://news.ycombinator.com/item?id=50450488)
- Source: [In Memoriam: Tim Peters](https://discuss.python.org/t/in-memoriam-tim-peters-1952-2026/110028) (2026-11-11)

## #7. GPT-6.2 Came as Two Models, Astra and Sol

On November 17, OpenAI released GPT-6.2 Astra (the top model) and GPT-6.2 Sol (for everyday work). You can use them in ChatGPT Work and Codex, and the API model names are `gpt-6.2-astra` and `gpt-6.2-sol`. The performance numbers are OpenAI's own.

Here are the API prices OpenAI listed (per million tokens, in US dollars).

| Model | Input | Cached input | Output |
|---|---|---|---|
| GPT-6.2 Astra | 8 | 0.40 | 40 |
| GPT-6.2 Sol | 2 | 0.10 | 10 |

- Astra's input and output prices are 20% lower than GPT-6 Astra. Sol keeps GPT-6.1 Sol's prices.
- Because the models meet the "Critical" cybersecurity threshold, OpenAI added stronger safeguards for security-related requests, and says some legitimate vulnerability research may be restricted.

- HN: [1,348 points · 869 comments](https://news.ycombinator.com/item?id=50535230)
- Source: [Introducing GPT-6.2 Astra and Sol](https://openai.com/index/introducing-gpt-6-2-astra-sol/)

## #8. "AI Code Should Be Open Source" Started an Argument

Jakub Jankiewicz's blog post reached HN on November 15 and got 1,293 points and 674 comments. The author calls it a "hot take". It's an opinion, not a finding, so I only summarize the arguments.

- AI models trained on open source code and Stack Overflow posts without permission, so keeping the output closed is "license laundering", the author says.
- Code not written by a human should not be copyrightable, the post argues. Laws differ by country, so it proposes releasing such code under an open source license or CC0.
- It says this applies most to code where a human only wrote prompts, with no review or edits.

- HN: [1,293 points · 674 comments](https://news.ycombinator.com/item?id=50507303)
- Source: [All AI-generated code should be Open Source](https://jakub.jankiewicz.org/blog/ai-code-open-source/)

## #9. Anthropic and OpenAI Announced Cryptography Weaknesses Together

The two companies issued a joint statement on December 5. While testing unreleased models, each found weaknesses in some of the cryptography that protects the internet. They say the weaknesses are in the underlying math and have always existed. They say NIST's post-quantum standards are not affected and there's no immediate threat to the public.

- They reported it to the US government right away, and they are not publishing their methods or exact discovery timelines.
- They are moving their own systems' PQC migration up from several years out to the first half of 2027, with critical systems finishing earlier.
- They tell everyone to take the steps the NSA laid out. As I said under #1, I could not read the NSA advisory itself.

- HN: [1,260 points · 837 comments](https://news.ycombinator.com/item?id=50775641)
- Source: [Joint statement](https://www.anthropic.com/news/joint-statement-cryptography) (2026-12-05)

## #10. Java4Shell Is a Memory Bug in the Base64 Decoder

On November 17, Calif disclosed CVE-2026-114938 (CVSS 4.0 9.2) in OpenJDK's Base64 decoder. An optimized routine that uses x86-64 AVX-512 VBMI instructions miscalculates the `=` padding and writes past the end of an array. It affects OpenJDK 17.0.6 and later, and ARM64 is not affected.

- Calif says Codex found the bug in an hour, and the token cost was under $200.
- It says it reproduced remote code execution in Keycloak, Jira, Confluence, Jenkins, and others in their default configs.
- Patching is best. As a stopgap, use `-XX:-UseBASE64Intrinsics`, or `-XX:UseAVX=2` on x86-64 only.

- HN: [1,188 points · 342 comments](https://news.ycombinator.com/item?id=50538240)
- Source: [Java4Shell (Calif)](https://calif.io/java4shell/) (2026-11-17)

## This Month's Pattern: Security, AI, and Cryptography Formed One Thread

![A timeline of the HN posting dates of the top 10 items, from November 10 to December 10. Dot size follows HN points.](./hn-timeline.png)

The timeline shows vulnerabilities and model releases bunched in mid-November, followed by the cryptography stories in early December.

- In both disclosures (Java4Shell and Nginx), the researchers said they used AI. Wiz says it used AI to find long-standing memory-safety bugs.
- Three days after the NSA advisory on December 2 (#1), the two AI companies issued their cryptography statement (#9). Items #1 and #9 are one story.
- The browser (Ladybird) and the open-weights model (Ergo) were news from the "build it yourself, run it yourself" side.

## Wrapping Up: Three Things to Check This Week

This month's top 10 reacted less to new features than to "something you already use got broken". You can check these three today.

1. Run `nginx -v`. If you use HTTP/2, upgrade to 1.30.7 or 1.31.9. If you can't, work around it with `http2 off;`.
2. Check `java -version`. On x86-64 servers, patch or add `-XX:-UseBASE64Intrinsics`.
3. If you use 1Password, treat unexpected invitation or recovery emails as phishing.

There are limits. I could not read the #1 NSA advisory because its page won't open, and for Ergo I read only the top of the page. HN points measure attention, which isn't the same as importance.
