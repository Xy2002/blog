---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "HTTP状态码"
slug: http-status-codes
featured: false
draft: false
tags:
  - Network
description: "HTTP 响应状态码用来表明特定 HTTP 请求是否成功完成。 响应被归为以下五大类："
---

HTTP 响应状态码用来表明特定 HTTP 请求是否成功完成。 响应被归为以下五大类：

1. 信息响应 (100–199)
2. 成功响应 (200–299)
3. 重定向消息 (300–399)
4. 客户端错误响应 (400–499)
5. 服务端错误响应 (500–599)

速览表（来源[RFC 7231 - Hypertext Transfer Protocol (HTTP/1.1): Semantics and Content](https://datatracker.ietf.org/doc/html/rfc7231#section-6)）

| Code | Reason-Phrase                 | Defined in…              |
| ---- | ----------------------------- | ------------------------ |
| 100  | Continue                      | Section 6.2.1            |
| 101  | Switching Protocols           | Section 6.2.2            |
| 200  | OK                            | Section 6.3.1            |
| 201  | Created                       | Section 6.3.2            |
| 202  | Accepted                      | Section 6.3.3            |
| 203  | Non-Authoritative Information | Section 6.3.4            |
| 204  | No Content                    | Section 6.3.5            |
| 205  | Reset Content                 | Section 6.3.6            |
| 206  | Partial Content               | Section 4.1 of [RFC7233] |
| 300  | Multiple Choices              | Section 6.4.1            |
| 301  | Moved Permanently             | Section 6.4.2            |
| 302  | Found                         | Section 6.4.3            |
| 303  | See Other                     | Section 6.4.4            |
| 304  | Not Modified                  | Section 4.1 of [RFC7232] |
| 305  | Use Proxy                     | Section 6.4.5            |
| 307  | Temporary Redirect            | Section 6.4.7            |
| 400  | Bad Request                   | Section 6.5.1            |
| 401  | Unauthorized                  | Section 3.1 of [RFC7235] |
| 402  | Payment Required              | Section 6.5.2            |
| 403  | Forbidden                     | Section 6.5.3            |
| 404  | Not Found                     | Section 6.5.4            |
| 405  | Method Not Allowed            | Section 6.5.5            |
| 406  | Not Acceptable                | Section 6.5.6            |
| 407  | Proxy Authentication Required | Section 3.2 of [RFC7235] |
| 408  | Request Timeout               | Section 6.5.7            |
| 409  | Conflict                      | Section 6.5.8            |
| 410  | Gone                          | Section 6.5.9            |
| 411  | Length Required               | Section 6.5.10           |
| 412  | Precondition Failed           | Section 4.2 of [RFC7232] |
| 413  | Payload Too Large             | Section 6.5.11           |
| 414  | URI Too Long                  | Section 6.5.12           |
| 415  | Unsupported Media Type        | Section 6.5.13           |
| 416  | Range Not Satisfiable         | Section 4.4 of [RFC7233] |
| 417  | Expectation Failed            | Section 6.5.14           |
| 426  | Upgrade Required              | Section 6.5.15           |
| 500  | Internal Server Error         | Section 6.6.1            |
| 501  | Not Implemented               | Section 6.6.2            |
| 502  | Bad Gateway                   | Section 6.6.3            |
| 503  | Service Unavailable           | Section 6.6.4            |
| 504  | Gateway Timeout               | Section 6.6.5            |
| 505  | HTTP Version Not Supported    | Section 6.6.6            |

详细可看[HTTP 响应状态码 - HTTP \| MDN](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Reference/Status)

## 面试题

### 301，302 的区别

关于 301 和 302 状态码的区别，它们都属于 HTTP 重定向状态码，用于告知客户端请求的资源已经转移到了新的位置，并通常在响应头的 `Location` 字段中指明新的 URL。但它们之间存在关键差异，主要体现在**永久性**与**临时性**上，这直接影响了浏览器行为和搜索引擎优化（SEO）。

主要的区别如下：

1. **定义与含义**：

    - **301 Moved Permanently (永久移动)**：表示请求的资源已被永久分配了新的 URI。未来的所有请求都应该使用新的 URI。
    - **302 Found (临时移动，历史上也称作 Moved Temporarily)**：表示请求的资源临时位于不同的 URI 下。客户端应继续使用原有 URI 进行后续请求，因为此次重定向是暂时的。

2. **浏览器缓存行为**：

    - **301**：浏览器在收到 301 响应后，通常会缓存这个重定向。这意味着如果用户再次尝试访问旧的 URL，浏览器可能会直接从缓存中读取新的 URL 并跳转，而不再向旧 URL 发送请求。这对于永久性变更非常高效。
    - **302**：浏览器通常不会永久缓存 302 重定向（除非有明确的缓存控制头如 `Cache-Control` 或 `Expires` 指示）。这意味着每次访问旧 URL 时，浏览器理论上还是会向服务器请求，然后根据服务器的 302 响应再跳转到新的临时位置。

3. **搜索引擎优化 (SEO) 影响**：这是两者最重要的区别之一。

    - **301**：搜索引擎（如 Google）在抓取到 301 重定向时，会理解为页面已永久迁移。因此，它们会将旧 URL 的"权重"（PageRank、链接价值等）大部分或全部转移到新的 URL。这对于网站改版、更换域名或合并内容等永久性变更至关重要，有助于保持和传递 SEO 价值。
    - **302**：搜索引擎通常将 302 重定向视为临时性的。因此，它们一般不会将旧 URL 的权重转移到新的 URL，而是会继续索引旧的 URL，并期望它在未来某个时刻会恢复。如果错误地将永久性变更用 302 来处理，可能会导致新页面无法获得应有的排名，旧页面也可能因为内容不再存在而排名下降。

4. **使用场景**：

    - **301 的典型使用场景**：
        - 网站更换域名。
        - URL 结构永久性改变（例如，`/old-product.html` 改为 `/product/new-name`）。
        - HTTP 迁移到 HTTPS。
        - 合并重复内容页面到一个权威页面。
        - 修复死链，将其永久指向相关内容。
    - **302 的典型使用场景**：
        - 网站维护期间，临时将用户导向一个维护通知页面。
        - A/B 测试时，临时将一部分用户导向不同版本的页面。
        - 根据用户设备或地理位置提供特定版本的页面（尽管现在有更精确的方法）。
        - 推广活动期间，临时将首页指向活动页面。
        - 短链接服务在解析时，如果目标地址可能会变化，或者需要先进行一些判断再跳转。

5. **关于请求方法**：

    - 历史上，对于 302 重定向，一些客户端可能会错误地将后续请求的方法从 POST 改为 GET。为了更明确地处理这种情况，HTTP/1.1 引入了 `303 See Other`（总是用 GET 请求新 URI）和 `307 Temporary Redirect`（保持原有请求方法）。
    - 对于 `301 Moved Permanently`，规范也允许客户端将后续请求方法从 POST 改为 GET。`308 Permanent Redirect` 则要求保持原有请求方法进行永久重定向。

总结来说，选择 301 还是 302 的核心依据是**重定向的意图是永久的还是临时的**。正确使用它们对于用户体验和搜索引擎优化都非常重要。如果资源位置的改变是长期的、固定的，就应该使用 301；如果是短期的、暂时的，则应使用 302（或者根据请求方法保持的需求选择 307）。
