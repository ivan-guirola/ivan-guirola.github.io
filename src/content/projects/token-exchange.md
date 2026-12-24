---
title: Token exchange for AI agents
summary: An AI assistant hands a booking to another agent, which calls an airline API. Each hop exchanges the token for a narrower one with RFC 8693, with or without a record of who acts for whom.
category: oauth
tags: [OAuth 2.0, Token exchange, RFC 8693, AI agents, TypeScript]
date: 2026-12-24
demo: https://ivan-guirola.github.io/tools/token-exchange/
repo: https://github.com/ivan-guirola/ivan-guirola.github.io/tree/main/src/lib/exchange
featured: true
---

When an AI agent calls another agent, which in turn calls an API, each one needs a token. Passing the user's token along gives every agent everything the user allowed. OAuth 2.0 Token Exchange (RFC 8693) lets each agent swap the token it holds for a narrower one: the same user, a new audience and fewer scopes.

The tool runs the chain in the browser with real signed tokens, from Laura signing in to her assistant to the booking agent calling the airline. With delegation, every token records which agent is acting for Laura (act) and which agent may exchange it next (may_act). Without it, the tokens look as if Laura did everything herself.

Three attempts then show what each approach stops: the token used on another API, a request for more scopes than Laura gave, and a plugin that steals a token and tries to exchange it.
