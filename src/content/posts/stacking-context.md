---
author: Marshall
pubDatetime: 2026-03-19T07:47:32Z
title: "层叠上下文"
slug: stacking-context
featured: false
draft: false
tags:
  - CSS
description: "层叠上下文可以通过以下几种方式形成："
---

> **MDN 中的定义 [层叠上下文 - CSS：层叠样式表 | MDN](https://developer.mozilla.org/zh-CN/docs/Web/CSS/CSS_positioned_layout/Understanding_z-index/Stacking_context)**
> 我们假定用户正面向（浏览器）视窗或网页，而 HTML 元素沿着其相对于用户的一条虚构的 z 轴排开，**层叠上下文**就是对这些 HTML 元素的一个三维构想。众 HTML 元素基于其元素属性按照优先级顺序占据这个空间。

**层叠上下文**是 HTML 元素沿相对于用户的假想 z 轴沿着的三维概念化，HTML 元素根据元素属性按优先级顺序占用此空间。

## 形成层叠上下文

层叠上下文可以通过以下几种方式形成：

1. **根元素**：HTML 文档的根元素 `<html>` 总是形成一个层叠上下文。
2. **定位元素**：任何具有非 `static` 定位（`relative`, `absolute`, `fixed`, `sticky`）的元素都会创建一个新的层叠上下文，尤其是当 `z-index` 属性值不是 `auto` 时。
3. **`flex` 和 `grid` 布局**：采用`flex`或`grid`布局，且 z-index 不为`auto`的元素会创建一个新的层叠上下文。
4. **`opacity` 属性值小于 1**：元素的 `opacity` 属性值小于 1 也会创建一个新的层叠上下文，因为不透明度是在元素渲染完成后，再进行处理的属性。元素（包括其后代）渲染到 RGBA 离屏图像后，再将离屏渲染混合到当前合成渲染中。
5. **`transform` 或 `filter` 等属性非 `none`**：如果元素的属性值为 `transform` , `filter` ,`backdrop-filter`, perspective ,`clip-path`,`mask/mask-image/mask-border` 不为 `none`，那么该元素会创建一个新的层叠上下文。
6. **`isolation` 属性**：CSS 属性 `isolation` 可以显式地控制一个元素是否创建隔离的层叠上下文，当`isolation`为`isolate` 的时候就代表显示的指定了该元素需要创建隔离的层叠上下文。
7. **`mix-blend-mode` 和 `background-blend-mode` 属性**：当这些属性被设置为除了 `normal` 以外的值时，也会创建新的层叠上下文。
8. **`contain`属性为`layout`或`paint`**: contain 属性值为 layout、paint 或包含它们其中之一的合成值（比如 contain: strict、contain: content）的元素。

创建层叠上下文后，这些上下文内部的元素将按照 `z-index` 属性值决定它们在 z 轴上的堆叠顺序。如果没有明确指定 `z-index`，那么元素将按照它们在文档流中的顺序堆叠。

子元素的 z-index 值只在其**父级层叠上下文**中有效，且每个层叠上下文是自包含的，当它们参与层叠时会作为一个整体看待。这意味着子级层叠上下文的 z-index 值不会影响其他层叠上下文之外的元素。

总结：

1. **独立性**：每个层叠上下文完全**独立于其兄弟元素**。在处理层叠顺序时，只考虑同一层叠上下文中的子元素。子级层叠上下文的 z-index 值不会影响其他层叠上下文之外的元素。
2. **自包含性**：一个元素的内容在层叠完成后，该元素**作为一个整体**在父级层叠上下文中进行层叠。子级层叠上下文被视为父级层叠上下文的一个独立单元。这表示子级层叠上下文内部的元素排列**不会影响**父级层叠上下文或其他兄弟元素。

> **`z-index`为`auto`和为`0`的元素有什么区别？**
> 当没有显示指定`z-index`时，`z-index`的值是默认值`auto`，当前层叠上下文的层叠等级是 0。因此`z-index: auto`和`z-index: 0`处于同一层级，没有高低之分，文档流会根据出现的顺序进行覆盖。但是，`z-index: auto`是**不会创建层叠上下文**的，而`z-index: 0` 会创建层叠上下文。

> **避免滥用 z-index!**
> 根据我的经验，在开发中最好避免滥用 z-index 属性带来的复杂性。
>
> 举一个例子：设想你正在制作一个营销页面，其中有一个 sticky 布局的导航栏。在你滚动页面前，这个导航栏处于页面的最顶端；在滚动后，这个导航栏仍然保持最顶端的位置。接下来，我们关注一个滚动页面后的容器，里面有三张卡片 A、B 和 C。根据 UI 设计，卡片 B 在中间，需要显示在卡片 A 和 C 的上方。为此，你可能会给卡片 B 添加 z-index。然而，你可能会发现，当页面继续滚动时，卡片 B 浮动到了导航栏的上面。为了纠正这一问题，你不得不给导航栏也添加 z-index。结果是，你必须对多个元素进行调整，以确保它们的 z-index 值不会相互冲突，影响页面的展示效果。
>
> 实际上，你只需要在最开始处理卡片时，为装载卡片的容器添加一个`isolation: isolate`属性，就可以避免后续一系列复杂的 z-index 改动。这样可以简化你的代码，减少维护的复杂度。

## 举例

这里再用一个例子来体现上面所说的层叠上下文的规则：

```HTML
<style>
/* 父级层叠上下文 */
.parent {
  position: absolute; /* 创建一个新的层叠上下文 */
  z-index: 10;
  width: 200px;
  height: 200px;
  background-color: lightblue;
}

/* 子级层叠上下文 */
.child {
  position: absolute; /* 创建一个新的层叠上下文 */
  z-index: 2;
  width: 100px;
  height: 100px;
  background-color: salmon;
  top: 50px;
  left: 50px;
}

/* 另一个子级层叠上下文 */
.child2 {
  position: absolute; /* 创建一个新的层叠上下文 */
  z-index: 15;
  width: 100px;
  height: 100px;
  background-color: lime;
  top: 100px;
  left: 100px;
}

/* 兄弟元素 */
.sibling {
  position: relative; /* 创建一个新的层叠上下文 */
  z-index: 4;
  width: 200px;
  height: 200px;
  background-color: lightgreen;
  top: 20px;
  left: 20px;
}
</style>

<div class="parent">
  Parent
  <div class="child">Child</div>
  <div class="child2">Child2</div>
</div>
<div class="sibling">Sibling</div>
```

结果：  
![截屏2024-09-19 14.47.18.png](https://bucket.naiquoy.com/2024/09/54335c0e6f7987952b39a25d2cb083e4.png)

可以看到，即使`div.child` 的 `z-index` 低于 `div.sibling`，但因此时的`div.child`只在父级层叠上下文中有效，所以此时`div.child`的`z-index: 2`是对于`div.parent`而言的，此时的`div.child`是在和`div.child2`进行元素排列。对于`div.parent`来说，应该将它和`div.sibling`进行元素排列。换句话说，也就是`div.parent`及其所有子元素作为一个整体来和`div.sibling`进行排列。

## Flow 布局中的特殊情况

Flow 布局中的层叠情况
