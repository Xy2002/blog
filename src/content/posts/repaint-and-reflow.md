---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "重绘与重排"
slug: repaint-and-reflow
featured: false
draft: false
tags:
  - Browser
description: "改颜色只重绘，改宽高要重排。重排会连带后面元素一起算，是掉帧的主要来源；读写分离、用 transform 做动画能避开大部分。"
---

动画卡顿、滚动掉帧，排查到最后经常是两个词：重排（Reflow）和重绘（Repaint）。改个背景色和改个宽度，浏览器付出的代价完全不同，分清这两件事，优化才有方向。

## 先分清三件事

浏览器一帧里大致走三步：布局（Layout）算每个元素的位置和大小，绘制（Paint）把文字颜色边框画成像素，合成（Composite）把图层拼到屏幕上。

重排就是重新布局。元素的几何属性变了，宽高、位置、字体大小、内容增减，浏览器要重新算它和受影响元素的几何关系。重排之后必然重绘，因为位置变了像素要重画。

重绘是只重画不重新布局。改颜色、背景、阴影、visibility，几何没变，跳过布局直接重画。代价比重排小，但是大面积重绘（比如全屏渐变动画）照样吃 GPU。

只走合成是最便宜的。`transform` 和 `opacity` 的变化不触发布局也不触发绘制，合成线程直接处理，主线程忙的时候动画也能继续。

所以动画选属性的优先级很明确：能用 transform/opacity 就不用 width/top/left。位移动画用 `transform: translateX()` 代替改 `left`，缩放用 `transform: scale()` 代替改宽高，淡入淡出用 opacity 代替 visibility 切换加颜色变化。

## 什么操作触发重排

改几何相关的样式：width、height、margin、padding、border、font-size、display。增删 DOM 节点、改文本内容。窗口 resize、字体加载完成。这类操作本身不立刻重排，浏览器会把布局标记为脏，攒到下一帧统一算。

真正贵的是强制同步布局：写完样式马上读布局属性，浏览器为了给准确值，只能立刻把攒着的布局算完。

```js
// 差：每轮读写交替，100 个元素可能触发 100 次布局
boxes.forEach((box) => {
  box.style.width = box.offsetWidth + 10 + "px";
});

// 好：先全部读，再全部写，只布局一次
const widths = boxes.map((box) => box.offsetWidth);
boxes.forEach((box, i) => {
  box.style.width = widths[i] + 10 + "px";
});
```

会触发强制布局的读操作有一串：offsetWidth/offsetHeight、clientWidth、scrollTop、getBoundingClientRect、getComputedStyle 读布局值。记住原则就行：同一帧里先读后写，读写别交替。

## 批量改 DOM 的写法

一次要改很多节点，先让浏览器少算几遍。三种常见手法：

DocumentFragment 拼好一次插入，适合新增大批节点。

```js
const frag = document.createDocumentFragment();
items.forEach((item) => frag.appendChild(renderItem(item)));
list.appendChild(frag);
```

先 `display: none` 隐藏容器，改完再显示。隐藏期间的修改不触发布局，代价是隐藏和显示各触发一次重排，改动量小时不划算，改几百个节点时划算。注意 display:none 会让元素脱离渲染树，里面的输入框状态、滚动位置可能丢失。

用 class 一次切换样式，而不是逐个元素写内联样式。样式计算按规则匹配批量处理，比 JS 逐个写便宜，代码也干净。

```js
// 差
items.forEach((el) => (el.style.color = "red"));
// 好
container.classList.add("highlight");
```

## 动画和滚动场景

动画用 `requestAnimationFrame` 对齐刷新节奏，别用 setInterval 硬凑 16ms，rAF 回调里同样守读写分离。

滚动事件里读 scrollTop 再改样式，是掉帧重灾区。滚动处理函数要轻：记录位置，用 rAF 节流到每帧一次，样式改动只碰 transform/opacity。吸顶、视差这类效果，优先用 CSS 的 position: sticky 和 transform 实现，能不进 JS 就不进。

`will-change` 能提前把元素提升为独立图层，动画时不用重绘其他内容。代价是每个图层都占内存，满屏元素都加 will-change，内存爆了反而更卡。只给真正要动的元素加，动画结束移除。

还有 content-visibility，首屏外的长内容可以让浏览器跳过渲染，滚动到附近再画：

```css
.section {
  content-visibility: auto;
  contain-intrinsic-size: 0 600px;
}
```

长文章、长列表页面收益明显。坑是 contain-intrinsic-size 估不准，滚动条会跳，锚点定位也可能偏，估值要接近真实高度。

## 怎么定位是哪一步慢

DevTools 的 Performance 面板录一段，看主线程火焰图：紫色的 Layout 块又多又长是重排问题，绿色的 Paint 块大是重绘问题，黄色长条是 JS 本身慢。Rendering 面板打开 Paint flashing，页面上闪绿的区域就是在重绘，滚动时整屏闪绿，说明有大面积重绘在发生，多半是固定定位元素带阴影或者背景图在跟着滚。

一个判断顺序：先看有没有强制同步布局（Performance 里会标出来），再看重排范围是不是过大（改一个元素连带全页布局，通常是布局结构太深或者用了 table 布局），最后看重绘面积。

## 坑

`visibility: hidden` 和 `display: none` 的代价不同：前者只重绘（位置还占着），后者重排（元素脱离布局，后面元素补位）。频繁切换显示状态的小元素用 visibility 或者 opacity，整块内容增删用 display。

读取动画中的元素位置也要小心，getBoundingClientRect 每帧读一次没问题，读完立刻写样式再读，就是强制布局循环。

最后说边界：重排重绘的优化有上限。节点数上万的页面，布局本身就贵，写法再讲究也压不下去，这个时候要减节点，虚拟列表、分页、懒加载才是正解。先确认瓶颈是写法问题还是规模问题，再决定动哪。
