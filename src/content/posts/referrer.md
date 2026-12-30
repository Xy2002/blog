---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "Referrer"
slug: referrer
featured: false
draft: false
tags:
  - Browser
description: "Referer 头告诉服务器访客从哪个页面来，拼写少一个 r 是历史错误。Referrer-Policy 决定发多少，默认只发 origin，统计和防盗链都要按这个前提设计。"
---

网站统计里「访客从哪个页面点过来的」，靠的是请求头里的 Referer。图片防盗链判断请求是不是从自家页面发出的，靠的也是它。这个字段有个出名的拼写问题，HTTP 头里写 `Referer`，少一个 r，是当年写进规范时拼错了，错就错到底；JS 里的 `document.referrer` 和响应头 `Referrer-Policy` 又是正确拼写。写代码时两边对照着记，拼错一边就查不到值。

## Referer 里有什么

Referer 的值是来源页面的 URL，可以包含 origin、路径和查询字符串，但是不包含锚点（# 后面那段）和 URL 里的用户名密码。

```http
GET /article/123 HTTP/1.1
Host: example.com
Referer: https://www.google.com/search?q=cssom
```

在页面里用 `document.referrer` 能读到同样的值，空字符串表示没有来源信息。

什么时候发、什么时候不发，规则大致是这样：点击链接、提交表单、页面加载图片脚本样式等子资源，会带 Referer；地址栏直接输入网址、点书签、从 HTTPS 页面跳到 HTTP 页面（降级），不带或者只带一部分。

具体带多少，由 Referrer-Policy 决定，这是重点。

## Referrer-Policy 八个取值

策略可以在响应头里设，也可以在 HTML 的 meta 标签或者单个标签的 `referrerpolicy` 属性上设，优先级从具体到全局：标签属性 > meta > 响应头。

```http
Referrer-Policy: strict-origin-when-cross-origin
```

```html
<meta name="referrer" content="strict-origin-when-cross-origin">
<a href="https://other.example" referrerpolicy="no-referrer">外链</a>
```

八个取值，按泄露程度从少到多排：

- `no-referrer`：完全不发。
- `same-origin`：同源请求发完整 URL，跨源不发。
- `strict-origin`：只发 origin（协议加域名加端口），HTTPS 降级到 HTTP 时不发。
- `strict-origin-when-cross-origin`：同源发完整 URL，跨源只发 origin，降级不发。这是现在主流浏览器的默认值。
- `origin`：永远只发 origin，降级也发。
- `origin-when-cross-origin`：同源完整，跨源只发 origin，降级也发 origin。
- `no-referrer-when-downgrade`：旧默认值，同协议发完整 URL，HTTPS 到 HTTP 不发。
- `unsafe-url`：永远发完整 URL，含路径和查询参数。名字里的 unsafe 不是吓唬人，URL 里带 token、搜索词、用户 ID 时，这些会原样发给第三方。

默认策略已经从早年的 `no-referrer-when-downgrade` 收紧到 `strict-origin-when-cross-origin`。实际影响是：跨站跳转时，对方只能看到来源域名，看不到具体页面路径。做渠道统计如果还指望从 Referer 里解析出完整来源 URL，现在拿不到了，要改用 UTM 参数这类主动埋点。

## 三个实际场景

防盗链。图片服务器检查 Referer 的域名是不是自家站点，不是就返回 403 或者一张提示图。问题在于 Referer 可以伪造，非浏览器客户端想带什么带什么；而且默认策略下跨源只发 origin，判断域名够用，判断具体页面不够。防盗链能挡普通盗链，挡不住有意抓取，真要保护资源得用签名 URL 加过期时间。

统计来源。站内跳转同源，Referer 是完整 URL，能还原访问路径；站外来源只能拿到域名。还有一类情况 Referer 是空的：用户直接输入、点书签、从 App 里打开链接、来源站点设了 no-referrer。统计报表里「直接访问」占比高，不等于用户真的是敲地址进来的，很多是 Referer 被策略吃掉了。

隐私泄露。页面 URL 里带敏感参数时，页面上加载的第三方脚本、图片、统计代码都会收到带参数的 Referer（同源完整、跨源看策略）。密码重置链接、分享 token 放在 URL 查询参数里，又在页面里引了第三方资源，token 就可能顺着 Referer 漏出去。对策是敏感页面设 `Referrer-Policy: no-referrer`，或者把 token 放进锚点（锚点不进 Referer），用完立刻用 history.replaceState 把 URL 里的参数抹掉。

## rel="noreferrer" 和 noopener

给外链加 `rel="noreferrer"`，点击跳转时不带 Referer。早年它还顺带解决 `window.opener` 的安全问题：`target="_blank"` 打开的新页面能通过 opener 操作原页面，钓鱼就是这么做的。现在浏览器默认对 target=_blank 隐含 noopener，这个坑基本堵上了，但是老浏览器和显式要求下，`rel="noopener noreferrer"` 一起写仍然是稳妥写法。

代价也要知道：加了 noreferrer，对方统计里这个来源就成了直接访问，合作方要核对引流数据时对不上。需要归因的合作外链，别无脑加 noreferrer，用默认策略发 origin 就够了。

## 坑

服务端日志里 Referer 为空，先别急着怀疑代码。按顺序排查：是不是直接访问，是不是 HTTPS 降级，是不是页面或者响应头设了更严格的策略，是不是 meta 标签和响应头冲突取了更具体的那个。

还有一个容易混的点：Referer 是浏览器发的，服务端只能被动接收，无法要求浏览器必须带。任何基于 Referer 的安全判断（比如「Referer 是自家域名就放行」）都不可靠，伪造一个头毫无难度。CSRF 防护不能靠 Referer 检查当主力，要用 token 或者 SameSite Cookie，Referer 检查最多当辅助信号。

最后是拼写再强调一遍，因为真的会写错：请求头 `Referer`（一个 r），策略头 `Referrer-Policy`（两个 r），JS `document.referrer`（两个 r），meta 标签 `name="referrer"`（两个 r）。服务端框架读请求头时按一个 r 的拼写找，写成两个 r 永远读不到，而且不报错，只会拿到空值。
