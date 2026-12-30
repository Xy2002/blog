---
author: Marshall
pubDatetime: 2026-03-19T07:47:34Z
title: "Flow Layout(流式布局)的特性"
slug: flow-layout-features
featured: false
draft: false
tags:
  - CSS
description: "内联元素有一些额外的间距。看看这个例子；请注意，这 3 个图像之间存在间隙："
---

## Flow Layout(流式布局)导致 HTML 对内敛元素间的空格敏感

内联元素有一些额外的间距。看看这个例子；请注意，这 3 个图像之间存在间隙：

```HTML
<img
  src="https://courses.joshwcomeau.com/cfj-mats/placekitten-100.jpg"
  width="100"
  alt="Cat photo"
/>
<img
  src="https://courses.joshwcomeau.com/cfj-mats/placekitten-100.jpg"
  width="100"
  alt="Cat photo"
/>
<img
  src="https://courses.joshwcomeau.com/cfj-mats/placekitten-100.jpg"
  width="100"
  alt="Cat photo"
/>
```

![courses.joshwcomeau.com_css-for-js_01-rendering-logic-1_09-flow-layout (2).png](https://bucket.naiquoy.com/2024/07/434ed04402e6a24b94f527298e54cc2e.png)  
该空间是由元素之间的空白引起的。如果我们压缩 HTML，使图像之间没有换行符或空白字符，这个问题就会消失：

```HTML
<!--
  This is exactly the same HTML,
  but without any whitespace
-->
<img src="https://courses.joshwcomeau.com/cfj-mats/placekitten-100.jpg" width="100" alt="Cat photo" /><img src="https://courses.joshwcomeau.com/cfj-mats/placekitten-100.jpg" width="100" alt="Cat photo" /><img src="https://courses.joshwcomeau.com/cfj-mats/placekitten-100.jpg" width="100" alt="Cat photo"
```

![courses.joshwcomeau.com_css-for-js_01-rendering-logic-1_09-flow-layout (3).png](https://bucket.naiquoy.com/2024/07/4a0e909bbc667f1ac8dde3e00f227dd8.png)  
发生这种情况是因为 HTML 是对空格敏感的，至少在某种程度上是这样。浏览器无法区分为段落中的单独单词添加的空格和为缩进 HTML 并保持其可读而添加的空格之间的区别。

我们如何解决这个问题呢？嗯，事实证明这个问题是 Flow 布局特有的。其他布局模式（例如 Flexbox）完全忽略空白。所以，最简单的就是切换容器使用 Flexbox。

## Flow Layout(流式布局)中的层叠情况

这里需要考虑一个场景，如果元素发生重叠时，且这些元素都处于 Flow 布局中，并且没有采用 positioned layout(absolute,relative,…)时，会呈现出什么内容？

这里看一个例子：

```HTML
<style>
  .box {
    width: 50px;
    height: 50px;
    border: 3px solid;
    background: silver;
  }

  .second.box {
    margin-top: -30px;
    margin-left: 20px;
    background: hotpink;
  }
</style>

<div class="first box"></div>
<div class="second box"></div>
```

这个代码呈现的内容是：

![截屏2024-09-19 16.07.04.png](https://bucket.naiquoy.com/2024/09/aaf2c511f74c830f120ada18476d4c37.png)

看起来非常符合直观，因为 div.second.box 的 DOM 顺序位于 div.first.box 后面，因此它更后面绘制，所以被绘制在最前面。

但是有一个问题，在 Flow 布局中，内容和背景是分开绘制的。看下面的例子：

```HTML
<style>
  .box {
    width: 50px;
    height: 50px;
    border: 3px solid;
    background: silver;
    font-size: 2rem;
    text-align: center;
  }

  .second.box {
    margin-top: -30px;
    margin-left: 20px;
    background: hotpink;
  }
</style>

<div class="first box">
  A
</div>
<div class="second box">
  B
</div>
```

![截屏2024-09-19 16.06.44.png](https://bucket.naiquoy.com/2024/09/2f9a1b6b3d0f62a3860e85b4ad8e1d2d.png)

可以看到，因为内容和背景是分开绘制的。因此，在 Flow 布局中，DOM 顺序控制着背景元素的重叠，但是内容将始终浮动到最前面。

将此时的情况和上面的情况放在一起，可以得出在**默认情况下**的三条规律：

1. 当所有兄弟元素都以 Flow 布局呈现时，DOM 顺序控制背景元素如何重叠，但内容将始终浮到前面。
2. 如果一个兄弟使用定位布局，它将出现在它的非定位布局的兄弟之上，无论 DOM 顺序是什么。
3. 如果两个兄弟元素都使用定位布局，则 DOM 顺序控制哪个元素将位于顶部（在没有显式指定`z-index`时）。与 Flow 布局不同，内容不会浮到前面。
