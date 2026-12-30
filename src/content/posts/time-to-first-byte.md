---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "Time to First Byte"
slug: time-to-first-byte
featured: false
draft: false
tags:
  - Browser
description: "TTFB 是从发起请求到收到响应第一个字节的时间，包含 DNS、连接和服务器处理。数值高先分段看，瓶颈在网络还是服务端，修法完全不同。"
---

页面打开慢，到底是服务器慢还是网络慢？TTFB（Time to First Byte）就是用来切这一刀的指标：从浏览器发起请求，到收到响应第一个字节，花了多久。

它包含三段：DNS 查询、TCP 连接（HTTPS 再加 TLS 握手）、服务器处理并发出第一个字节。注意它不包含响应体下载时间，一份 2MB 的 HTML，第一个字节 200ms 到、全部下完 3 秒，TTFB 仍然是 200ms。TTFB 好不等于页面快，它只说明「开始响应」快。

## 怎么测

最直接的算法是 Navigation Timing API：

```js
const [nav] = performance.getEntriesByType("navigation");
const ttfb = nav.responseStart - nav.requestStart;
console.log("TTFB:", ttfb, "ms");
```

这里有个口径差别。上面算的是从请求发出到响应开始，不含 DNS 和连接时间，适合看服务器处理速度。MDN 的定义把 DNS 和连接也算进去，从 navigationStart 起算。两种口径都有人用，对比数据时先确认口径，不然 100ms 和 400ms 可能说的是同一件事。

分段看更能定位问题：

```js
const [nav] = performance.getEntriesByType("navigation");
console.log("DNS:", nav.domainLookupEnd - nav.domainLookupStart);
console.log("TCP+TLS:", nav.connectEnd - nav.connectStart);
console.log("服务器处理:", nav.responseStart - nav.requestStart);
```

DevTools 的 Network 面板点开请求，Timing 标签页也是这几段的瀑布图，Waiting for server response 那一段就是服务器处理时间。

参考量级：同城机房、简单接口，TTFB 几十毫秒正常；跨国访问，光网络往返（RTT）就 150ms 以上，TTFB 到 400-600ms 不奇怪。Google 的建议是 TTFB 控制在 800ms 以内，超过这个数，LCP 基本不可能达标，因为后面还有下载、解析、渲染要花时间。

## TTFB 高，先分清是哪一段

DNS 段高。域名解析慢或者没缓存。解法是 DNS 预解析 `dns-prefetch`，第三方域名提前查好；自家域名选靠谱的 DNS 服务商，TTL 别设太短，设 60 秒等于让用户频繁重新解析。

连接段高。TCP 握手一个 RTT，TLS 1.2 握手两个 RTT，跨国就是几百毫秒。解法：上 TLS 1.3，握手压到一个 RTT；开 HTTP/2 或者 HTTP/3 复用连接，后续请求不用重新握手；静态资源走 CDN，连接建在离用户近的节点上。页面里引用第三方域名时加 preconnect，提前把连接建好：

```html
<link rel="preconnect" href="https://cdn.example.com" crossorigin>
```

服务器处理段高。这段才是后端的问题：接口里查了慢 SQL、串行调了三个下游服务、冷启动、没缓存。解法按顺序来：先加缓存，页面级缓存或者接口缓存，命中时 TTFB 能从几百毫秒降到几十毫秒；再优化慢查询和串行调用，能并行的并行；SSR 页面可以流式输出，先把 HTML 头部发出去，第一个字节早到，浏览器能提前开始解析和下载子资源，整页生成完再发就白等了。

还有个容易漏的：重定向链。http 跳 https、裸域跳 www、旧路径跳新路径，每跳一次就是一整轮 DNS+连接+请求，TTFB 叠加。入口链接直接写最终地址，服务端把多次跳转合并成一次。

## TTFB 和其他指标的关系

TTFB 是地基指标。FCP（首次内容绘制）不可能早于 TTFB 加上 HTML 解析和关键 CSS 下载；LCP 同理。TTFB 1.5 秒的页面，前端把包压到再小，LCP 也进不了 2.5 秒的良好线。所以性能优化先看 TTFB，它超标时，前端优化的收益上限已经被锁死了。

但是反过来，TTFB 好也不能说明页面快。服务器 50ms 发出第一个字节，后面 HTML 巨大、CSS 阻塞、JS 包 2MB，白屏照样长。TTFB 只管第一段，完整链路要配合 FCP、LCP、INP 一起看。

还有缓存的影响：命中强缓存时请求根本不发，TTFB 接近 0；命中 CDN 边缘缓存时 TTFB 很小，回源时又变大。看监控数据时把缓存命中和未命中分开统计，混在一起平均，数字没有意义。

## 坑

本地测的 TTFB 不代表用户。开发机和服务器同城甚至同机房，TTFB 20ms，海外用户可能是 600ms。判断要看真实用户监控（RUM）的分位数，至少看 P75，别拿本地数字下结论。

另一个坑是把 TTFB 当成服务器性能的全部。接口 TTFB 低，但是响应体大、下载慢，或者服务端流式输出时第一个字节快、后面卡住，用户感知照样慢。TTFB 之外还要看响应总时长和资源体积。

最后一条边界：TTFB 优化到一定程度收益递减。从 800ms 降到 300ms，用户感知明显；从 120ms 降到 80ms，基本无感，这个时候时间花在减小关键资源体积、提前渲染上更划算。指标是用来定位瓶颈的，不是用来刷分的。
