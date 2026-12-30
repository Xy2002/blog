---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "CSS的宽度值"
slug: css-width-values
featured: false
draft: false
tags:
  - CSS
description: "CSS 中的宽度值可以是内在值（intrinsic value）或外在值（extrinsic value）。内在值是指基于元素自身的内容来决定宽度的值，而外在值则是指基于父元素提供的可用空间来决定宽度…"
---

CSS 中的宽度值可以是内在值（intrinsic value）或外在值（extrinsic value）。内在值是指基于元素自身的内容来决定宽度的值，而外在值则是指基于父元素提供的可用空间来决定宽度的值。

- **内在值**（intrinsic value）：这类值关注的是元素本身的属性，例如 min-content。当使用 min-content 作为宽度值时，元素的宽度会根据其子元素的最小必要宽度来调整，而不是基于父元素的可用空间。这意味着元素会尽可能地窄，同时仍然包含所有内容。
- **外在值**（extrinsic value）：这类值关注的是父元素提供的可用空间。例如，百分比值（如 50%）或 auto 关键字。使用这些值时，元素的宽度会根据父元素的宽度来计算。auto 关键字允许元素尽可能地填充可用空间，同时尊重任何约束（如外边距）。

## Example

```css
<style>
  h2 {
    width: auto;
    background-color: peachpuff;
    margin-bottom: 16px;
    padding: 8px;
  }
</style>

<h2>Short</h2>
<h2>A mid-length heading</h2>
<h2>The longest heading you've ever seen in your life, will it ever end, ahhhhh ohmigod 😬😬😬😬😬😬😬</h2>
```
