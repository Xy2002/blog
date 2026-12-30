---
author: Marshall
pubDatetime: 2026-03-20T03:32:49Z
title: "HTTP 缓存"
slug: http-cache
featured: false
draft: false
tags:
  - Network
description: "HTTP 缓存分两层：强缓存在 max-age 内不发请求，协商缓存过期后带 ETag 或 Last-Modified 去问服务器、没变就回 304。no-cache 和 no-store 的区别、Vary 的碎片化坑、静态资源该怎么配。"
---

发版之后用户说页面还是旧的，刷新也没用；或者接口数据明明更新了，前端拿到的还是上一份。这类问题十有八九是 HTTP 缓存。缓存本身是好事：同一份 JS 文件没必要每次打开页面都重新下载，省流量也省时间。但是缓存策略配错，要么该缓存的没缓存、页面慢，要么不该缓存的缓存了、数据旧。分清强缓存和协商缓存两层，问题基本能定位。

## 强缓存：不发请求

响应头带 `Cache-Control: max-age=31536000`，意思是这份响应在 31536000 秒（一年）内是新鲜的，浏览器直接用本地副本，请求根本不发出去。DevTools 里看到状态 200、Size 显示 `from disk cache` 或 `from memory cache`，就是命中了强缓存。

老式的 `Expires` 给的是绝对过期时间，依赖客户端和服务器时钟一致，时钟偏了行为就乱。两个头同时存在时 `max-age` 优先。新配置只用 `Cache-Control` 就够，`Expires` 只剩兼容老客户端的意义。

强缓存适合内容不变的资源。典型做法是文件名带内容 hash：`app.3f8a1c.js`，配 `Cache-Control: public, max-age=31536000, immutable`。内容一变 hash 就变、URL 就变，浏览器当新资源重新下载，旧文件在缓存里躺着无所谓。`immutable` 是告诉浏览器新鲜期内连刷新都别来验证，因为内容保证不变。

反过来，HTML 入口文件不能这么配。HTML 里引用着带 hash 的 JS，HTML 被强缓存住，用户就永远加载旧 JS。入口 HTML 应该用 `no-cache` 或者很短的 `max-age`，每次都去服务器确认。发版后页面不更新，先查 HTML 的缓存头。

## 协商缓存：发请求问一句

强缓存过期、或者响应标了 `no-cache`，浏览器发请求时带上验证信息，问服务器「手里这份还能用吗」：

- **ETag / If-None-Match**：服务器第一次响应时给资源一个版本标识 `ETag: "abc123"`，浏览器下次请求带 `If-None-Match: "abc123"`。服务器比对当前版本的 ETag，没变回 304 Not Modified、不带 body，浏览器用本地副本；变了回 200 加新内容和新 ETag。
- **Last-Modified / If-Modified-Since**：按最后修改时间比对，逻辑相同。

两者同时存在时 ETag 优先，因为时间比对有三个毛病：文件内容没改、修改时间变了（比如重新部署），会误判为更新；时间粒度是秒，一秒内改两次查不出来；有些服务器拿不到准确的修改时间。ETag 是内容或版本号算出来的标识，准确得多。自己实现接口缓存验证，用 ETag。

协商缓存省的是传输量，请求还是要发的，一个往返跑不掉。304 响应很小，在弱网下省流量明显，但是延迟上和不发请求没法比。所以两层是配合关系：能强缓存的强缓存，强缓存过期后协商兜底，而不是二选一。

## Cache-Control 常用指令

指令分响应和请求两侧。响应侧日常用到的：

- `max-age=N`：新鲜期 N 秒。
- `s-maxage=N`：只对共享缓存（CDN、代理）生效，覆盖 `max-age`。浏览器看 `max-age`、CDN 看 `s-maxage`，两边可以配不同时长。
- `public`：共享缓存可以存。带 `Authorization` 的请求默认不进共享缓存，加 `public` 才是显式允许。
- `private`：只能存浏览器私有缓存，CDN 不许存。带用户个人信息的响应必须标这个，不然 CDN 可能把一个人的数据发给下一个人。
- `no-cache`：可以存，但是每次用之前必须去服务器验证。名字很误导，它不是「不缓存」，是「用前先问」。
- `no-store`：不许存，任何缓存都不行。银行、医疗这类敏感响应，或者明确不想留副本的接口用它。
- `must-revalidate`：过期后必须验证，验证不了（连不上服务器）就不许用旧副本，直接报错。不加这个指令时，网络断了浏览器可能拿过期缓存凑合。
- `stale-while-revalidate=N`：过期后 N 秒内先给旧副本、后台异步去更新。用户感知不到等待，下次访问就是新的。内容允许短暂旧一会儿的场景（比如列表页）很适合。
- `stale-if-error=N`：服务器报错时，N 秒内的旧副本可以顶上。源站挂了还能出页面，容错用。

请求侧是客户端表达期望：浏览器强制刷新（Ctrl+F5）发 `Cache-Control: no-cache`，普通刷新发 `max-age=0`，意思都是别直接用缓存、去验证。调试时发现「刷新能拿到新数据、正常访问拿不到」，就是强缓存在起作用，正常访问压根没发请求。

## Vary 和缓存键

缓存默认按 URL 做键。但是同一个 URL 可能按请求头返回不同内容：支持 gzip 的给压缩版、不支持的给原版；中文浏览器给中文版、英文给英文版。这个时候响应要带 `Vary: Accept-Encoding`，告诉缓存把这个请求头也算进键里，不同取值分开存。不带 Vary，CDN 可能把 gzip 版发给不支持解压的客户端，页面直接乱码。

坑在 Vary 的取值基数。`Vary: User-Agent` 意味着每种 UA 字符串存一份副本，UA 有多少种变体缓存就碎成多少份，命中率掉到接近零。需要按设备分版本时，让 CDN 先把 UA 归一化成 mobile/desktop 两类再做键，不要直接 Vary 原始 UA。同理 `Vary: Cookie` 基本等于关掉共享缓存。

## 一套够用的配置

按资源类型分三档，多数站点照这个配就行：

```nginx
# 带 hash 的静态资源：强缓存一年
location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
}

# HTML 入口：每次验证
location = /index.html {
    add_header Cache-Control "no-cache";
}

# 接口：默认不缓存，确有需要再单独开
location /api/ {
    add_header Cache-Control "no-store";
}
```

接口要不要缓存看数据性质：配置类、字典类这种变化慢又读得多的数据，可以 `max-age=60` 加 `stale-while-revalidate`；用户私有数据标 `private`；写操作和敏感数据 `no-store`。

最后是排查顺序。页面内容旧，先在 DevTools Network 里看请求到底发没发：没发是强缓存，查 `max-age`；发了回 304 是协商缓存，查 ETag 生成逻辑是不是内容变了 ETag 没变（比如 ETag 只按文件大小算，改了内容大小没变就误判）；发了回 200 还是旧内容，那问题不在浏览器缓存，去查 CDN 和源站。缓存分浏览器、CDN、源站三层，逐层排除比反复清缓存管用。
