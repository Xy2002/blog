---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "CSS Property - position"
slug: css-property-position
featured: false
draft: false
tags:
  - CSS
description: "静态布局，元素根据常规布局流进行定位。top、right、bottom、left 和 z-index 属性不起作用。这是默认值。"
---

## Static

静态布局，元素根据常规布局流进行定位。top、right、bottom、left 和 z-index 属性不起作用。这是**默认值**。

## Absolute

使用绝对定位将元素从常规布局流中移除。在网页布局中，布局流（flow layout）指的是元素按照它们在 HTML 中出现的顺序，一个接一个地排列。当一个元素被设置为绝对定位时，它就会脱离这个正常的排列顺序，不再占据它原本在文档流中的位置。

这意味着，绝对定位的元素不会影响其他元素的布局，其他元素会像这个绝对定位的元素不存在一样进行布局。例如，如果一个绝对定位的元素被设置在页面的某个位置，而这个位置原本被其他元素占据，其他元素会忽略这个绝对定位的元素，继续按照它们在文档流中的位置进行布局。

如果不给绝对元素添加锚点（也就是 inset），  它就会**处于默认的流入位置**，可以认为它从Flow Layout(流式布局)中 "继承 "了默认位置。

## Relavtive

placeholder

## Fixed

在很多方面，"fixed" 可以被认为是一种强烈的绝对定位。它的原理非常相似——它被移出正常文档流并根据某种父级边界进行定位——但使用的边界不同。它不是依赖于最近的非静态祖先，而是监听"初始包含块"，这是一个大小和位置与 viewport(viewport 是当前可见的网站部分。它类似于"window"，但"window"一词还可以包括浏览器的用户界面，例如：地址栏、标签等)相同的盒子。

相同的，当不给 fixed 元素添加锚点，它表现的行为就和不给 absolute 元素添加锚点一样，它会处于默认的流入位置，也就是从Flow Layout(流式布局)中继承了默认位置，但是仍然保持 fixed 的特性。

例如：

```HTML
<div class="wrapper">
  <div class="box"></div>
</div>
<style>
* {
  box-sizing: border-box;
}

div {
  border:1px solid black;
}

html {
  height: 1000px;
}

.wrapper {
  height:200px;
  width: 200px;
  padding: 20px;
}

.box {
  height: 100px;
  width: 80px;
  position: fixed;

}
</style>
```

结果为：

![截屏2024-09-27 11.03.56.png](https://bucket.naiquoy.com/2024/09/61f6db9c22ba69558f8a027fbdcbd50f.png)

可以看到 box 的位置是遵循了 flow 布局的规则的。

但是，当滚动页面之后可以发现：

![截屏2024-09-27 11.04.02.png](https://bucket.naiquoy.com/2024/09/084f19a50381e56fa25ea202522b8b92.png)

它仍然具有 fixed 的特性。
