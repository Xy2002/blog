---
author: Marshall
pubDatetime: 2026-03-19T07:44:36Z
title: "边距折叠(Margin Collapse)"
slug: margin-collapse
featured: false
draft: false
tags:
  - CSS
description: "从设计初衷来看，边距坍塌是为了让连续的文本内容（如段落、标题）之间的垂直间距看起来更自然和符合排版习惯。如果没有坍塌，连续段落间的间距会是上一个段落的 margin-bottom 加上下一个段落的 m…"
---

## 为什么存在边距坍塌？

从设计初衷来看，边距坍塌是为了让连续的文本内容（如段落、标题）之间的垂直间距看起来更自然和符合排版习惯。如果没有坍塌，连续段落间的间距会是上一个段落的 `margin-bottom` 加上下一个段落的 `margin-top`，这可能会导致间距过大，不美观。

## 边距发生折叠的情况

边距发生折叠有以下规则：

1. Only vertical margins collapse(只有垂直边距会折叠)
2. Margins only collapse in Flow layout(边距仅在流式布局中发生折叠)
3. Only adjacent elements collapse(仅相邻元素折叠)
4. The bigger margin wins(更大的 margin 获胜)
5. Nesting doesn't prevent collapsing(嵌套不能防止折叠)

### Only Vertical Margins Collapse

**只有垂直边距会发生折叠**，水平边距（margin-left 和 margin-right）不应该折叠，但是通过修改书写模式（例如: `writing-mode: vertical-lr`）可以让水平边距发生折叠，因此，准确的来说，是块级方向的 margin 会发生折叠。

> **书写模式**
> CSS 赋予我们切换书写模式的能力，这样块级元素就会水平堆叠而不是垂直堆叠。  
> 当块级元素水平堆叠时，这个规则翻转：现在，水平外边距会折叠，但垂直外边距不会。

### Margins Only Collapse in Flow Layout

**边距只在流式布局中折叠**，边距折叠是流式布局特有的。如果你在一个 display: flex 的父元素内有子元素，这些子元素的外边距将不会折叠。

### Only Adjacent Elements Collapse

**仅相邻元素折叠**，这里举一个例子：有一个常见的做法：使用`<br />`标签（换行）来增加块级元素之间的空间。然而，这种做法实际上会对边距折叠产生不利影响。这是因为`<br />`标签虽然是透明的并且不占据空间，但它仍然是一个元素，存在于 DOM 中。当它被放置在两个块级元素之间时，它会阻止这些元素的垂直边距进行折叠。

```HTML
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

### The Bigger Margin Wins

**更大的边距作为折叠后的边距值**，上面提到的边距折叠现象。边距折叠是指当两个或多个垂直边距相遇时，它们不会简单地相加，而是会合并成一个单一的外边距，如果两个相遇的边距大小不一样，那么这个外边距的值是相遇外边距中最大的那个值。

具体来说，当一个元素（比如"Paragraph One"）的底部外边距（margin-bottom）是 72px，而另一个元素（比如"Paragraph Two"）的顶部外边距（margin-top）是 24px 时，它们之间的空间不会是 96px（72px + 24px），而只会是 72px。这是因为在垂直方向上，外边距折叠的规则是取两个相遇外边距的最大值。

### Nesting Doesn't Prevent Collapsing

**嵌套不能防止边距**，折叠边距是用来增加兄弟元素之间的距离的。 它并不是用来增加一个子元素与其父元素的边界框之间的间隔；那是 padding 的作用。

边距是元素周围透明的空间，**总是尝试增加兄弟元素之间的距离**，这意味着边距的主要作用是将元素推离其他元素，从而增加它们之间的空间，所以可能会将边距应用于父元素，而不是子元素，也就是说，子元素会将边距传递给父元素。

举个例子：

```HTML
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

## 边距不发生折叠的情况

### Blocked by Padding or Border

可以将 padding/border 想象为一道墙壁；如果它**位于两个边距之间**，它们就无法折叠，因为有一个障碍物存在。

![截屏2024-08-02 17.07.54.png](https://bucket.naiquoy.com/2024/08/364177950ddf89517d324c184aadbfb7.png)

![截屏2024-08-02 17.06.37.png](https://bucket.naiquoy.com/2024/08/e9174bded257e6b9a014543482a70934.png)

### Blocked by a Gap

两个边界之间的空白区域阻止它们发生折叠。

![截屏2024-08-02 17.23.54.png](https://bucket.naiquoy.com/2024/08/6e5dcb479fef97f44cfe50f30bac1d68.png)

### Blocked by a Scroll Container

如果父元素创建了一个滚动容器，例如使用 overflow: auto 或 overflow: hidden 声明，那么当边距位于滚动容器的两侧时，它将禁用边距折叠效果，因为产生了BFC(block formatting context)。

## 特殊的边距折叠方式

### Margins Can Collapse in the Same Direction

**即使在相同的方向上，边距也可能发生折叠。**

![截屏2024-08-02 18.07.25.png](https://bucket.naiquoy.com/2024/08/2f3d65fb90cf12213d5b591b4a0ba810.png)

这是对之前规则的扩展。子边距被"吸收"到父边距中。二者合并，并遵循我们到目前为止看到的边距折叠规则（例如，最大的获胜）。

这里来看一个例子：

```HTML
<style>
  .blue {
    background-color: lightblue;
  }
  .pink {
    background-color: lightpink;
  }

  p {
    margin-top: 32px;
  }
</style>

<section class="blue">
  <p>Paragraph One</p>
</section>
<section class="pink">
  <p>Paragraph Two</p>
</section>
```

![截屏2024-08-02 18.24.29.png](https://bucket.naiquoy.com/2024/08/8f4b5b0ff21f27f8eb0b88c99c429707.png)  
上面的代码按照期望，情况应该是这样的：

![截屏2024-08-02 18.26.37.png](https://bucket.naiquoy.com/2024/08/eb0ef2d221bf708b50c3cf807eced117.png)

这些 `<section>` 标签根本没有边距，意图似乎是增加每个框顶部的空间，给 Paragraph 留出一些喘息的空间。

但关键是，0 像素的边距仍然是可折叠的边距，section 的 0 像素边距和 Paragraph 的 32 像素边距发生了折叠，导致 section 的 margin 是 Paragraph 的 32 像素。

### More Than Two Margins Can Collapse

多个边距会发生折叠，并不限制于两个边距，如图：

![截屏2024-08-02 18.32.03.png](https://bucket.naiquoy.com/2024/08/7ea7bed9945504361a9c9ac1aa8dd8b8.png)

这张图是前面规则的结合:

-   兄弟元素可以合并相邻的外边距（如果第一个元素具有 margin-bottom，而第二个元素具有 margin-top）
-   父元素和子元素可以在相同方向上合并边距

### Negative Margins

负边距会将元素向相反的方向拉动。具有负 margin-top 的同级元素可能会与邻居重叠。

![截屏2024-08-02 18.34.46.png](https://bucket.naiquoy.com/2024/08/a4114b2d653e96ce4dd3a5e4507db4d4.png)

负边距是如何折叠的呢？实际上，与正边距相比，它们非常相似！负边距将共享一个空间，这个空间的大小由最大的负边距来决定。在这个例子中，元素之间重叠了 75px，因为更负的边距（-75px）比另一个边距（-25px）更重要。

![截屏2024-08-02 18.36.36.png](https://bucket.naiquoy.com/2024/08/72fec604a43327fb39c8400e18c71f6d.png)

当混合负边距和正边距时会怎样呢？在这种情况下，边距是由两个边距进行相加的。在这个例子中，-25px 的负边距和 25px 的正边距相互抵消，并没有任何效果，因为-25px + 25px = 0。如果是-50px 和 25px，-25px 和 50px，那他们最后的结果分别是-50+25 = -25px，-25+50 = 25px。负边距和正边距会发生抵消。

![截屏2024-08-02 18.37.31.png](https://bucket.naiquoy.com/2024/08/57950926d1fe1420c246ac7d253a62da.png)

### Multiple Positive and Negative Margins

这是最重要的一节，是所有规则的合集。

当多个边距争夺空间，并且还有负边距的情况该怎么计算？

如果涉及到 2 个以上的边距，则算法如下：

-   正值的所有边距合并在一起（例如，10px 和 50px 合并成单个 50px 边距）。
-   所有的负边距合并在一起（例如 -20px 和 -30px 合并成一个 -30px 边距）。
-   把这两个数相加起来（50px + -30px = 20px）。

这里举一个例子：

```HTML
<style>
  header {
    margin-bottom: -20px;
  }

  header h1 {
    margin-bottom: 10px;
  }

  section {
    margin-top: -10px;
  }

  section p {
    margin-top: 30px;
  }
</style>

<header>
  <h1>My Project</h1>
</header>
<section>
  <p>Hello World</p>
</section>
```

`header` 和 `header h1` 的 `margin-bottom` 相加结果为 -10px， `section` 和 `section p` 相加结果为 20px，然后将-10 和 20 相加得到 10px，因此 `header` 和 `section` 的边距最终为 10px。
