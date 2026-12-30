---
author: Marshall
pubDatetime: 2026-03-19T07:26:34Z
title: "包含块(Containing  Block)"
slug: containing-block
featured: false
draft: false
tags:
  - CSS
description: "元素的大小和位置通常受其包含块的影响。通常，包含块是元素最近的块级祖先的内容区域。举一个很经典的例子：absolute 布局的元素到底会基于什么元素进行定位，因此弄清楚包含块的概念是很重要的。"
---

元素的大小和位置通常受其**包含块**的影响。通常，包含块是元素最近的块级祖先的内容区域。举一个很经典的例子：absolute 布局的元素到底会基于什么元素进行定位，因此弄清楚**包含块**的概念是很重要的。

> **包含块的影响**
> 元素的尺寸及位置，常常会受它的包含块所影响。对于一些属性，例如 width, height, padding, margin，绝对定位元素的偏移值（比如 position 被设置为 absolute 或 fixed），当我们对其赋予百分比值时，这些值的计算值，就是通过元素的包含块计算得来。

## 确定包含块

确定一个元素的包含块的过程完全依赖于这个元素的  `position` 属性：

1. **Static, Relative, Sticky Positioning**: 当元素的 position 属性设置为 `static`（默认值）、`relative` 或 `sticky` 时，其包含块通常是由其**最近的祖先块级元素**（如 inline-block、block 或 list-item）的内容区域边缘决定的。此外，如果存在格式化上下文（例如表格容器、弹性盒子容器、网格容器或块级容器本身），这些也可能定义包含块。
2. **Absolute Positioning**: 当 position 属性设置为 absolute 时，包含块是由其最近的具有非 static 定位值的祖先元素的内边距区域边缘决定的。这意味着如果祖先元素的 position 属性是 `fixed`、`absolute`、`sticky` 或 `relative`，那么这个祖先元素将作为包含块。
3. **Fixed Positioning**: 如果 position 属性是 `fixed`，在连续媒体（如屏幕）的情况下，包含块是视口（viewport），即浏览器窗口的可视区域。在分页媒体（如打印页面）的情况下，包含块是页面区域（page area），即页面的打印区域。
4. **Special Conditions for Absolute or Fixed Positioning**: 对于 absolute 或 fixed 定位的元素，如果最近的父级元素满足以下任一条件，该父级元素的内边距区域边缘也可以成为包含块：
   1. transform 或 perspective 属性的值不是 none。
   2. will-change 属性的值是 transform 或 perspective。
   3. filter 属性的值不是 none，或者 will-change 属性的值是 filter（这在 Firefox 浏览器中有效）。
   4. contain属性的值是 layout、paint、strict 或 content。
   5. backdrop-filter 属性的值不是 none。
