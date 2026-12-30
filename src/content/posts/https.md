---
author: Marshall
pubDatetime: 2026-03-20T03:00:32Z
title: "HTTPS"
slug: https
featured: false
draft: false
tags:
  - Network
description: "info HTTPS（HTTP over SSL）是HTTP协议的加密版本。它使用 SSL 或 TLS 加密客户端和服务器之间的所有通信。这种安全连接允许客户端与服务器安全地交换敏感数据，例如进行银行"
---

> **info**
> ***HTTPS***（HTTP over SSL）是HTTP协议的加密版本。它使用 SSL 或 TLS 加密客户端和服务器之间的所有通信。这种安全连接允许客户端与服务器安全地交换敏感数据，例如进行银行业务或在线购物。
>
> 可以这么看 HTTPS = HTTP + SSL / TLS

## 什么是 HTTPS

HTTPS 其实是由两部分组成的：**HTTP+TLS/SSL**，即 HTTP 下加入 TLS/SSL 层，HTTPS 的安全基础就是 TLS/SSL。服务端和客户端的信息传输都会通过 TLS/SSL 进行加密，所以传输的数据都是加密之后的数据。TLS 的前身就是 SSL 协议，因此没有特别说明 TLS/SSL 说的都是同一个东西。

## HTTPS 有什么作用？

HTTPS 采用广为人知且易于理解的 HTTP 协议，并在其之上简单地叠加了一个 SSL/TLS（以下简称为"SSL"）加密层。服务器和客户端之间仍然使用完全相同的 HTTP，但是通过加密和解密它们的请求和响应的安全 SSL 连接。SSL 层有两个主要目的：

-   验证您正在与您认为要交流的服务器直接交流
-   确保仅服务器可以读取您发送的内容，且仅您可以读取它返回的内容。

真正聪明的部分是，任何人都可以拦截你与服务器交换的每一个消息，包括你们协商使用的密钥和加密策略的消息，但仍然无法读取你发送的任何实际数据。

> **与 HTTP 的差异**
> HTTP 的 URL 是由"http://"起始与默认使用端口 80，而 HTTPS 的 URL 则是由"https://"起始与默认使用端口 443。  
> HTTP 不是安全的，而且攻击者可以通过监听和中间人攻击等手段，获取网站帐户和敏感信息等。HTTPS 的设计可以防止前述攻击，在正确配置时是安全的。

## TLS 握手过程

TLS 握手的过程如下图：

![image.png](https://bucket.naiquoy.com/2025/05/9b6d26776ab93aadc07c1d53fd1ff7b3.png)

上图简要概述了 TLS 的握手过程，其中每一个「框」都是一个记录（record），记录是 TLS 收发数据的基本单位，类似于 TCP 里的 segment。多个记录可以组合成一个 TCP 包发送，所以通常经过「四个消息」就可以完成 TLS 握手，也就是需要 2 个 RTT 的时延，然后就可以在安全的通信环境里发送 HTTP 报文，实现 HTTPS 协议。

![image.png](https://bucket.naiquoy.com/2025/05/2a313b8f1d06c700c7a38bb15d244e7a.png)

接下来针对每一个 TLS 握手做进一步的介绍：

### TLS 第一次握手

客户端首先会发一个「**Client Hello**」消息，如下图：

![image.png](https://bucket.naiquoy.com/2025/05/1b055dfcc48070dea35fe6b291b6267f.png)

消息里面有客户端使用的 TLS 版本号、支持的密码套件列表，以及生成的随机数（Client Random），这个随机数会被服务端保留，它是生成对称加密密钥的材料之一。

### TLS 第二次握手

当服务端收到客户端的「Client Hello」消息后，会确认 TLS 版本号是否支持，和从密码套件列表中选择一个密码套件，以及生成随机数（Server Random）。

接着，返回「Server Hello」消息，消息里面有服务器确认的 TLS 版本号，也给出了随机数（Server Random），然后从客户端的密码套件列表选择了一个合适的密码套件。

![image.png](https://bucket.naiquoy.com/2025/05/c6f440bbabb9e0fd881f4b803ac733b6.png)

然后，服务端为了证明自己的身份，会发送「Server Certificate」给客户端，这个消息里含有数字证书。

![image.png](https://bucket.naiquoy.com/2025/05/1233b5c3a785f37bdcb170ff017d8f8d.png)

随后，服务端发了「Server Hello Done」消息，目的是告诉客户端，我已经把该给你的东西都给你了，本次打招呼完毕。

![image.png](https://bucket.naiquoy.com/2025/05/220543ade8a13cfeaefa94dcc2dcbf64.png)

在进行第三次握手前，验证过程包括：

-   检查证书签名是否由客户端信任的 CA 签发（浏览器内置了受信任 CA 的列表）。
-   检查证书是否在有效期内。
-   检查证书中的域名是否与当前访问的服务器域名匹配。

### TLS 第三次握手

客户端验证完证书后，认为可信则继续往下走。 接着，客户端就会生成一个新的随机数 (pre-master)，用服务器的 RSA 公钥加密该随机数，通过「Client Key Exchange」消息传给服务端。

![image.png](https://bucket.naiquoy.com/2025/05/b3cfb21b40b5d84c6c824c36be3fdbf2.png)

服务端收到后，用 RSA 私钥解密，得到客户端发来的随机数 (pre-master)。

至此，客户端和服务端双方都共享了三个随机数，分别是 `Client Random`、`Server Random`、`pre-master`。

于是，双方根据已经得到的三个随机数，生成会话密钥（`Master Secret`），它是对称密钥，用于对后续的 HTTP 请求/响应的数据加解密。

生成完「**会话密钥**」后，然后客户端发一个「**Change Cipher Spec**」，告诉服务端开始使用加密方式发送消息。

![image.png](https://bucket.naiquoy.com/2025/05/8d057f13d45714c16e4b869b0f38657a.png)

然后，客户端再发一个「**Encrypted Handshake Message（Finishd）**」消息，把之前所有发送的数据做个摘要，再用会话密钥（master secret）加密一下，让服务器做个验证，验证加密通信「是否可用」和「之前握手信息是否有被中途篡改过」。

![image.png](https://bucket.naiquoy.com/2025/05/a051793dd4c6967458293f6722d39d54.png)

### TLS 第四次握手

服务器也是同样的操作，发「Change Cipher Spec」和「Encrypted Handshake Message」消息，如果双方都验证加密和解密没问题，那么握手正式完成。 最后，就用「会话密钥」加解密 HTTP 请求和响应了。

## HTTPS 优化

由裸数据传输的 HTTP 协议转成加密数据传输的 HTTPS 协议，给应用数据套了个「保护伞」，提高安全性的同时也带来了性能消耗。

因为 HTTPS 相比 HTTP 协议多一个 TLS 协议握手过程，目的是为了通过非对称加密握手协商或者交换出对称加密密钥，这个过程最长可以花费掉 2 RTT，接着后续传输的应用数据都得使用对称加密密钥来加密/解密。

为了数据的安全性，我们不得不使用 HTTPS 协议，至今大部分网址都已从 HTTP 迁移至 HTTPS 协议，因此针对 HTTPS 的优化是非常重要的。

这里选择我觉得需要了解的优化方式进行记录。

### 密钥交换算法优化

TLS 1.2 版本如果使用的是 RSA 密钥交换算法，那么需要 4 次握手，也就是要花费 2 RTT，才可以进行应用数据的传输，而且 RSA 密钥交换算法不具备前向安全性。

总之**使用 RSA 密钥交换算法的 TLS 握手过程，不仅慢，而且安全性也不高**。

因此如果可以，尽量选用 ECDHE 密钥交换算法替换 RSA 算法，因为该算法由于支持「False Start」，它是"抢跑"的意思，客户端可以在 TLS 协议的第 3 次握手后，第 4 次握手前，发送加密的应用数据，以此将 TLS 握手的消息往返由 2 RTT 减少到 1 RTT，而且安全性也高，具备前向安全性。

ECDHE 算法是基于椭圆曲线实现的，不同的椭圆曲线性能也不同，应该尽量选择 x25519 曲线，该曲线是目前最快的椭圆曲线。

### TLS 升级

当然，如果可以，直接把 TLS 1.2 升级成 TLS 1.3，TLS 1.3 大幅度简化了握手的步骤，完成 TLS 握手只要 1 RTT，而且安全性更高。

在 TLS 1.2 的握手中，一般是需要 4 次握手，先要通过 Client Hello （第 1 次握手）和 Server Hello（第 2 次握手） 消息协商出后续使用的加密算法，再互相交换公钥（第 3 和 第 4 次握手），然后计算出最终的会话密钥，下图的左边部分就是 TLS 1.2 的握手过程：

![image.png](https://bucket.naiquoy.com/2025/05/df1a1a0ec7cb65ab0b3959eb7a2e44cb.png)

上图的右边部分就是 TLS 1.3 的握手过程，可以发现 TLS 1.3 把 Hello 和公钥交换这两个消息合并成了一个消息，于是这样就减少到只需 1 RTT 就能完成 TLS 握手。

怎么合并的呢？具体的做法是，客户端在 Client Hello 消息里带上了支持的椭圆曲线，以及这些椭圆曲线对应的公钥。

服务端收到后，选定一个椭圆曲线等参数，然后返回消息时，带上服务端这边的公钥。经过这 1 个 RTT，双方手上已经有生成会话密钥的材料了，于是客户端计算出会话密钥，就可以进行应用数据的加密传输了。

而且，TLS1.3 对密码套件进行"减肥"了， 对于密钥交换算法，废除了不支持前向安全性的 RSA 和 DH 算法，只支持 ECDHE 算法。

## 资料来源

[3.3 HTTPS RSA 握手解析 \| 小林 coding](https://xiaolincoding.com/network/2_http/https_rsa.html#tls-%E6%8F%A1%E6%89%8B%E8%BF%87%E7%A8%8B)

[3.5 HTTPS 如何优化？ \| 小林 coding](https://xiaolincoding.com/network/2_http/https_optimize.html)
