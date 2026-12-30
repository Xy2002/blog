---
author: Marshall
pubDatetime: 2026-03-19T07:44:36Z
title: "边距折叠(Margin Collapse)"
slug: margin-collapse
featured: false
draft: false
tags:
  - CSS
description: "上下两个段落各写 32px 的 margin，实际间距只有 32px 不是 64px；边距折叠只发生在 Flow Layout 的块方向，嵌套也挡不住，padding 和 BFC 能挡。"
---

两个段落，上面那个 `margin-bottom: 32px`，下面那个 `margin-top: 32px`，量一下间距，是 32px，不是 64px。两个 margin 相遇后合并成一个，这就是边距折叠（margin collapse）。

这个设计来自排版习惯。连续段落、标题和正文之间，间距应该由相邻双方中「要求更大」的那一方决定。如果简单相加，每段上下各写 24px，段间距就变成 48px，标题再叠一层更大。折叠之后，每种元素声明自己需要的最小呼吸空间，实际间距取最大值，排版结果稳定得多。理解成「margin 是元素对周围空间的最低要求」而不是「元素自带的一圈空白」，后面的规则就都顺了。

## 五条规则

折叠发生要同时满足几个条件，拆开看是五条。

只有块方向的 margin 折叠。默认书写模式下块方向是垂直的，所以 `margin-top` 和 `margin-bottom` 折叠，`margin-left`、`margin-right` 相加。改 `writing-mode: vertical-lr` 之后块方向变水平，折叠的就换成左右 margin。准确说法是块方向折叠，垂直只是默认情况。

只在 Flow Layout 里折叠。Flexbox 和 Grid 的子元素之间 margin 不折叠，各写 16px 就是 32px 间距。组件内部用 Flexbox 加 `gap` 时完全不用考虑折叠，这也是现代布局里折叠问题变少的原因：它只剩在文章排版和普通块级堆叠里出现。

只有相邻的 margin 折叠。中间隔了任何东西，哪怕是一个 `<br />`，折叠就断了：

```html
<style>
  p {
    margin-top: 32px;
    margin-bottom: 32px;
  }
</style>

<p>Paragraph One</p>
<br />
<p>Paragraph Two</p>
```

`<br />` 不占视觉空间，但是它在 DOM 里是一个元素，两个段落的 margin 不再相邻，于是相加，间距变成 64px 还多一行行高。用 `<br />` 撑间距本来就是坏习惯，这里多一个理由不用它。

大的那个赢。`margin-bottom: 72px` 遇上 `margin-top: 24px`，结果是 72px，不是 96px。两个一样大就是那个值本身。

嵌套挡不住折叠。这条最反直觉。子元素的 margin 会穿过父元素，和父元素外面的 margin 合并：

```html
<style>
  p {
    margin-top: 48px;
    margin-bottom: 48px;
  }
</style>

<div>
  <p>Paragraph One</p>
</div>
<p>Paragraph Two</p>
```

![截屏2024-08-02 16.59.28.png](https://bucket.naiquoy.com/2024/08/f97197a71eadef3fc43e93f01df7da93.png)

div 里段落的 `margin-top: 48px` 不会把段落从 div 顶部推开 48px，而是穿出去变成 div 自己的上边距，段落贴着 div 顶部。原因还是那句理解：margin 是用来拉开和兄弟元素的距离的，不是用来在父子之间留白的，父子留白是 padding 的活。子元素的 margin 找不到相邻兄弟，就一路向上合并到父元素身上。

同方向也能折叠，是这条规则的延伸：

```html
<style>
  .blue { background-color: lightblue; }
  .pink { background-color: lightpink; }
  p { margin-top: 32px; }
</style>

<section class="blue">
  <p>Paragraph One</p>
</section>
<section class="pink">
  <p>Paragraph Two</p>
</section>
```

![截屏2024-08-02 18.24.29.png](https://bucket.naiquoy.com/2024/08/8f4b5b0ff21f27f8eb0b88c99c429707.png)

section 没写 margin，段落的 `margin-top: 32px` 穿到 section 上，两个 section 之间出现 32px 间距，段落却贴着 section 顶部，背景色区域里没有预期的留白。0 也是可折叠的 margin，0 和 32 折叠取 32。想要背景色块内部有留白，给 section 写 `padding-top`，或者用下面挡折叠的办法。

多个 margin 可以一起折叠，不限于两个。兄弟之间、父子之间串成一条链，整条链取最大值。空的块级元素上下 margin 还会自己和自己折叠，一个空 div 写 `margin: 32px 0`，实际只占 32px 高度空间，不是 64px。

## 什么能挡住折叠

padding 和 border 能挡。它们像一道墙隔在两个 margin 之间，margin 不再相邻。父元素加 `padding-top: 1px`，子元素的 margin 就出不去了。但是拿 1px padding 当 hack 会让尺寸计算多出 1px，设计稿对齐时是个隐患，能用 padding 正常留白就别用它当挡板。

两个 margin 之间有实际内容能挡，这就是「相邻」那条规则的另一面。

滚动容器和 BFC 能挡。父元素写 `overflow: auto` 或 `overflow: hidden`，会创建块格式化上下文（BFC），子元素 margin 被关在里面。现在更推荐 `display: flow-root`，同样创建 BFC，但是不裁剪内容、没有滚动条副作用，语义就是「这个盒子独立排版」。挡父子 margin 穿透，flow-root 是首选；overflow 系列留给真的需要裁剪或滚动的场景。

换布局模式也能挡。父元素改 `display: flex` 或 `grid`，子元素 margin 不再折叠。但是为了挡折叠去改布局模式，等于换了一整套排版规则，子元素的宽度、对齐全变，只在本来就该用 Flexbox 的组件里顺带享受这个好处。

## 负 margin 怎么算

负 margin 把元素往反方向拉，可以和邻居重叠。折叠规则对负数同样适用，分三种情况算。

两个都是正数，取最大值。两个都是负数，取绝对值最大的那个：-25px 遇上 -75px，结果 -75px，重叠 75px。一正一负，相加：25px 加 -25px 等于 0，间距消失；50px 加 -25px 等于 25px；25px 加 -50px 等于 -25px，元素重叠 25px。

多个 margin 混合时，算法是正数里取最大、负数里取最小（最负），两个结果相加。比如一条链上有 10px、50px、-20px、-30px，正数取 50，负数取 -30，合计 20px。

拿一个嵌套例子验算：

```html
<style>
  header { margin-bottom: -20px; }
  header h1 { margin-bottom: 10px; }
  section { margin-top: -10px; }
  section p { margin-top: 30px; }
</style>

<header>
  <h1>My Project</h1>
</header>
<section>
  <p>Hello World</p>
</section>
```

四条 margin 串成一条链：-20、10、-10、30。正数最大 30，负数最小 -20，相加得 10px，header 和 section 之间最终间距 10px。原文把 header 侧和 section 侧分开算再相加，结果一样，但是按整条链算更不容易错。

## 实际怎么写

文章排版里折叠是好事，顺着它写：段落只写 `margin-bottom`，标题写 `margin-top` 大、`margin-bottom` 小，间距自动取大者，不用逐个算总和。单方向 margin 是个好习惯，只给元素写下边距，折叠与否结果都可预测。

组件布局里折叠是麻烦，绕开它：容器用 Flexbox 或 Grid 加 `gap` 控制间距，子元素不写 margin；需要留白的地方用 padding。真在 Flow Layout 里被父子穿透坑了，父元素加 `display: flow-root` 或改 padding，二选一。

排查间距对不上时，先量实际值再对照：等于两个 margin 中较大的那个，是折叠；等于两者之和，是没折叠，查中间是不是隔了元素、父级是不是 flex/grid；间距出现在父元素外面而不是里面，是子 margin 穿透，查父级有没有 padding、border 或 BFC。
