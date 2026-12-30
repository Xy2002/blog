---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "可替换元素(replaced elements)"
slug: replaced-elements
featured: false
draft: false
tags:
  - CSS
description: "在 CSS 中，可替换元素的展现效果不是由 CSS 来控制的。这些元素是一种外部对象，它们外观的渲染，是独立于 CSS 的。"
---

在 CSS 中，可替换元素的展现效果**不是由 CSS 来控制**的。这些元素是一种外部对象，它们外观的渲染，是**独立于 CSS 的**。

简单来说，它们的内容不受当前文档的样式的影响。CSS 可以影响可替换元素的位置，但不会影响到可替换元素自身的内容。某些可替换元素，例如 <iframe> 元素，可能具有自己的样式表，但它们不会继承父文档的样式。

从技术上讲，这些元素都是内联元素，但它们很特别：它们可以影响块布局。你可以给它们明确的尺寸，或者添加一些 margin-top .

典型的可替换元素有：

- `<iframe>`
- `<video>`
- `<embed>`
- `<img>`

有些元素仅在特定情况下被作为可替换元素处理，例如：

- `<option>`
- `<audio>`
- `<canvas>`
- `<object>`

HTML 规范也说了 `<input>` 元素可替换，因为 "image" 类型的 `<input>` 元素就像 `<img>` 一样被替换。但是其他形式的控制元素，包括其他类型的 `<input>` 元素，被明确地列为非可替换元素（non-replaced element）。该规范用术语小挂件（Widget）来描述它们默认的限定平台的渲染行为。
