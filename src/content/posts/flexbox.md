---
author: Marshall
pubDatetime: 2026-03-19T10:23:17Z
title: "Flexbox"
slug: flexbox
featured: false
draft: false
tags:
  - CSS
description: "Flexbox，全称 Flexible Box Layout Module（弹性盒子布局模块），是一种用于在单个维度（行或列）上对齐和分布项目空间的 CSS 布局模型。它使得在不同屏幕尺寸和设备上创建…"
---

## 引言

-   Flexbox 是 CSS 中许多"布局模式"之一，例如 Flow 布局或 Positioned 布局。
-   当我们有若干事物，并希望控制它们沿主要轴（水平或垂直）分布时，Flexbox 是最方便的。
-   即使 CSS Grid 已经获得广泛的浏览器支持，Flexbox 仍然相关。它适用于不同的工作：CSS Grid 最适合二维布局，而 Flexbox 为单维工作提供了更多的灵活性。
-   当我们对元素应用  `display: flex`  时，我们会切换该元素子元素的"Flexbox"布局算法。父元素仍然使用 Flow Layout。

## 简介

Flexbox，全称 Flexible Box Layout Module（弹性盒子布局模块），是一种用于在单个维度（行或列）上对齐和分布项目空间的 CSS 布局模型。它使得在不同屏幕尺寸和设备上创建动态且响应式的布局变得更加容易。

### 核心概念

理解 Flexbox 的关键在于掌握两个核心概念：**Flex 容器（Flex Container）** 和 **Flex 项目（Flex Items）**。

-   **Flex 容器 (Flex Container):** 应用了 `display: flex` 或 `display: inline-flex` 的父元素。
-   **Flex 项目 (Flex Items):** Flex 容器的直接子元素。

Flex 布局有两个主要的轴：

-   **主轴 (Main Axis):** Flex 项目沿着主轴排列。主轴的方向由 `flex-direction` 属性决定（默认为水平方向）。
-   **交叉轴 (Cross Axis):** 垂直于主轴的轴。

### Flex 容器属性

这些属性应用于 Flex 容器，用于控制其内部 Flex 项目的排列方式。

#### 1. `display`

将一个元素定义为 Flex 容器。

-   `flex`: 将元素变为块级 Flex 容器。
-   `inline-flex`: 将元素变为行内 Flex 容器。

```css
.container {
  display: flex; /* 或者 inline-flex */
}
```

#### 2. `flex-direction`

定义主轴的方向，即 Flex 项目在容器中的排列方向。

-   `row` (默认值): 主轴为水平方向，项目从左到右排列。
-   `row-reverse`: 主轴为水平方向，项目从右到左排列。
-   `column`: 主轴为垂直方向，项目从上到下排列。
-   `column-reverse`: 主轴为垂直方向，项目从下到上排列。

```css
.container {
  flex-direction: row; /* row | row-reverse | column | column-reverse */
}
```

#### 3. `flex-wrap`

定义当 Flex 项目在单行放不下时如何换行。

-   `nowrap` (默认值): 所有项目都在一行显示，可能会溢出容器。
-   `wrap`: 项目在需要时换行，从上到下。
-   `wrap-reverse`: 项目在需要时换行，从下到上。

```css
.container {
  flex-wrap: nowrap; /* nowrap | wrap | wrap-reverse */
}
```

#### 4. `flex-flow` (简写属性)

`flex-direction` 和 `flex-wrap` 的简写形式。

```css
.container {
  flex-flow: <flex-direction> <flex-wrap>;
  /* 例如: flex-flow: row wrap; */
}
```

#### 5. `justify-content`

定义 Flex 项目在主轴上的对齐方式。

-   `flex-start` (默认值): 项目向主轴起点对齐。
-   `flex-end`: 项目向主轴终点对齐。
-   `center`: 项目在主轴上居中对齐。
-   `space-between`: 项目在主轴上均匀分布，第一个项目在起点，最后一个项目在终点，项目之间的间隔相等。
-   `space-around`: 项目在主轴上均匀分布，每个项目两侧的间隔相等（因此项目之间的间隔是两端间隔的两倍）。
-   `space-evenly`: 项目在主轴上均匀分布，所有项目之间的间隔以及项目与容器边缘的间隔都相等。

```css
.container {
  justify-content: flex-start; /* flex-start | flex-end | center | space-between | space-around | space-evenly */
}
```

#### 6. `align-items`

定义 Flex 项目在交叉轴上的对齐方式。

-   `stretch` (默认值): 如果项目未设置高度或设置为 `auto`，则项目将拉伸以填满容器的交叉轴。
-   `flex-start`: 项目向交叉轴起点对齐。
-   `flex-end`: 项目向交叉轴终点对齐。
-   `center`: 项目在交叉轴上居中对齐。
-   `baseline`: 项目根据其内容的基线对齐。

> **在 Safari 上的错误**
> 如果一个文本输入框内没有任何文字，其基线应当划在何处？大多数浏览器会保持基线一致，无论文本输入框中是否有文本（或占位符），但 Safari 则独树一帜。
> 在 Safari 中，输入框有文本时：
> ![image.png](https://bucket.naiquoy.com/2025/05/7ce902dc318753e3db39a89ef1fcdb1d.png)
> 在 Safari 中，输入框有文本时：
> ![image.png](https://bucket.naiquoy.com/2025/05/043d83d4acb0a40cea1077ff36a6ed5c.png)
> 为了解决这个问题，我们可以使用`placehoder`。无论如何，对于大多数输入来说，使用占位符文本都是很好的做法。

```
.container {
  align-items: stretch; /* stretch | flex-start | flex-end | center | baseline */
}
```

#### 7. `align-content`

当 Flex 容器内有多行（即 `flex-wrap` 为 `wrap` 或 `wrap-reverse`）时，定义这些行在交叉轴上的对齐方式。如果只有一行，此属性无效。

-   `stretch` (默认值): 各行将拉伸以占据剩余空间。
-   `flex-start`: 各行向交叉轴起点堆叠。
-   `flex-end`: 各行向交叉轴终点堆叠。
-   `center`: 各行在交叉轴上居中。
-   `space-between`: 各行均匀分布，第一行在交叉轴起点，最后一行在交叉轴终点，行之间的间隔相等。
-   `space-around`: 各行均匀分布，每行两侧的间隔相等。
-   `space-evenly`: 各行均匀分布，所有行之间的间隔以及行与容器边缘的间隔都相等。

```
.container {
  align-content: stretch; /* stretch | flex-start | flex-end | center | space-between | space-around | space-evenly */
}
```

### Flex 项目属性

这些属性应用于 Flex 项目，用于控制它们在 Flex 容器中的行为。

#### 1. `order`

定义 Flex 项目的排列顺序。数值越小，排列越靠前，默认为 0。可以接受负值。

```
.item {
  order: 0; /* 整数值 */
}
```

#### 2. `flex-grow`

定义 Flex 项目的放大比例。默认为 0，即如果存在剩余空间，也不放大。

如果所有项目的 flex-grow 都为 1，则它们将等分剩余空间。如果一个项目的 flex-grow 为 2，其他项目为 1，则前者占据的剩余空间将比其他项多一倍。

```
.item {
  flex-grow: 0; /* 非负数值 */
}
```

#### 3. `flex-shrink`

定义 Flex 项目的缩小比例。默认为 1，即如果空间不足，该项目将缩小。

如果所有项目的 flex-shrink 都为 1，当空间不足时，都将等比例缩小。如果一个项目的 flex-shrink 为 0，其他项目都为 1，则空间不足时，前者不缩小。

```
.item {
  flex-shrink: 1; /* 非负数值 */
}
```

#### 4. `flex-basis`

定义在分配多余空间之前，项目占据的主轴空间（main size）。可以是长度值（如 20%, 5rem 等）或关键字 auto（默认值，表示项目本来的大小）。

如果设置为 0，则项目不占据空间，所有空间都将根据 flex-grow 比例分配。

```
.item {
  flex-basis: auto; /* 长度值 | auto */
}
```

#### 5. `flex` (简写属性)

flex-grow, flex-shrink 和 flex-basis 的简写形式。

默认值为 0 1 auto (不放大，可缩小，基于自身大小)。

建议优先使用这个简写属性。

两个快捷值：

-   `auto`: 等同于 `1 1 auto` (可放大，可缩小，基于自身大小)
-   `none`: 等同于 `0 0 auto` (不放大，不缩小，基于自身大小)
-   单个数字值（如 `flex: 1;`）: 表示 `flex-grow: 1; flex-shrink: 1; flex-basis: 0%;`

```
.item {
  flex: <flex-grow> <flex-shrink> <flex-basis>;
  /* 例如: flex: 1 1 auto; */
  /* 例如: flex: 1; (等同于 1 1 0%) */
  /* 例如: flex: auto; (等同于 1 1 auto) */
}
```

#### 6. `align-self`

允许单个 Flex 项目覆盖其父容器的 align-items 属性。

其值与 align-items 相同，外加一个 auto (默认值)，表示继承父元素的 align-items 属性。

-   `auto` (默认值)
-   `stretch`
-   `flex-start`
-   `flex-end`
-   `center`
-   `baseline`

```
.item {
  align-self: auto; /* auto | stretch | flex-start | flex-end | center | baseline */
}
```

### 简单示例

#### 示例 1: 水平居中导航栏

````
<nav class="nav-container">
  <a href="#" class="nav-item">首页</a>
  <a href="#" class="nav-item">产品</a>
  <a href="#" class="nav-item">关于我们</a>
  <a href="#" class="nav-item">联系方式</a>
</nav>
```css
.nav-container {
  display: flex;
  justify-content: center; /* 项目在主轴（水平）上居中 */
  align-items: center;    /* 项目在交叉轴（垂直）上居中 (如果导航栏有高度) */
  background-color: #f0f0f0;
  padding: 10px;
}

.nav-item {
  margin: 0 10px;
  text-decoration: none;
  color: #333;
}
````

#### 示例 2: 卡片等高布局

````
<div class="card-container">
  <div class="card">
    <h3>卡片1</h3>
    <p>这是一些内容，让这个卡片比其他卡片高一点。</p>
  </div>
  <div class="card">
    <h3>卡片2</h3>
    <p>简短内容。</p>
  </div>
  <div class="card">
    <h3>卡片3</h3>
    <p>中等长度的内容。</p>
  </div>
</div>
```css
.card-container {
  display: flex;
  align-items: stretch; /* 使所有卡片高度一致，拉伸以填充容器 */
  gap: 15px; /* 项目之间的间距 */
}

.card {
  flex: 1; /* 所有卡片等分容器宽度 */
  border: 1px solid #ccc;
  padding: 15px;
  background-color: #fff;
}
````

### 总结

Flexbox 提供了一种高效的方式来：

-   **对齐项目：** 轻松实现水平和垂直居中，以及各种对齐方式。
-   **分配空间：** 灵活地控制项目如何占据可用空间，以及如何缩小以适应有限空间。
-   **调整顺序：** 在不改变 HTML 结构的情况下，通过 CSS 调整项目的显示顺序。
-   **创建响应式布局：** 结合媒体查询，可以轻松适应不同屏幕尺寸。

虽然现在有了 CSS Grid 布局，但 Flexbox 在一维布局场景下依然非常有用且强大。两者通常可以结合使用，以发挥各自的优势。
