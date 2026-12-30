---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "浏览器中的进程和线程"
slug: browser-processes-and-threads
featured: false
draft: false
tags:
  - Browser
description: "一个标签页卡死、其他标签页还能用，靠的是多进程隔离；页面滚动不卡、JS 却能冻住点击，靠的是渲染进程里的多线程分工。"
---

打开十几个标签页，其中一个页面写了死循环，整个浏览器会跟着卡死吗？在老式单进程浏览器里会。现代 Chrome 不会，卡住的只有那一个标签页，其他页面照常滚动、播放视频。这个差别来自进程划分。

再换个场景：页面里跑一段耗时 500ms 的 JS 计算，期间点击按钮没反应，但是页面滚动动画可能还在动。点击和滚动不在同一条线程上，这就是渲染进程内部的分工。

## 进程和线程差在哪

进程是操作系统分配资源的基本单位，有自己独立的内存空间。两个进程之间默认看不到对方的内存，要通信得走 IPC（Inter-Process Communication）。线程是 CPU 调度的基本单位，同一个进程里的线程共享内存，通信便宜，但是一个线程把内存写坏，整个进程都可能崩。

可以这样记：进程隔离性好、开销大；线程开销小、隔离性差。浏览器两种都用，标签页之间用进程隔离，标签页内部用线程分工。

## Chrome 有哪些进程

在 Chrome 里按 Shift+Esc 打开任务管理器，能看到一排进程，大致分这几类：

- Browser 进程：管地址栏、书签、标签页的创建销毁，还有网络请求和文件访问的调度。它是总管，崩了整个浏览器就没了。
- Renderer 进程：跑页面本身，解析 HTML/CSS、执行 JS、布局绘制都在这里。默认情况下，不同站点的页面分到不同 Renderer 进程，这叫 Site Isolation（站点隔离）。
- GPU 进程：把页面合成的图层交给显卡绘制。单独拆出来，是因为 GPU 驱动出问题不该拖垮页面。
- Network 进程：处理网络请求，DNS、TCP、TLS、HTTP 都在这里跑。
- 插件和扩展各自有自己的进程。

为什么不把所有页面塞进一个进程省内存？因为一个页面崩溃或者被攻破，其他页面就全陪葬。代价也明显：每个 Renderer 进程都有几十 MB 的基础开销，开 20 个标签页内存就上去了。Chrome 后来加了内存节省模式，长时间不用的标签页会被冻结甚至回收进程，点回去再重新加载。

站点隔离解决的是安全问题。Spectre 这类 CPU 侧信道攻击能让页面 JS 读到同进程里其他站点的数据，所以 Chrome 把跨站 iframe 也拆到独立进程。代价是进程数更多、内存更高，这个取舍 Chrome 选了安全。

## 渲染进程里的线程

一个 Renderer 进程内部，关键线程有这几条：

- Main Thread（主线程）：解析 HTML、构建 DOM 和 CSSOM、执行 JS、计算样式、布局、绘制指令生成，全在这条线程上排队。
- Compositor Thread（合成线程）：接收主线程生成的图层，负责滚动、缩放这类合成动作，决定每帧显示什么。
- Raster Thread（光栅线程）：把图层切成 tile（图块）交给 GPU 或者 CPU 栅格化成像素。
- Worker 线程：Web Worker、Service Worker 跑在独立线程，不占主线程。

主线程是瓶颈所在。JS 执行、样式计算、布局共用一条线程，任何一段长任务都会挡住后面的事。浏览器以 60fps 刷新时，一帧只有约 16.7ms，扣掉浏览器自身开销，JS 和布局最好控制在 10ms 以内。跑一段 200ms 的同步计算，中间的点击、输入、动画帧全部排队等，页面看起来就是冻住了。

```js
// 主线程被占满，点击和动画都要等这 500ms 跑完
const start = performance.now();
while (performance.now() - start < 500) {}
console.log("done");
```

但是滚动为什么有时候还能动？因为滚动可以由合成线程直接处理，不需要等主线程，前提是滚动不触发 JS 监听、页面也没有被主线程锁住。加了 `touchstart`、`wheel` 这类需要主线程响应的监听，滚动就得等主线程空出来，这也是 Chrome 默认把 document 上的 touch 监听当作 passive 的原因。

## 把重活挪出主线程

耗时计算有三种挪法，代价各不同。

第一种是切分任务，用 `setTimeout` 或者 `scheduler.yield()` 把大循环拆成小片，片与片之间让浏览器处理输入和绘制。实现简单，但是总耗时变长，代码也要改成状态机式的。

第二种是 Web Worker，计算放进独立线程，结果用 `postMessage` 传回来。主线程完全不卡，代价是数据要序列化拷贝，传一个 10MB 的数组过去再传回来，拷贝本身也要时间；Worker 里也不能碰 DOM。

```js
// main.js
const worker = new Worker("calc.js");
worker.postMessage({ numbers: bigArray });
worker.onmessage = (e) => {
  console.log("result:", e.data);
};

// calc.js
self.onmessage = (e) => {
  const result = e.data.numbers.reduce((a, b) => a + b, 0);
  self.postMessage(result);
};
```

第三种是把计算交给 CSS 动画和合成层，比如位移、透明度动画用 `transform` 和 `opacity`，合成线程自己就能跑，不惊动主线程。改 `width`、`top` 就不行，那要回主线程重新布局。

判断标准其实很简单：纯计算、数据量大，用 Worker；计算和 DOM 交织、拆不开，用切分；只是视觉动画，用 transform。

## 从输入 URL 到出像素，各进程怎么接力

把上面的分工串起来，一次页面加载大致这样走：地址栏输入回车，Browser 进程先判断是 URL 还是搜索词，然后通知 Network 进程发请求。DNS 查询、TCP 握手、TLS 握手在 Network 进程里完成，拿到 HTML 之后，Browser 进程确认导航，把数据交给对应的 Renderer 进程。

Renderer 的主线程边下载边解析 HTML，遇到 CSS 就下载并构建 CSSOM，遇到同步 script 就停下来等下载执行。DOM 和 CSSOM 都就绪后算样式、做布局、生成绘制指令，图层交给合成线程，光栅线程切块栅格化，最后 GPU 进程把像素送上屏幕。

整个过程里，网络慢不会冻住已打开的其他标签页，某个页面 JS 死循环也不会冻住地址栏，因为它们不在同一个进程。这就是多进程架构买到的东西。

## 坑

进程数不是越多越好。同站点打开多个标签页，Chrome 可能让它们共享一个 Renderer 进程，省内存，代价是其中一个卡死会连累同站的其他标签页。调试时看到两个标签页一起卡，先查是不是共用了进程。

另一个坑在 Worker：`postMessage` 传大对象走结构化克隆，深拷贝一份。频繁传几 MB 的数据，拷贝开销可能比计算本身还大。这个时候用 Transferable Objects（比如 ArrayBuffer）转移所有权，零拷贝，但是转移之后原线程就不能再用了。

还有 SharedArrayBuffer，多线程共享内存，性能最好，但是要求页面处于跨源隔离状态（COOP/COEP 响应头齐全），普通站点很难满足，选型时先确认部署环境能不能加这些头。

最后一条边界：上面说的是 Chrome 的实现。Firefox、Safari 的进程模型大方向一致，细节不同，比如 Safari 的 WebContent 进程划分粒度就不一样。写跨浏览器代码时，依赖「主线程忙会冻住交互」这个共性没问题，依赖具体的进程数量和隔离策略就不行了。
