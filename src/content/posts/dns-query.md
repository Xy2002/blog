---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "DNS查询"
slug: dns-query
featured: false
draft: false
tags:
  - Network
description: "浏览器输入域名后先查 DNS 拿到 IP。递归查询由 resolver 代跑根、TLD、权威三级，迭代查询则逐级拿到 referral 自己往下问；A、AAAA、CNAME 等记录各管什么，TTL 又决定改完多久生效。"
---

浏览器地址栏输入 `https://www.example.com` 回车，TCP 连接还没建起来，第一件事是把域名换成 IP。这一步就是 DNS 查询：客户端问一句「`www.example.com` 的 A 记录是什么」，拿到 `93.184.216.34` 这样的 IPv4 地址，后面的连接才有目标。查不到或者查得慢，页面就卡在白屏，DevTools 的 timing 里会单独显示 DNS Lookup 这一段。

## 递归查询和迭代查询

查询分两种问法，区别在谁负责跑完整个过程。

递归查询（recursive query）是客户端把问题整个丢给 resolver（通常是运营商或公共 DNS，比如 `8.8.8.8`、`1.1.1.1`），resolver 负责查到底，最后只回一个结果或者一个错误。浏览器和操作系统走的都是这种，请求头里带 RD（recursion desired）标志位。

迭代查询（iterative query）是 resolver 自己往下问时用的方式：问根服务器，根不直接给答案，只回一个 referral，告诉它 `.com` 的 TLD 服务器在哪；再问 TLD，TLD 回 `example.com` 的权威服务器地址；最后问权威服务器，拿到真正的 A 记录。这个时候 resolver 每问一级就自己决定下一站问谁，对方只负责指路。

可以看出两种查询是配合的：客户端对 resolver 递归，resolver 对根、TLD、权威迭代。把「非递归」理解成客户端自己去问根服务器是错的，普通客户端根本不做这件事。还有一种说法把缓存命中也叫非递归响应，指的是 resolver 手里已经有答案、直接从缓存回，不用再往下查。

反向查询（reverse query）是反过来，从 IP 查域名，查的是 `in-addr.arpa` 域下的 PTR 记录。日志分析、邮件服务器校验发件 IP 时会用到，日常浏览网页用不上，而且很多 IP 压根没配 PTR，查不到不代表 IP 有问题。

## 一次查询实际走几步

拿 `www.example.com` 举例，假设本地缓存是空的：

1. 浏览器先查自己的缓存，没有再问操作系统，操作系统再问配置好的 resolver。
2. resolver 缓存里也没有，就从根服务器问起。根服务器有 13 组逻辑地址（`a.root-servers.net` 到 `m.root-servers.net`），靠 anycast 分发到全球几百个节点，实际问到的通常是地理上近的那个。
3. 根回 referral：`.com` 的 TLD 服务器列表。
4. resolver 问 TLD，TLD 回 `example.com` 的权威服务器，也就是域名注册时填的那几条 NS 记录。
5. resolver 问权威服务器，拿到 `www` 的 A 记录，同时带上 TTL。
6. resolver 把结果缓存下来，再回给客户端。客户端拿到 IP，开始建 TCP 连接。

整个过程如果每一级都 miss，大概是 3 次往返；但是根和 TLD 的 referral 基本长期躺在 resolver 缓存里，实际常见的是只问权威那一次，几十毫秒内结束。TTL 决定缓存能存多久，比如 TTL 设 300 就是 5 分钟。改 DNS 记录后「多久生效」问的就是这个数：旧记录在各 resolver 缓存里过期之前，一部分用户还是会拿到旧 IP。计划切流量的话，提前一天把 TTL 从 86400 降到 300，切换时等待窗口就从一天缩到 5 分钟。

用 `dig` 可以直接看这一整套：

```bash
dig www.example.com          # 走 resolver 递归查询，看 ANSWER 和 TTL
dig +trace www.example.com   # 从根开始迭代，一级一级打印 referral
dig @1.1.1.1 www.example.com # 指定 resolver，绕开本地配置
```

`+trace` 输出里每一块就是一级 referral，对照上面 6 步看很直观。排查「域名解析不对」时，先 `dig @1.1.1.1` 和本地结果对比，能分清是权威记录写错了，还是本地 resolver 缓存没过期。

## 记录类型

记录类型有几十种，日常碰到的是下面这些：

- **A**：域名到 IPv4 地址，最基础的一条。
- **AAAA**：域名到 IPv6 地址。名字是四个 A，因为 IPv6 地址长度是 IPv4 的四倍。客户端拿到 A 和 AAAA 两条时，通常按 Happy Eyeballs 的策略两个都试，谁先连上用谁。
- **CNAME**：别名，指向另一个域名。`www.example.com` CNAME 到 `example.cdn.net`，客户端还要再查一次 `example.cdn.net` 的 A 记录，CDN 就是靠这个把流量调度到不同节点。坑在于根域名（`example.com` 本身）不能设 CNAME，因为根域名必须同时有 SOA 和 NS 记录，CNAME 和其他记录共存是协议禁止的。想让根域名走 CDN，要用服务商提供的 ALIAS/ANAME 这类非标准记录，本质是服务商在权威端替你查好再以 A 记录形式返回。
- **MX**：邮件服务器，带优先级数字，数字越小越优先。发信方查收件域名的 MX，决定邮件投到哪台机器。
- **TXT**：任意文本。域名所有权验证、SPF、DKIM 公钥都塞在这里。坑是 TXT 内容太长要分段，单段上限 255 字符，服务商给的验证串粘贴时注意别漏段。
- **NS**：这个域名的权威服务器是谁。把 NS 改到 Cloudflare，等于把整个域名的解析托管出去，之后所有记录都在那边改。
- **PTR**：反向查询用，IP 到域名。

## 为什么用 UDP，什么时候切 TCP

DNS 查询默认走 UDP 53 端口。原因很简单：一次问答就两个包，UDP 不用建连接，一个往返搞定；TCP 光握手就要多一个往返，对这种小查询不划算。丢包了客户端超时重发就行，查询本身是幂等的。

但是 UDP 包有大小限制。传统 DNS over UDP 响应上限 512 字节，超过了服务器会在响应里置 TC（truncated）标志位，客户端看到后改用 TCP 重查。EDNS0 把这个上限抬到了通常 4096 字节，TXT 记录多、DNSSEC 签名长的域名还是可能超。区域传输（AXFR，主从权威服务器同步数据）也走 TCP，因为数据量大且需要可靠传输。

再来看看一个容易被忽略的坑：防火墙只放行 UDP 53、拦了 TCP 53 的网络里，小查询一切正常，偏偏某些域名查不出来，症状看起来像域名本身有问题，其实是截断后的 TCP 重试被拦了。排查时 `dig +tcp` 强制走 TCP 对比一下就能定位。

还有两个边界值得记住。第一，DNS 查询本身是明文的，路径上任何人都能看到查了什么域名、也能篡改结果，DoH（DNS over HTTPS）和 DoT（DNS over TLS）就是为这个存在的，浏览器现在普遍支持 DoH。第二，负缓存：查一个不存在的域名，resolver 也会把 NXDOMAIN 结果缓存一段时间（由 SOA 记录的 TTL 决定）。刚建好记录却查不到，先想想是不是之前查太早、负缓存还没过期，这个时候换个 resolver 验证比干等管用。
