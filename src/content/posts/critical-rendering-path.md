---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "关键渲染路径"
slug: critical-rendering-path
featured: false
draft: false
tags:
  - Browser
description: "HTML 下载完了页面还是白屏，通常卡在 CSS 或同步脚本上。关键渲染路径就是从拿到 HTML 到第一帧像素上屏的这条链，优化先动它。"
---

服务器 200ms 就把 HTML 返回了，页面却白屏了 2 秒，问题出在哪？大概率是 head 里有一份大 CSS 没下载完，或者一个同步 script 挡在前面。HTML 到手只是开始，浏览器还要走完一串步骤才能画出第一帧像素，这条链就叫关键渲染路径（Critical Rendering Path）。

理解这条链的用处很实际：首屏慢的时候，能判断卡在哪一步，该删资源、该改加载方式，还是该拆代码。

## 五个步骤

关键渲染路径大致五步：构建 DOM、构建 CSSOM、合成渲染树、布局、绘制。JS 执行会插进来打断它，这是后面要讲的重点。

### DOM

浏览器拿到 HTML 字节流，先按编码转成字符，再切成 token（标签、属性、文本），最后组装成 DOM 树。解析是流式的，下载多少解析多少，不用等整个文件下完。

```html
<body>
  <p>Hello <span>World</span></p>
  <div><img src="a.png"></div>
</body>
```

这段 HTML 对应的 DOM 树里，body 下有 p 和 div 两个子节点，p 里面还有文本节点和 span。节点越多，后面每一步的开销越大。首屏 DOM 控制在几百到一两千个节点比较健康，一个页面塞 5000 个节点，布局和样式计算都会明显变慢。

### CSSOM

CSS 文件同样被解析成树，叫 CSSOM（CSS Object Model）。和 DOM 不同，CSSOM 构建是阻塞渲染的：CSS 没解析完，浏览器不会画任何东西。原因不难理解，先画无样式的内容、CSS 到了一闪变成有样式，就是 FOUC（Flash of Unstyled Content），体验更差，浏览器宁可等。

还有个细节，CSS 规则之间会互相覆盖，浏览器必须拿到全部 CSS 才能算出每个元素的最终样式，所以不存在「先画一半」。

### 渲染树

DOM 和 CSSOM 合并成渲染树（Render Tree），只包含要显示的节点。`display: none` 的元素不在渲染树里，它的子元素也不在；`visibility: hidden` 的元素在，因为它还占着位置，只是看不见。

### 布局

布局（Layout）算每个节点在屏幕上的确切位置和大小。视口宽度、字体大小、图片尺寸都会影响结果。图片没写宽高，加载完才知道尺寸，就会把下面的内容顶下去，这就是 CLS（Cumulative Layout Shift）的主要来源之一。给 img 写上 width/height 或者 CSS 的 aspect-ratio，浏览器提前留好位置，这个问题就没了。

### 绘制

绘制（Paint）把布局结果变成像素。文字、颜色、边框、阴影各画各的，复杂的页面会拆成多个图层（layer），最后由合成（Compositing）拼到一起显示。图层拆得越多，内存占用越高，`will-change` 乱用就是这么把内存吃掉的。

## JS 为什么能挡住渲染

解析 HTML 遇到普通 script 标签，浏览器停下解析，先下载脚本、执行完，再继续。原因是脚本可能用 `document.write` 或者直接操作已经解析好的 DOM，浏览器没法假设它不影响后面的内容。

更麻烦的是，脚本执行前还要等它前面的 CSS 下载解析完，因为脚本可能读元素的样式。于是链条变成：CSS 阻塞 JS，JS 阻塞 DOM 解析，DOM 没解析完就没法渲染。一份 300KB 的 CSS 加一个同步脚本，白屏 2 秒完全可能。

三种脚本加载方式，差别就在这里：

```html
<!-- 同步：下载和执行都阻塞解析 -->
<script src="a.js"></script>

<!-- async：下载不阻塞，下载完立刻执行，执行时阻塞解析 -->
<script async src="b.js"></script>

<!-- defer：下载不阻塞，等 HTML 解析完、DOMContentLoaded 前按顺序执行 -->
<script defer src="c.js"></script>
```

怎么选？业务代码有依赖顺序、要操作 DOM，用 defer；统计、广告这类独立脚本，用 async；同步脚本只留给极少数必须在渲染前执行的场景，比如防闪烁的主题初始化，而且代码要小。

## 优化的顺序

优化关键渲染路径，先处理阻塞最久的资源，用 DevTools 的 Network 面板看瀑布图，谁挡在首帧前面一目了然。常见手法按收益排。

内联关键 CSS。把首屏用到的样式直接写进 head 的 style 标签，省掉一次 CSS 请求的往返。代价是 HTML 变大、CSS 不能单独缓存。首屏样式几 KB 时划算，几十 KB 就别内联了，HTML 本身会变成瓶颈。

非关键 CSS 异步加载。用 `rel="preload"` 加 onload 切换，或者 media 属性技巧，让打印样式、首屏外样式不阻塞渲染。

```html
<link rel="preload" href="below-fold.css" as="style"
      onload="this.rel='stylesheet'">
```

预连接。页面要从第三方域名加载字体、脚本时，提前建好连接，省掉 DNS+TCP+TLS 的时间，跨域场景通常能省 100ms 以上。

```html
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
```

减小资源体积。CSS 和 JS 压缩、Tree Shaking、按路由拆包，都是老生常谈，但是对关键路径的收益最直接：阻塞渲染的字节少了，白屏时间就短了。

## 几个容易踩的坑

`@import` 写在 CSS 里会串行加载：主 CSS 下载完才发现还要下另一个，关键路径被拉长一截。构建工具打包合并掉，或者改成多个 link 标签并行下载。

字体是隐形阻塞。自定义字体没加载完时，文字可能不可见（FOIT）或者先用系统字体顶上再换（FOUT）。`font-display: swap` 能让文字先显示，代价是字体到了会跳一下。首屏标题字体值得 preload，正文字体一般 swap 就够。

还有 SSR 和预渲染的取舍。服务端直接返回完整 HTML，DOM 构建快，首帧早；但是 JS 包还要下载执行才能交互，FCP 好看、INP 可能难看。纯 CSR 首帧慢，但是交互就绪时间未必更差。选哪种看页面性质：内容型页面优先 SSR，强交互应用先保证 JS 体积和执行时间。

最后说边界：关键渲染路径只管首帧。首帧之后滚动卡不卡、点击响应快不快，是长任务和重排重绘的问题，优化手段完全不同，别拿首屏的指标去解释交互卡顿。
