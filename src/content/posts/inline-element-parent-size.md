---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "内联元素导致父级容器尺寸稍大"
slug: inline-element-parent-size
featured: false
draft: false
tags:
  - CSS
description: "浏览器将内联元素处理得像排版文本一样，对于文本来说，你需要一点额外的空间，这样段落中的行就不会挤得太紧，这是有道理的，这样段落中的行就不会挤得太紧。"
---

浏览器将内联元素处理得像排版文本一样，**对于文本来说，你需要一点额外的空间，这样段落中的行就不会挤得太紧，这是有道理的**，这样段落中的行就不会挤得太紧。

我们可以通过两种方法解决这个问题：

1. 将图像设置`display: block` —— 如果你注意到这个问题，很有可能你的图片中没有穿插文字，因此设置它们为块状显示是有意义的。
2. 将包装 div 上的  `line-height`  设置为  `0`。  
   ![image.png](https://bucket.naiquoy.com/2024/07/d450be70a7c06f5187df979b50bdef78.png)
