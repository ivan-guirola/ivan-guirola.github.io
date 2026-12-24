---
title: MFA attacks
summary: Eight ways accounts are taken over, step by step, against six sign-in methods, from a password alone to a passkey. See where each attack gets through and what stops it.
category: tools
tags: [MFA, Passkeys, Phishing, Account takeover, TypeScript]
date: 2026-12-24
demo: https://ivan-guirola.github.io/tools/mfa-attacks/
repo: https://github.com/ivan-guirola/ivan-guirola.github.io/tree/main/src/lib/attacks
featured: true
---

Multi-factor authentication stops most attacks on passwords, but not all of them, and not every method stops the same ones.

The tool walks through eight real attacks: a reused password, phishing with a proxy in the middle, MFA fatigue, SIM swapping, device code phishing, illicit consent, session cookie theft and QR code phishing. For each one you pick how the victim signs in, from a password alone to SMS, an app code, a push with or without number matching, or a passkey, and see every step between the victim, the attacker and the real sign-in page, where the attack gets through or where it stops, and what defends against it.

A table at the end puts every attack against every method.
