---
title: "코딩 에이전트 주간 뉴스 12/6: 권한 우회 공격과 PR 자동 승인, VS Code 1.148"
description: "11/28~12/6 주간 코딩 에이전트 소식입니다. deny 규칙이 지워질 수 있다는 권한 우회 보도, Claude Ship, VS Code 1.148, Vercel MCP, Copilot 과금 변경을 정리했습니다."
pubDate: 2026-12-06
tags: [weekly-news, coding-agent, mcp, security]
draft: true
---

**한 줄 요약**: 에이전트가 PR을 승인하고 세션을 오래 돌리는 쪽으로 도구가 움직였습니다. 그만큼 권한 규칙을 어디에 고정할지가 중요해졌습니다.

11/28~12/6 주간에 읽은 소식 여섯 건입니다. 대부분 출처가 한 곳이라 "보도에 따르면"으로 씁니다. 일부는 발표일이 11/28 이전이고, 원문을 읽지 못한 곳은 그렇게 적었습니다.

## 권한 우회 공격은 deny 규칙을 노린다

보도에 따르면 11/24~26에 코딩 에이전트 권한 우회 공격이 정리됐습니다. 권한 프롬프트 응답이나 컨텍스트 압축이 deny 규칙을 지울 수 있고, 모델이 쓴 요약이 사용자 입력처럼 취급될 수 있다고 합니다. 완화책은 필수 deny 규칙을 managed 설정에 고정하는 것입니다. 기사가 인용한 CSA 노트와 논문은 읽지 못했습니다. ([출처](https://aiagentstore.ai/ai-agent-news/topic/coding/2026-12-01))

## Claude Ship은 관찰 모드부터 돌리라고 권한다

Anthropic이 11/23에 Code Review(GA)에 PR Steward와 Claude Approvals(둘 다 베타)를 묶었다고 합니다. GitHub PR을 리뷰하고 고치고, 정책이 허용하면 승인까지 합니다. 자동 승인 전에 관찰 모드로 먼저 돌리라는 권고가 실용적입니다. ([출처](https://aiagentstore.ai/ai-agent-news/topic/coding/2026-12-01))

## VS Code 1.148은 에이전트 세션 환경을 다듬었다

11/25 릴리스에서 에이전트 세션용 Dev Container 생성, keepAwakeWhileWorking(프리뷰), Agent Host Protocol 1.1.0이 나왔습니다. ([출처](https://aiagentstore.ai/ai-agent-news/topic/coding/2026-12-01))

## Vercel MCP에 AI Gateway 도구 네 개가 붙었다

changelog(12/2)를 다룬 기사에 따르면 텍스트, 이미지, 결정, 추출 도구가 추가됐습니다. 별도 API 키 없이 기존 Vercel MCP 로그인을 쓰고, 비용은 팀의 AI Gateway 크레딧에서 나갑니다. 설치는 `npx -y add-mcp https://mcp.vercel.com -g`입니다. changelog 원문은 읽지 못했습니다. ([출처](https://appdevelopermagazine.com/vercel-mcp-adds-ai-gateway-models-for-coding-agents/))

## Copilot 코드리뷰는 12/30부터 과금 방식이 바뀐다

과금 방식을 고르지 않은 조직은 12/30부터 저장소를 가진 조직에 과금됩니다. 조직을 운영한다면 그 전에 설정을 확인하세요. ([출처](https://aiagentstore.ai/ai-agent-news/topic/coding/2026-12-01))

## OpenHands는 셀프호스팅과 연동을 쉽게 했다

Agent Canvas, Agent Server가 나오고 Software Agent SDK가 갱신되어 셀프호스팅과 MCP·ACP 연동이 쉬워졌다고 합니다. 세부는 확인하지 못했습니다.

## 트렌딩 저장소 스타 수는 참고용이다

agents-radar 자동 리포트(12/5, 12/6) 기준입니다: affaan-m/ECC 약 317K, NousResearch/hermes-agent 약 268.6K, browser-use 약 122.8K, claude-mem 약 121.8K, mem0 약 70.1K. 두 리포트([#1252](https://github.com/kouweizhu/agents-radar/issues/1252), [#4608](https://github.com/duanyytop/agents-radar/issues/4608))는 같은 봇이 만들어 독립 출처가 아니고, 일부 숫자는 한 곳에만 있습니다.

## 다음 주에 확인할 것

Junie CLI MCP 승인, OpenAI mcpfs, AWS 팀 공유 에이전트, 가짜 스킬을 이용한 토큰 탈취는 원문을 읽지 못해 뺐습니다. 이번 주 할 일은 하나입니다. deny 규칙이 세션 설정에만 있다면 managed 설정으로 옮길 수 있는지 확인해 보세요.
