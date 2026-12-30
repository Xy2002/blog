---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "CSSOM"
slug: cssom
featured: false
draft: false
tags:
  - Browser
description: "CSSOM 是 CSS 在浏览器里的树形表示，JS 能读能改。它构建完之前页面不渲染，读样式还可能强制同步布局，这两个坑最常见。"
---

改一个元素的颜色，为什么有时候页面闪一下，有时候完全没反应？读 `element.style.color` 为什么读不到样式表里写的值？这些问题都绕不开 CSSOM。

CSSOM（CSS Object Model）是 CSS 在浏览器内部的树形表示。DOM 让 JS 能读写文档结构，CSSOM 让 JS 能读写样式，两棵树合并之后才有渲染树。

## CSS 怎么变成 CSSOM

浏览器下载 CSS 字节流，按编码解码，切成 token，再解析成规则节点，组装成树。举个例子：

```css
body { font-size: 16px; }
p { color: red; }
p span { display: none; }
```

解析完的 CSSOM 里，body、p、p span 各是一个规则节点，节点下面挂着声明。继承关系也在这个时候确定：p 里的 span 没写 font-size，就继承 body 的 16px。

和 DOM 解析最大的不同是，CSSOM 构建阻塞渲染。DOM 可以边下载边解析边画，CSS 不行，因为样式规则会互相覆盖，拿到全部 CSS 之前算不出任何元素的最终样式。head 里放一份 200KB 的 CSS，网络慢的时候白屏就这么来的。

还有个连带效应：script 执行前要等前面的 CSSOM 构建完，因为脚本可能读样式。所以 CSS 不只阻塞渲染，还阻塞它后面的 JS。把关键 CSS 内联进 HTML、非关键 CSS 异步加载，优化的就是这一段。

## 用 JS 读样式：三种读法读到的不是一回事

读样式有三个入口，读到的东西完全不同，混用是常见 bug 来源。

`element.style` 读的是内联样式，也就是 style 属性里写的东西。样式表里写的规则，这里读不到，返回空字符串。

```js
// CSS 里写了 p { color: red }
p.style.color; // ""，读不到
p.style.color = "blue"; // 写入内联样式，优先级最高
```

`getComputedStyle(element)` 读的是最终计算值，样式表、继承、默认值全算进去，返回的还是解析后的绝对值：`width: 50%` 读出来是具体的 px，`color: red` 读出来是 `rgb(255, 0, 0)`。

```js
const styles = getComputedStyle(p);
styles.color; // "rgb(255, 0, 0)"
styles.width; // "320px" 这类绝对值
```

`document.styleSheets` 读的是样式表本身，能遍历每条规则，也能增删规则。跨域样式表读 `cssRules` 会抛 SecurityError，CDN 上的 CSS 想用 JS 改规则，先确认同源或者 CORS 配置。

```js
const sheet = document.styleSheets[0];
sheet.insertRule(".highlight { background: yellow; }", sheet.cssRules.length);
sheet.deleteRule(0);
```

怎么选？判断元素实际显示成什么样，用 getComputedStyle；临时改单个元素，用 element.style 或者切 class；批量改一类元素的样式，改样式表规则或者切根节点的 class，比逐个元素写内联样式干净。

## 改样式的几种方式，代价不同

直接写 `element.style.width = "200px"`，浏览器要重新计算这个元素的样式，可能触发布局。一帧里改几百个元素，每个都写一次内联样式，样式重算的开销就堆起来了。

切 class 是更常见的做法：

```js
// 差：逐个写内联样式
items.forEach((el) => (el.style.display = "none"));

// 好：切一个 class，样式写在 CSS 里
container.classList.add("collapsed");
```

```css
.collapsed .item { display: none; }
```

好处不只是性能，样式和逻辑分开，后面改视觉不用动 JS。代价是 class 名和 CSS 要保持同步，组件化框架里一般用状态驱动 class，这条路走得通。

CSS 变量（Custom Properties）是第三种，改一个变量，引用它的所有元素一起变，主题切换常用：

```css
:root { --bg: #fff; }
[data-theme="dark"] { --bg: #111; }
body { background: var(--bg); }
```

```js
document.documentElement.dataset.theme = "dark";
```

变量值在运行时解析，改变量会触发引用处重新计算样式。页面里几千个元素都引用同一个变量，切换时样式重算范围很大，低端机上能感觉到卡顿。主题切换这种低频操作无所谓，拿变量做高频动画就要小心了。

## 坑：读样式可能强制同步布局

这是 CSSOM 相关最贵的坑。写完样式马上读布局属性，浏览器为了给出准确值，只能立刻同步完成样式计算和布局，这叫强制同步布局（Forced Synchronous Layout），也叫 layout thrashing。

```js
// 差：读写交替，每一轮都强制布局
boxes.forEach((box) => {
  box.style.width = box.offsetWidth + 10 + "px";
});

// 好：先全部读完，再全部写
const widths = boxes.map((box) => box.offsetWidth);
boxes.forEach((box, i) => {
  box.style.width = widths[i] + 10 + "px";
});
```

100 个元素，前一种写法可能触发 100 次布局，后一种只有 1 次。触发强制布局的读操作包括 offsetWidth、offsetHeight、getBoundingClientRect、getComputedStyle 读布局相关属性等。DevTools 的 Performance 面板里，这类问题会标成紫色的 Layout 块，堆在一起就是它。

另一个坑是选择器复杂度。CSSOM 匹配规则时从右往左匹配，`.a .b .c span` 这种深层后代选择器，浏览器要对每个 span 往上找祖先。现代浏览器优化得不错，普通页面不用为这个焦虑；但是通配符 `*` 加属性选择器扫全文档的写法，在节点上万的页面里确实能测出差距。

## 边界

CSSOM 是浏览器内部结构，JS 能碰到的只是暴露出来的 API，拿不到完整的树。想知道某个元素最终为什么是这个样式，用 DevTools 的 Computed 面板看来源，比在代码里遍历 styleSheets 靠谱。

还有一条：CSS 解析容错性很强，写错一条声明，浏览器跳过那一条继续解析后面的，不会整份样式表失效。排查「样式没生效」时，先看 DevTools 里那条规则是不是被划掉了，很多时候是属性名拼错或者值不合法被直接丢弃，CSSOM 里根本没有它。
