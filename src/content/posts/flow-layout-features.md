---
author: Marshall
pubDatetime: 2026-03-19T07:47:34Z
title: "Flow Layout(流式布局)的特性"
slug: flow-layout-features
featured: false
draft: false
tags:
  - CSS
description: "Flow Layout 里内联元素之间的换行缩进会变成真实间距，元素重叠时内容又总浮在背景上面，两个现象都来自它把元素当文字排版的规则。"
---

三张图片并排，宽度都写死 100px，容器 300px，怎么算都该严丝合缝，实际渲染出来图片之间有几像素的缝，第三张还被挤到了下一行。CSS 里没写任何 margin，缝隙是 HTML 里的换行和缩进变出来的。

## 空格敏感

内联元素在 Flow Layout 里按文字排版，元素之间的空白字符（换行、空格、缩进）会被折叠成一个空格，和段落里单词之间的空格是同一个东西。看这段 HTML：

```html
<img src="cat.jpg" width="100" alt="Cat photo" />
<img src="cat.jpg" width="100" alt="Cat photo" />
<img src="cat.jpg" width="100" alt="Cat photo" />
```

三张图之间各有一个换行加缩进，渲染成两个空格的宽度。空格多宽取决于父元素的 font-size，16px 字号下大约 4px 一个。三张图实际占用 100×3 + 4×2 = 308px，容器只有 300px，第三张就折行了。

![courses.joshwcomeau.com_css-for-js_01-rendering-logic-1_09-flow-layout (2).png](https://bucket.naiquoy.com/2024/07/434ed04402e6a24b94f527298e54cc2e.png)

把标签之间的空白删干净，缝隙消失：

```html
<img src="cat.jpg" width="100" alt="Cat photo" /><img src="cat.jpg" width="100" alt="Cat photo" /><img src="cat.jpg" width="100" alt="Cat photo" />
```

![courses.joshwcomeau.com_css-for-js_01-rendering-logic-1_09-flow-layout (3).png](https://bucket.naiquoy.com/2024/07/4a0e909bbc667f1ac8dde3e00f227dd8.png)

但是这样写 HTML 没法看，格式化工具一跑又加回来。浏览器分不清哪个空格是段落里的词距、哪个是代码缩进，它只能一视同仁。注意块级元素之间没有这个问题：两个 div 之间的换行不产生任何间距，因为块级排版不处理空白文本。空格敏感只发生在内联级元素之间，`inline-block` 也算在内，导航项、标签列表用 inline-block 时都会碰到。

## 解法对比

四种常见解法，适用面差别很大。

换 Flexbox 或 Grid 是最干净的。其他布局模式完全忽略元素之间的空白文本，间距改由 `gap` 精确控制，HTML 该怎么缩进怎么缩进。横排组件本来就该用 Flexbox，这是顺手把根源切掉。

父元素 `font-size: 0` 让空格宽度变 0，子元素再把字号设回来。老代码里常见，缺点是子元素字号要逐个恢复，用 em 的地方还会连锁出错。现在有 Flexbox，这个写法基本可以退役，只在不能改布局模式的遗留代码里用。

删空白或用注释衔接（`</span><!-- --><span>`）能解决问题，但是和代码格式化工具打架，团队协作时迟早被改回去。

负 margin 抵消空格宽度，`margin-right: -4px` 这种。空格宽度随 font-size 和字体变化，换个字体数值就对不上，属于硬编码 hack，别用。

判断很直接：能改布局模式就换 Flexbox，改不了才考虑 font-size: 0，删空白和负 margin 都不推荐。

## 重叠时谁在上面

再来看看 Flow Layout 的另一个特性：元素重叠时的绘制顺序。两个盒子用负 margin 拉到一起，都不写定位：

```html
<style>
  .box {
    width: 50px;
    height: 50px;
    border: 3px solid;
    background: silver;
  }
  .second.box {
    margin-top: -30px;
    margin-left: 20px;
    background: hotpink;
  }
</style>

<div class="first box"></div>
<div class="second box"></div>
```

![截屏2024-09-19 16.07.04.png](https://bucket.naiquoy.com/2024/09/aaf2c511f74c830f120ada18476d4c37.png)

第二个盒子盖在第一个上面，符合直觉：DOM 顺序靠后的后绘制，自然在上层。但是给盒子加上文字，情况就变了：

```html
<style>
  .box {
    width: 50px;
    height: 50px;
    border: 3px solid;
    background: silver;
    font-size: 2rem;
    text-align: center;
  }
  .second.box {
    margin-top: -30px;
    margin-left: 20px;
    background: hotpink;
  }
</style>

<div class="first box">A</div>
<div class="second box">B</div>
```

![截屏2024-09-19 16.06.44.png](https://bucket.naiquoy.com/2024/09/2f9a1b6b3d0f62a3860e85b4ad8e1d2d.png)

第一个盒子的背景被盖住了，但是字母 A 还浮在最前面，压在粉色背景上。原因是 Flow Layout 里背景和内容分开绘制：先画所有块级盒子的背景和边框，再画内联内容。内容永远在背景层之上，所以 A 不会被第二个盒子的背景遮住。

这个设计对阅读友好：文字不会被后面元素的背景吞掉。但是做视觉叠层时它会出乎意料，想让一个色块完整盖住下面的文字，负 margin 叠 Flow 元素做不到，文字总会透出来。

## 三条层叠规律

把定位布局也算进来，默认情况下（不写 z-index）规律是三条：

1. 兄弟元素都在 Flow Layout 里：背景按 DOM 顺序叠，后写的在上；内容整体浮在所有背景之上
2. 一个兄弟用了定位布局（`position: relative/absolute/fixed`）：定位的那个压在非定位的上面，不管 DOM 顺序
3. 两个兄弟都用了定位布局：DOM 顺序决定谁在上，内容不再单独浮到前面

第二条最常用：给元素加 `position: relative`，它就跳到非定位兄弟的上面，连 z-index 都不用写。反过来，z-index 只对定位元素（以及 flex/grid 的子元素）生效，给普通 Flow 元素写 `z-index: 999` 没有任何效果，这是「z-index 不生效」最常见的版本。写了还不生效的另一种情况是父元素创建了层叠上下文，子元素的 z-index 只在父级内部比较，数值再大也出不了父级的层级，这时候要改的是父元素那一层。

边界收个尾：Flow Layout 的空格和绘制顺序都不是 bug，是文字排版规则的延伸。横排组件切 Flexbox 避开空格问题，叠层需求用定位加 z-index，别在 Flow 布局里跟绘制顺序较劲。
