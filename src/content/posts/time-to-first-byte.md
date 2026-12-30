---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "Time to First Byte"
slug: time-to-first-byte
featured: false
draft: false
tags:
  - Browser
description: "Time to First Byte (TTFB) 是指从浏览器请求一个页面到它从服务器收到第一个字节的信息的时间。这个时间包括DNS查询和使用TCP 协议握手建立连接，如果请求是通过HTTPS进行的"
---

**Time to First Byte** (TTFB) 是指从浏览器请求一个页面到它从服务器收到第一个字节的信息的时间。这个时间包括DNS查询和使用TCP 协议握手建立连接，如果请求是通过HTTPS进行的，则使用SSL握手。

TTFB 是从请求开始到响应开始所花费的时间，以毫秒为单位：

```
TTFB = responseStart - navigationStart
```

## 参考文献

[Time to first byte - MDN Web Docs Glossary: Definitions of Web-related terms | MDN](https://developer.mozilla.org/en-US/docs/Glossary/Time_to_first_byte)
