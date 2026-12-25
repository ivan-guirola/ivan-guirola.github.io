---
title: Shared Signals and CAEP
summary: Laura is signed in to four apps when something goes wrong. See how long each app keeps her signed in with and without Shared Signals, and the CAEP and RISC events it sends.
category: tools
tags: [Shared Signals, CAEP, RISC, Security Event Tokens, TypeScript]
date: 2026-12-25
demo: https://ivan-guirola.github.io/tools/shared-signals/
repo: https://github.com/ivan-guirola/ivan-guirola.github.io/tree/main/src/lib/signals
featured: true
---

When something goes wrong with an account, the identity provider usually finds out first. The apps the person is signed in to do not, and each one keeps them signed in until its own session runs out, often hours later.

With the OpenID Shared Signals Framework, the identity provider sends a signed Security Event Token (RFC 8417) to every app that set up a stream, by push (RFC 8935) or poll (RFC 8936), and the app can end the session straight away.

- **Four situations**: a stolen session, a phished password, a laptop that stops being compliant and an employee who leaves, with the CAEP or RISC event each one produces.
- **A timeline per app**: how long each of four apps keeps Laura signed in, with signals on and off, for an app that receives by push, one that polls and two that do not listen.
- **The event itself**: the decoded SET, the push and poll calls, the app's stream and every check the app runs before acting.
- **Three attempts to abuse it**: a forged event, a replayed one and an event meant for another app.

SSF 1.0, CAEP 1.0 and RISC 1.0 have been OpenID Final Specifications since September 2025. The events are signed in the browser with WebCrypto, and the logic is covered by automated tests.
