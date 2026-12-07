---
title: "Local LLMs: How to Measure Whether They're Good Enough, With 20 to 50 of Your Own Tasks"
description: "Split the local LLM 'good enough' debate into speed, concurrency and control, then compare pass rates against a hosted model using 20 to 50 of your own tasks."
pubDate: 2026-12-07
tags: [local-llm, ai-agents, evaluation, hacker-news]
draft: false
---

An [essay](https://www.potluria.com/blog/local-models-are-good-enough-now) arguing that local models are good enough now hit the Hacker News front page on December 6. When I read it, the thread had [496 points and 400-plus comments](https://news.ycombinator.com/item?id=50783316). The same day, [GitHub Trending](https://github.com/trending) listed several local inference engines: Strata, omlx, basalt and unsloth.

The comments split in two, as they usually do: "already good enough" and "not even close." This post doesn't pick a side. It lays out a way to measure whether local models are good enough for your own work. When you finish reading, you'll have an experiment you can start today.

Here's what I should say up front. I didn't run any models while writing this. Every number below comes from a source, and none of them is something I measured. The original essay page wouldn't open with my tools (I confirmed its title and address from the HN item). So what I say about the essay comes from a [summary on DEV Community](https://dev.to/korayyalcin/good-enough-is-the-most-interesting-benchmark-in-ai-right-now-3m23), and you should read it with that in mind.

## What I chose and what I didn't

There are three options. This post picks the third.

| Option | What you get | What you lose |
|---|---|---|
| All local | Control, a pinned model version | Speed, parallel runs |
| All hosted | Speed, parallel sessions | You follow price and policy changes |
| Partly local | Easy work stays local, hard work goes hosted | You maintain one router |

I don't pick "the cloud is over" or "local is a toy." Neither claim comes from someone who measured it on their own tasks.

## Decision 1. Split "good enough" into four criteria

The debate goes in circles because people use one yardstick for "good enough." The DEV summary splits it into four. I found the split useful and kept it as is.

- Performance on your tasks: the only criterion that changes directly when the model changes
- Tolerable latency: depends on hardware, quantization, context length and how you work
- Concurrency: how many agent sessions you run at once
- Control: privacy, where your data lives, price changes, pinning a model version

Alec Potluri, who wrote the essay, argues more about concurrency and control than about raw performance. According to the summary, he cancelled his hosted coding subscription after Qwen3.8-27B came out. His conditions were that a quantized model fits on a 24GB graphics card, that it accepts image input, and that it holds more than 200K tokens of context with an 8-bit KV cache. He also argued that one GPU can't run twelve agent sessions at once, so you need a scheduler that lines the jobs up and gives each one the GPU in turn.

The pushback in the comments was specific too. One person asked whether a 24GB card is really cheap. Another said token speed was "quietly glossed over." One comment put the floor for productivity at around 100 tokens per second. The top comment pointed out that the author's experience isn't typical. It judged Qwen3.8 27B to trade places with Haiku-class models on average, and it advised putting $10 into OpenRouter and trying your own tasks before spending big on hardware. Hardware requirements differ too. The same summary says Thinking Machines' Inkling 2 Mini has a checkpoint of about 20GB, and its model card recommends 32GB or more of VRAM. That's higher than Potluri's 24GB line.

## Decision 2. Measure the pass rate on 20 to 50 of your own tasks

The most convincing comment said, roughly, this: build your own evals or integration tests and see whether your harness and model pass them consistently. Only then does "good enough" mean anything. It turns a feeling into a test.

You need this advice because hosted models aren't perfect either. In Stack Overflow's [2025 developer survey](https://survey.stackoverflow.co/2025/ai), more respondents distrusted the accuracy of AI tool output (46%) than trusted it (33%). The top frustration, at 66%, was AI answers that are "almost right, but not quite." The second, at 45%, was that debugging AI-generated code takes more time. Without a pass criterion, you hit the same problem with local and hosted models alike.

The task list can be this simple. The snippet below only shows the format, and the values aren't real measurements.

```yaml
- id: fix-retry-bound
  prompt: "retry.ts의 재시도를 3회로 제한하고 테스트를 고쳐라"
  check: "npm test -- retry"   # 종료 코드 0이면 통과
- id: rename-config-key
  prompt: "config의 timeout_ms를 timeoutMs로 바꿔라"
  check: "npm run lint && npm test"
```

A command, not a person, has to decide whether each item passes. If the criterion is "it looked fine when I read it," you're back to arguing over taste.

## Decision 3. Run the same tasks on both sides and write down pass rate and time

The steps look like this. I shortened the order the summary suggests.

1. Pick 20 to 50 of your real tasks and attach a pass command to each.
2. Pick one small MoE (mixture of experts) model that fits your hardware. Check its specs on the official model card, not in a forum post. One candidate the summary mentions is Qwen4-35B-A3B.
3. Run the same tasks on the hosted model you use now and on the local model, and write down the pass rate and the time taken.
4. Send the tasks the local model passed to the local model, and leave the rest alone.

The model names are examples, not recommendations. I haven't run any of these models.

## Decision 4. Put in a router that sends only the easy work to local

This step moves the result of Decision 3 into code. Put a router in front of your requests and send the task types that passed to the local model. Tasks it couldn't solve go up to the hosted model.

This setup has two upsides. If the local GPU is busy or the model gets it wrong, you still have a way back to hosted. And you build a record of which tasks local already handles. It also works as insurance for the day a subscription disappears or API prices become a burden. Potluri describes local inference as that kind of insurance too.

## What I confirmed and what I didn't

What I confirmed:

- The December 6 essay reached the Hacker News front page, and when I checked on December 7 it had [496 points and 400-plus comments](https://news.ycombinator.com/item?id=50783316). I read the comment reactions quoted above on that item page.
- GitHub Trending listed several local inference repositories the same day.
- I read the Stack Overflow 2025 survey figures directly on the [official results page](https://survey.stackoverflow.co/2025/ai): 46% distrust and 33% trust, 66% for the top frustration and 45% for the second.

What I couldn't confirm:

- The sentences of the original essay. I read it through the DEV summary.
- Which model scores how much on which task. I didn't measure model performance, and I didn't cite vendor benchmarks.
- Discussion in Korean communities such as GeekNews. I saw titles in search results, but the pages wouldn't open, so I left them out.

## The cost of this approach

Building the task list takes time. Tasks whose pass criterion can't be written as a command, such as design advice or writing, are hard to measure this way. A sample of 20 to 50 is also small, so a pass-rate gap within a few percentage points isn't reliable. And you have to rerun it every time a model changes.

Still, the biggest gain is that you can turn "is it good enough?" from an opinion into a number. If you have the same question, start by writing down 10 tasks and their pass commands. Choosing the model can wait until after that.
