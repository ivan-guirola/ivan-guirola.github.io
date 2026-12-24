---
title: B2C custom policy viewer
summary: Open the XML files of an Azure AD B2C or Entra External ID custom policy and see each user journey step by step, what every technical profile reads and writes, and the references B2C would reject.
category: tools
tags: [Azure AD B2C, Entra External ID, CIAM, Custom policies, TypeScript]
date: 2026-12-24
demo: https://ivan-guirola.github.io/tools/b2c-policy/
repo: https://github.com/ivan-guirola/ivan-guirola.github.io/tree/main/src/lib/b2c
featured: true
inDevelopment: true
---

Azure AD B2C custom policies are XML files that build on each other: a base file, an extensions file and one file per relying party. To follow a single sign-in you have to jump between all of them.

The viewer merges them the way B2C does and shows each user journey step by step, with the technical profile behind every step, the claims it reads and returns, what it writes to the directory and which profiles validate it. It also lists what B2C would reject on upload, such as undeclared claims or profiles that do not exist, and risks it lets through, such as REST APIs called without authentication.
