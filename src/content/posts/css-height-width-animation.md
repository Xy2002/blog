---
author: Marshall
pubDatetime: 2026-03-19T07:48:55Z
title: "仅使用 CSS 实现高度以及宽度动画"
slug: css-height-width-animation
featured: false
draft: false
tags:
  - CSS
description: "使用 interpolate-size 属性或 calc-size() 函数来启用从长度到固有尺寸关键字及反向的平滑过渡和动画。interpolate-size允许在长度和固有尺寸关键词之间进行插值，…"
---

使用  `interpolate-size`  属性或  `calc-size()`  函数来启用从长度到固有尺寸关键字及反向的平滑过渡和动画。`interpolate-size`允许在长度和固有尺寸关键词之间进行插值，而`calc-size()`则允许在固有尺寸上进行计算。

## `interpolate-size`

`interpolate-size`允许在 CSS 中对固有尺寸关键词进行过渡和动画，通过设置` interpolate-size: allow-keywords`来启用过渡效果，并且它是可继承的属性。

该 CSS 属性的默认值是 `numeric-only`，这意味着它只接受数值类型的值，并且不启用插值。

将该 CSS 属性设置为 `allow-keywords` 时，你选择了启用从长度（lengths）到 CSS 内在尺寸关键字（intrinsic sizing keywords）的插值。这里的"内在尺寸关键字"指的是像 min-content、max-content、fit-content 这样的关键字，它们用于定义元素的内在尺寸。但是，这种插值只在浏览器能够动画这些关键字的情况下才有效。

## `calc-size()`

`calc-size()`函数: 允许在固有尺寸上进行数学计算，如 calc-size(auto, size - 10px)表示自动宽度减去 10 像素。

该函数接受两个参数，顺序如下：

1. **calc-size base**：这可以是一个固有尺寸关键字（如  auto、min-content、max-content  等），也可以是一个嵌套的  calc-size()。
2. **calc-size calculation**：这允许你使用  calc-size  base 进行计算。要引用  calc-size  base，使用  size  关键字。

## 参考

[Animate to height: auto; (and other intrinsic sizing keywords) in CSS  |  CSS and UI  |  Chrome for Developers](https://developer.chrome.com/docs/css-ui/animate-to-height-auto/)
