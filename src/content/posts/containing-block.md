---
author: Marshall
pubDatetime: 2026-03-19T07:26:34Z
title: "包含块"
slug: containing-block
featured: false
draft: false
tags:
  - CSS
description: "元素的百分比尺寸和定位偏移都以包含块为参照，包含块是谁取决于 position，absolute 找定位祖先的 padding 盒，fixed 找视口，transform 还能半路截胡。"
---

给一个角标写了 `position: absolute; top: 0; right: 0`，它没贴到卡片右上角，反而飞到了页面右上角。角标的定位参照物不是直接父元素，而是包含块（containing block）。这个参照物找错，`top`、`left`、百分比宽高全跟着错。

包含块影响的不只是定位。`width`、`height`、`padding`、`margin` 写百分比时，参照的也是包含块。所以弄清楚包含块是谁，等于弄清楚一半尺寸计算的基准。

## 按 position 分三种情况

包含块由元素自己的 `position` 决定，分三种：

**static、relative、sticky**：包含块是最近的块级祖先（block、inline-block、list-item 等）的内容盒，也就是 content 区域。父元素 `width: 600px; padding: 20px`，子元素 `width: 50%` 是 300px，参照的是 600px 的 content 宽度，不含 padding。

**absolute**：包含块是最近的定位祖先（position 不是 static 的祖先）的 **padding 盒**。注意和上面差了一层：这里包含 padding。祖先 `width: 600px; padding: 20px`，角标 `right: 0` 贴的是 padding 盒的右边缘，也就是离 border 内侧 0px，content 区域还要再往里 20px。算偏移时差出 padding 的量，多半就是这个原因。

找不到定位祖先时，包含块退到初始包含块，尺寸接近视口，角标飞到页面角落就是这么回事。修法是在预期的参照元素上加 `position: relative`，不带偏移量的 relative 不改变自身布局，只负责当参照物。

**fixed**：包含块是视口（打印时是页面区域）。`position: fixed; bottom: 0` 贴的是浏览器窗口底边，滚动页面也不动，前提是没有祖先半路截胡，见下一节。

## transform 会截胡 fixed

这是包含块最容易踩的坑：祖先只要满足某些条件，就会成为 absolute 和 fixed 后代的包含块，哪怕它自己没有定位。条件包括：

- `transform` 或 `perspective` 不是 `none`
- `will-change` 是 `transform` 或 `perspective`
- `filter` 不是 `none`，或者 `will-change: filter`（filter 这一条在 Firefox 里也成立）
- `contain` 是 `layout`、`paint`、`strict` 或 `content`
- `backdrop-filter` 不是 `none`

实际场景里最常见的是动画。给一个容器加了入场动画 `transform: translateY(0)`，或者为了开启 GPU 加速写了 `transform: translateZ(0)`，容器里原本 fixed 在屏幕底部的工具栏突然改贴容器底部，滚动时跟着容器跑。代码里 fixed 写得没错，问题出在祖先身上。

排查办法很机械：从 fixed 元素往上逐层看祖先的 transform、filter、will-change、contain，命中任何一条就是它。解决要么把 fixed 元素挪到 DOM 外层（弹窗组件常用 portal 就是为了这个），要么去掉祖先上的那个属性。动画结束之后移除 transform 类名也能恢复，但是动画进行中 fixed 元素会跳一下，体验上不干净，优先挪 DOM 结构。

## 百分比高度为什么经常失效

`height: 50%` 参照包含块的高度，但是包含块高度是 auto（由内容撑开）时，百分比高度算不出来，直接退化成 auto。父元素没写死高度、子元素写 `height: 100%` 没效果，就是这个原因。

链条上每一层都得有确定高度，百分比才能一路传下来：

```css
html, body, #app { height: 100%; }
.panel { height: 50%; }
```

漏掉中间任何一层，下面的百分比就断了。现在更省事的做法是直接用视口单位，`height: 100dvh` 不依赖祖先链；或者父容器用 flex、grid，让子元素 stretch 填满，绕开百分比高度。百分比高度适合父级高度本来就确定的场景，比如绝对定位元素 `height: 100%` 铺满定位祖先，这个时候参照是 padding 盒高度，祖先高度由内容撑开也算数，因为绝对定位的百分比参照规则不一样。

再来看看另一个相关数字：`padding`、`margin` 的百分比参照包含块的**宽度**，上下方向也一样。包含块宽 800px，`margin-top: 10%` 是 80px。写响应式间距时按高度估算百分比，会差得很离谱。

## 坑

`position: relative` 的元素自己偏移时，百分比 `top` 参照包含块高度，包含块高度 auto 时同样失效，偏移量变 0。想按自身尺寸偏移用 transform 的百分比，那个参照的是元素自己，`translateY(-50%)` 永远是自身高度的一半，不受包含块影响，居中技巧里靠的就是这一点。

还有 sticky。它的包含块是最近的滚动祖先和块级祖先共同决定的，`top: 0` 的粘贴范围被父元素盒子截断：父元素多高，sticky 就只能在多高范围内粘。侧边栏粘不住、滚一小段就跟着走了，先看父元素高度是不是只比侧边栏高一点。

总结成排查顺序：元素位置或百分比尺寸不对，先问包含块是谁；absolute 看定位祖先的 padding 盒，fixed 看有没有 transform 之类的祖先截胡，百分比高度看祖先链有没有断。多数情况不用改元素本身，改的是参照物。
