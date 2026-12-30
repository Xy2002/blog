---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "Referrer"
slug: referrer
featured: false
draft: false
tags:
  - Browser
description: "Referrer 和 Referer Referer 的拼写是错的，在这个字段纳入 HTTP 规范时发生了拼写错误，但是在某些规范里，这个字段的拼写是正确的，例如Referrer-Policy 就是正"
---

> **Referrer 和 Referer**
> Referer 的拼写是错的，在这个字段纳入 HTTP 规范时发生了拼写错误，但是在某些规范里，这个字段的拼写是正确的，例如`Referrer-Policy` 就是正确的拼写；并且例如在 JS 里`document.referrer` 也是拼写正确的，因此要多注意这个字段的拼写问题。

## 含义

Referer 字段在 HTTP 请求头里，代表着访问来源，比如你在 Google 里打开了某个网页时，此时你的 Referer 就为`https://www.google.com/`，你可以在浏览器通过控制台访问`document.referrer`来查看 Referer。

`Referer`  头可以包含源、路径和查询字符串，但是不包含锚点、用户密码。

### Referer 的发生场景

浏览器向服务器请求资源的时候，`Referer`  字段的逻辑是这样的，用户在地址栏输入网址，或者选中浏览器书签，就不发送  `Referer`  字段。

主要是以下三种场景，会发送  `Referer`  字段：

1. 用户点击网页上的链接。
2. 用户发送表单。
3. 网页加载静态资源，比如加载图片、脚本、样式。

## Referrer Policy

浏览器提供了一系列包括浏览器扩展、用户主动更改浏览器设置等手段，允许改变默认的 Referer 行为。对于开发者来说，可以给相关标签加上 rel 属性来指定 Referer 行为，但是只能指定发送和不发送两种行为。

但是，还可以选择使用 Referrer Policy 来指定更加丰富的 Referer 策略。

1. **no-referrer**

   - 完全不发送 `Referer` 头部信息。

   ```html
   <meta name="referrer" content="no-referrer">
   ```

2. **no-referrer-when-downgrade**

   - 默认行为，在同一个协议时发送 `Referer`，但从 HTTPS 向 HTTP 请求时不发送。

   ```html
   <meta name="referrer" content="no-referrer-when-downgrade">
   ```

3. **origin**

   - 仅发送来源的起源（origin），例如，只发送域名，不包括路径或查询参数。

   ```html
   <meta name="referrer" content="origin">
   ```

4. **origin-when-cross-origin**

   - 对同源请求发送完整的 `Referer` 信息，但跨域请求时仅发送起源。

   ```html
   <meta name="referrer" content="origin-when-cross-origin">
   ```

5. **same-origin**

   - 仅在同源请求时发送 `Referer`，跨域请求时不发送。

   ```html
   <meta name="referrer" content="same-origin">
   ```

6. **strict-origin**

   - 只发送从 HTTPS 到 HTTPS 的起源信息。对于 HTTPS 到 HTTP 的降级请求和其他跨域请求，不发送 `Referer`。

   ```html
   <meta name="referrer" content="strict-origin">
   ```

7. **strict-origin-when-cross-origin**

   - 对同源请求发送完整的 `Referer` 信息。对跨域请求发送起源信息，但在从 HTTPS 向 HTTP 请求时不发送。

   ```html
   <meta name="referrer" content="strict-origin-when-cross-origin">
   ```

8. **unsafe-url**

   - 始终发送完整的 URL，在客户端和服务器端都可能会泄露更多隐私。

   ```html
   <meta name="referrer" content="unsafe-url">
   ```

这些策略可以在 HTML 的 `<meta>` 标签中设置，也可以在 HTTP 响应头中配置。例如：

```http
Referrer-Policy: no-referrer
```

也可以通过给标签加上`referrerpolicy`属性设置。例如

```HTML
<a href="domain.tld" referrerpolicy="origin" target="_blank">link</a>
```

## 参考链接

- [震惊！由 Referer 引发的一桩“惨案”？](https://tiantian.fyi/2021/12/31/http-referer/)
- [Referer - HTTP | MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Referer)
- [HTTP Referer 教程 - 阮一峰的网络日志](https://www.ruanyifeng.com/blog/2019/06/http-referer.html)
