---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "居中技巧(Centering Trick)"
slug: centering-trick
featured: false
draft: false
tags:
  - CSS
description: "这一招要想奏效，有 4 个重要因素："
---

## 方法一、元素大小固定 Absolute 和 Margin 配合

```html
  //example
<style>
  .box {
    position: absolute;
    top: 0px;
    left: 0px;
    right: 0px;
    bottom: 0px;
    width: 100px;
    height: 100px;
    margin: auto;
    background: deeppink;
  }
</style>

<div class="box"></div>
```

这一招要想奏效，有 4 个重要因素：

- 绝对定位 (`position: absolute`)
- 与每条边缘的距离相等 (最好为  `0px`)
- 固定尺寸 (定义了  `width`  和  `height` )
- Hungry margins (`margin: auto`)

## 方法二、 元素尺寸可以根据父元素决定，使用 Absolute 居中

> **inset**
> 可以使用 `inset` 替代 `top,right,bottom,left`值相同的情况

```HTML
<style>
  .box {
    position: absolute;
    inset: 25px;
    background: deeppink;
  }
</style>

<div class="box"></div>
```
