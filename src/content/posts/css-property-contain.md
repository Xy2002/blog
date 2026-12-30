---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "CSS Property - contain(Containment)"
slug: css-property-contain
featured: false
draft: false
tags:
  - CSS
description: "contain 属性是一个 CSS Property，它用于指示浏览器将一个元素及其内容尽可能地独立于页面上的其他部分来处理。这样做的目的是提高页面的性能，因为浏览器可以减少需要考虑的元素范围，从而减…"
---

contain 属性是一个 CSS Property，它用于指示浏览器将一个元素及其内容尽可能地独立于页面上的其他部分来处理。这样做的目的是提高页面的性能，因为浏览器可以减少需要考虑的元素范围，从而减少计算和渲染的工作量。

具体来说，contain 属性可以限制以下方面：

1. **布局**：元素及其子元素的布局不会影响页面上的其他元素。
2. **样式**：元素的样式不会传播到页面的其他部分。
3. **绘制**：元素的绘制（即渲染）仅在需要时进行，不会影响整个页面的绘制。
4. **尺寸**：元素的尺寸计算不会受到页面其他部分的影响。

此外，contain 属性还可以限制 CSS 计数器和引号的作用域，这意味着这些 CSS 特性仅在指定的元素及其子元素内有效，不会影响页面的其他部分。

总的来说，contain 属性通过隔离 DOM 的一部分，使得浏览器可以更高效地处理页面，特别是在处理大型或复杂的网页时，这种隔离可以显著提高性能。

该属性准确的含义应该是 Containment，也就是**遏制**的意思，不应该理解成包含的意思。

## 属性值

`contain`  属性可有下列取值中的任意一个：

- 关键词  `none`，**或**
- 以任意顺序由空格分隔的关键词  `size`（或  `inline-size`）、`layout`、`style`  和  `paint`  中的至少一个，**或**
- 简写值  `strict`  或  `content`  之一

### `none`

元素照常渲染，不应用局限。

### `size`

在 inline 方向和 block 方向上将尺寸局限应用于元素。元素尺寸可无视子元素单独计算。此值不可与  `inline-size`  结合使用。也就是说，当元素应用了此属性后，此元素的尺寸是不会根据子元素的变化而受到影响。

例如:

```HTML
<div class="container">
	<div class="box"></div>
	<div class="box"></div>
	<div class="box"></div>
	<div class="box"></div>
	<div class="box"></div>
</div>
<style>
.container {
  width:300px;
  border:1px solid red;
  padding: 20px;
}

.box {
  width: 200px;
  border:1px solid black;
  height: 10px;
}
</style>
```

这时候渲染结果是：

![截屏2024-09-26 17.08.02.png](https://bucket.naiquoy.com/2024/09/246fc55beb7bb0b47286cf2caf1070ab.png)

但是，如果给`.container`加上`contain: size`，此时的渲染结果就是：

![截屏2024-09-26 17.09.08.png](https://bucket.naiquoy.com/2024/09/e28e795e4ed13b2501f0f19a7ab60577.png)

可以看到，子元素不会影响到父元素的尺寸了。

### `inline-size`

将行向尺寸局限应用于元素。元素的行向尺寸可无视子元素单独计算。此值不可与  `size`  结合使用。

### `layout`

从页面的其余部分中隔离出元素的内部布局。此值意味着元素外的任意内容和元素内部布局互不影响。

该属性在告诉 UA，元素内部的样式变化不会引起元素外部的样式变化，反之亦然。因此可以提高性能，因为它会减少渲染的数量。

但是实际上好像没什么用 🤣

### `style`

~~对于可在元素及其后代外产生影响的属性，其影响将不会逃离包含元素。计数器和引号的作用域被限制为元素及其内容。~~

在写本篇内容时，`contain: style` 在 CSS Containment Module Level 1 中被移除了。

### `paint`

元素后代不在元素边界外显示。若包含盒在屏外，则浏览器无需绘制其被局限的元素——这些元素因为完全局限于此盒故必定也在屏外。若后代元素溢出包含元素的边界，则此后代元素将被裁剪至包含元素的边框盒。

该行为有点类似于 `overflow: hidden`，但是 `contain: paint` 的作用是告知 UA（浏览器）这个元素的子元素不会在此元素外显示，因此超出部分无需渲染。

### `strict`

将所有局限规则应用于元素。此值等价于  `contain: size layout paint style`。

### `content`

将除  `size`  外的所有局限规则应用于元素。此值等价于  `contain: layout paint style`。
