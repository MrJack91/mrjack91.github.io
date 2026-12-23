---
layout: post
title: "telnet, wie telnet, aber ohne telnet"
tags: linux, telnet, network, bash
# meta: "Springfield"
# modified_date: 2016-05-27
published: true
# excerpt_separator: <!--end_excerpt-->
---

Telnet ohne admin und ohne telnet:

```bash
timeout 1 bash -c '</dev/tcp/<ip>/<port>' 2>/dev/null && echo PORT OPEN || echo PORT CLOSED
```
