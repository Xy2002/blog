---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "contain"
slug: css-property-contain
featured: false
draft: false
tags:
  - CSS
description: "contain 告诉浏览器某个子树和页面其他部分互不影响，size、layout、paint 三种隔离分别切断什么、各自有什么副作用。"
---

一个列表页有 500 张卡片，改其中一张卡片的文字，浏览器要重新算多少布局？默认情况下它不敢假设影响范围只有这一张卡片，因为子元素可能撑大父元素、浮动可能影响后面的兄弟元素、计数器可能影响后面的编号。`contain` 就是给浏览器的一个承诺：这个元素内部的变化不会影响到外面，可以放心只重算这一块。

contain 准确的意思是 containment，遏制、隔离，不是包含。它和 container query 也不是一回事，虽然 container query 底下用的正是其中一种隔离。

## 四个关键词

`contain` 可以写 `none`，也可以把 `size`（或 `inline-size`）、`layout`、`style`、`paint` 中的几个用空格拼起来，另外还有两个简写值 `strict` 和 `content`。不过 `style` 已经被移出规范，现在实际能用的是 `size`、`inline-size`、`layout`、`paint` 四个，老文章里 `strict` 等于 `size layout paint style` 的说法已经过时，现在是 `size layout paint`，`content` 是 `layout paint`。

## size：尺寸不看子元素

`contain: size` 表示元素的尺寸可以不看子元素单独算出来。代价很直接：子元素再大也撑不起父元素，没写死宽高的话元素会塌掉。

```html
<div class="container">
  <div class="box"></div>
  <div class="box"></div>
  <div class="box"></div>
  <div class="box"></div>
  <div class="box"></div>
</div>
<style>
  .container {
    width: 300px;
    border: 1px solid red;
    padding: 20px;
  }
  .box {
    width: 200px;
    border: 1px solid black;
    height: 10px;
  }
</style>
```

正常渲染，5 个 10px 高的 box 加上边框和 padding，container 高度被内容撑开：

![截屏2024-09-26 17.08.02.png](https://bucket.naiquoy.com/2024/09/246fc55beb7bb0b47286cf2caf1070ab.png)

给 `.container` 加上 `contain: size` 之后，子元素对父元素尺寸的影响被切断，container 高度只剩 padding 和边框，box 全部溢出来：

![截屏2024-09-26 17.09.08.png](https://bucket.naiquoy.com/2024/09/e28e795e4ed13b2501f0f19a7ab60577.png)

可以看出 `size` 不能随手加，它要求元素尺寸本来就有确定来源，比如写死了 width 和 height，或者在 flex、grid 里被分配了尺寸。尺寸靠内容撑的元素加了 `size` 就是塌陷，这是最容易踩的坑。

## inline-size：只隔离行向

`inline-size` 只在 inline 方向做尺寸隔离，block 方向照常被内容撑高。横排文字里 inline 方向就是水平方向，所以元素宽度不看子元素，高度正常。

这个值单独写的时候用得少，它真正的出场位置是 container query：`container-type: inline-size` 内部就应用了 inline-size containment。原因也好理解，容器查询要根据容器宽度决定子元素样式，如果子元素又能反过来决定容器宽度，就成了循环依赖，必须先把这个环切断。这个时候如果容器宽度本来靠内容撑开，写了 `container-type: inline-size` 之后宽度会塌，排查 container query 不生效时先看这一点。

`size` 和 `inline-size` 不能同时写，两者是同一个方向上的两种强度。

## layout：内部布局不外溢

`contain: layout` 隔离内部布局：元素内部的浮动、margin 折叠之类的布局行为不会影响外面，外面的布局变化也不需要重算里面。

```css
.card {
  contain: layout;
}
```

副作用有两个。layout containment 会创建 stacking context，子元素的 `z-index` 从此只能在卡片内部比较，写 `z-index: 9999` 也盖不过卡片外面的元素。另外它会让元素成为绝对定位后代的 containing block，子元素 `position: absolute` 的参照从原来的祖先变成这个元素。加之前先确认这两点不会改坏现有布局。

实际收益其实不好量。卡片内部改个文字，浏览器本来就有增量布局优化，`layout` 能省多少取决于页面结构。它的价值更多在语义保证：组件边界明确，内部怎么改都不会把页面其他地方挤歪。

## paint：子元素不画到边界外

`contain: paint` 承诺子元素不会画到元素边框盒之外，溢出的部分直接裁掉。浏览器拿到这个承诺，元素在屏幕外时就可以跳过它整棵子树的绘制。

```css
.card {
  contain: paint;
}
```

效果有点像 `overflow: hidden`，但是语义不同：`overflow: hidden` 是布局规则，`paint` 是给浏览器的优化承诺，顺带产生裁剪。副作用比 layout 更强，除了 stacking context 和绝对定位的 containing block，paint 还会成为 `position: fixed` 后代的 containing block。也就是说卡片里如果有 fixed 定位的弹窗，加了 `contain: paint` 之后弹窗就不再相对 viewport 定位，而是相对这张卡片，滚动时跟着卡片走。这个坑和 transform 导致 fixed 失效是同一类问题。

所以带 dropdown、tooltip、弹窗的组件不要加 `paint`，内容保证不溢出的纯展示卡片才适合。

## strict 和 content 怎么选

`strict` 是 `size layout paint`，隔离最彻底，但是要求尺寸写死，适合尺寸固定的小部件，比如固定大小的图表容器、游戏画布。`content` 是 `layout paint`，不要求写死尺寸，适合列表卡片、信息流条目这类高度靠内容撑、又想隔离绘制的场景。

```css
.feed-item {
  contain: content;
}
```

再来看看和 `content-visibility: auto` 的关系。`content-visibility: auto` 让屏幕外的元素跳过渲染，它内部自动应用了 layout、style、paint 隔离，元素在屏幕外时还额外应用 size 隔离，配合 `contain-intrinsic-size` 给一个预估高度撑住滚动条。长列表想省渲染开销，`content-visibility: auto` 比手写 `contain` 更直接，因为它连跳过渲染都做了；`contain` 只是划定隔离边界，元素在屏幕内时照样渲染。两者不是替代关系，`content-visibility` 内部就用了 containment。

和 `will-change` 比也类似：`will-change` 是提前准备某一项变化，`contain` 是划定影响范围。一个管时机，一个管边界，解决的不是同一个问题。

## 适用边界

`contain` 不是加了就变快的开关。元素少、结构简单的页面加了也看不出差别，还可能因为 stacking context 和 containing block 的副作用改坏布局。真正值得加的场景是同构组件大量重复、内部频繁更新的页面，比如信息流、数据表格、看板列。加的时候从 `contain: content` 开始，确认没有 fixed 后代、没有要溢出的浮层，再考虑要不要上 `strict`。
