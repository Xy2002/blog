---
author: Marshall
pubDatetime: 2026-03-19T07:48:54Z
title: "盒子模型"
slug: box-model
featured: false
draft: false
tags:
  - CSS
description: "一个盒子由 content、padding、border、margin 四层组成，width 到底算哪几层由 box-sizing 决定，content-box 和 border-box 差出的就是 padding 加 border。"
---

设计稿上一个卡片宽 320px，照着写了 `width: 320px; padding: 24px; border: 1px solid`，页面上量出来却是 370px，网格当场错位。差出的 50px 不是浏览器算错，是 `width` 默认只管 content 这一层。

## 四层结构

每个元素渲染出来都是一个盒子，从里到外四层：

- **Content**：文字、图片实际占的地方，`width`、`height` 默认控制的就是它。
- **Padding**：content 和 border 之间的留白，背景色会铺到这一层。
- **Border**：边框，背景默认也会延伸到 border 下面（`background-clip` 可以改）。
- **Margin**：盒子和其他元素之间的距离，透明，不属于盒子本身，点击也点不到。

拿上面的卡片算账。`width: 320px`，左右 padding 各 24px，左右 border 各 1px，实际占宽 320 + 48 + 2 = 370px。如果还有 `margin: 16px`，它和邻居之间再隔 16px，但是量盒子本身的尺寸时 margin 不算进去。DevTools 里选中元素看到的那张盒模型图，四层数字就是这么对上的，排查尺寸问题先看那张图，比猜快。

## box-sizing 改的是 width 的口径

`box-sizing` 决定 `width`、`height` 这两个值覆盖到哪一层：

```css
.box {
  width: 320px;
  padding: 24px;
  border: 1px solid #ddd;
}
```

- `content-box`（默认值）：width 只含 content，总宽 370px。
- `border-box`：width 含 content、padding、border，总宽就是 320px，content 被压缩到 320 − 48 − 2 = 270px。

margin 永远不在口径内，两种模式都一样。

实际项目里基本都会在全局切到 border-box：

```css
*, *::before, *::after {
  box-sizing: border-box;
}
```

理由很直接：写布局时脑子里想的宽度是“这个盒子一共多宽”，不是“内容区多宽”。两栏布局各占 50% 再加 padding，content-box 下必然溢出换行，border-box 下严丝合缝。栅格系统、组件库也都建立在 border-box 之上。

但是要注意，border-box 不是没有代价。content 会被 padding 挤压，padding 加得太大时 content 宽度可以被压到 0，盒子总宽反而被 padding 撑大。比如 `width: 100px; padding: 0 60px`，content 算出来是 −20px，实际取 0，总宽变成 120px，超过声明的 100px。窄元素配大 padding 时这个边界会冒出来。

## 百分比 padding 的参照物

padding 和 margin 写百分比时，参照的都是包含块的**宽度**，上下方向也不例外。容器宽 800px，子元素 `padding-top: 10%` 是 80px，和容器高度没关系。

这个规则听起来别扭，但是有个经典用途：给图片或视频容器做固定宽高比占位。

```css
.ratio-16-9 {
  width: 100%;
  padding-top: 56.25%; /* 9 / 16 */
  position: relative;
}
```

宽度变多少，高度按比例跟多少。现在有 `aspect-ratio: 16 / 9` 可以直接写，语义清楚得多，新代码优先用它；老代码里看到百分比 padding-top，基本就是在做宽高比，别随手改成固定值。

margin 百分比同理，`margin-top: 5%` 随容器宽度变化。想让上下间距跟视口高度走，用 `vh` 或者 `svh`，别指望百分比。

## margin 折叠

相邻块盒的垂直 margin 会折叠，取较大值而不是相加。上面元素 `margin-bottom: 24px`，下面元素 `margin-top: 16px`，实际间距是 24px，不是 40px。父子之间也会折叠：子元素的 margin-top 可能穿透父元素，把父元素一起往下推，表现为“父元素没设 margin 却离上面有段距离”。

折叠只发生在垂直方向、常规流块盒之间。flex item、grid item 的 margin 不折叠，这也是组件内部间距现在更愿意用 flex 加 `gap` 的原因之一，数字写多少就是多少。确实需要阻止折叠时，给父元素加一点 padding、border，或者让它形成 BFC（`display: flow-root`），折叠就断了。

水平 margin 从不折叠，左右各 16px 就是实打实的 32px 间隔，这个不用担心。

## 几个尺寸口径别混

JS 里量尺寸时有几个相近的属性，口径各不相同：

- `clientWidth`：content + padding，不含 border 和滚动条。
- `offsetWidth`：content + padding + border。
- `scrollWidth`：内容实际需要的宽度，溢出部分也算。
- `getBoundingClientRect().width`：border-box 尺寸再乘上 transform 缩放后的视觉宽度。

元素加了 `transform: scale(0.5)` 之后，offsetWidth 不变，rect 的 width 变一半。做拖拽、定位计算时用错口径，偏差正好是 padding 或 border 的量，很难一眼看出来。判断“盒子在页面上实际多宽”用 rect，判断布局尺寸用 offsetWidth。

## 坑

`box-sizing` 不继承。全局用 `*` 通配符设置是常规做法，只给 `body` 写 `box-sizing: border-box` 对子元素没有任何效果。

还有一个老坑：`input`、`button`、`select` 这些表单控件在不同浏览器里的默认 box-sizing 和 padding 不一致，有的默认就是 border-box。全局重置之后再逐个核对表单控件的尺寸，不然按钮和输入框对不齐，查半天发现是默认样式的锅。

最后是 outline。它画在 border 外侧，不占布局空间，加了不会挤动其他元素。做 focus 样式时用 outline 而不是 border，就是图它不引起布局抖动；代价是 outline 不跟随 border-radius 的圆角细节在老浏览器里有差异，现代浏览器已经处理得不错。
