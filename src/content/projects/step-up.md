---
title: Step-up authentication
summary: A bank API asks for a stronger or more recent sign-in before risky actions (RFC 9470). The app sends the user back to sign in with acr_values and max_age, then retries.
category: oauth
tags: [OAuth 2.0, Step-up, RFC 9470, acr, TypeScript]
date: 2026-12-24
demo: https://ivan-guirola.github.io/tools/step-up/
repo: https://github.com/ivan-guirola/ivan-guirola.github.io/tree/main/src/lib/stepup
featured: true
---

Not every action needs the same sign-in. Seeing a balance can work with a password from this morning, while adding a new payee should need a passkey used a minute ago. The OAuth 2.0 Step Up Authentication Challenge (RFC 9470) lets an API say exactly that: it answers 401 with insufficient_user_authentication and the acr_values and max_age it wants.

The tool runs it in the browser with real signed tokens. Pick how Laura signed in, how long ago, and what she does. The sequence diagram shows whether the bank API lets her through or challenges the app, how the app sends her back to sign in, and the new token it retries with.

The bank API's policy, the checks on acr and auth_time and every request and response are on the page.
