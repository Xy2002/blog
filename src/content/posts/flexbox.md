---
author: Marshall
pubDatetime: 2026-03-19T10:23:17Z
title: "Flexbox"
slug: flexbox
featured: false
draft: false
tags:
  - CSS
description: "导航栏横排、卡片等高、剩余空间怎么分，这些一维排列问题用 Flexbox 解；主轴交叉轴、flex 三个分量和 min-width: auto 是最容易翻车的地方。"
---

导航栏几个链接横排，中间留白自动撑开；一排卡片内容多少不一，高度却要对齐；头像固定 40px，旁边的文字区占满剩下的宽度。这类「一排东西怎么分空间」的问题，就是 Flexbox 的地盘。

给父元素写 `display: flex`，它的直接子元素变成 flex item，排列规则从 Flow Layout 切换成 Flexbox 算法。父元素自己在页面里还是按 Flow Layout 占位置，变的只是它内部。`display: inline-flex` 是行内版本，容器本身像内联元素一样跟文字排在一起，内部规则不变。

## 主轴和交叉轴

Flexbox 沿两个轴工作。主轴是 item 排列的方向，由 `flex-direction` 决定，默认 `row` 水平排列；`column` 改成垂直排列，`row-reverse` 和 `column-reverse` 反转方向。交叉轴和主轴垂直。

记住这个对应关系，后面所有对齐属性就不用死记：`justify-content` 管主轴，`align-items` 管交叉轴。`flex-direction: column` 时主轴变垂直，`justify-content` 就管垂直分布，`align-items` 管水平对齐。很多「align-items 怎么没居中」的困惑，都是忘了方向已经转了。

## 容器属性

`justify-content` 控制主轴上的分布，常用值：`flex-start` 靠左（主轴起点），`center` 居中，`space-between` 两端贴边、中间等距，`space-around` 每个 item 两侧留白相等，`space-evenly` 所有间隔完全相等。导航栏 logo 靠左、菜单靠右，中间不放东西，用 `space-between` 一行搞定，不用给谁加 `margin-left: auto`。但是 item 数量会变、又要某个元素单独靠右时，`margin-left: auto` 更稳，它只推自己，不受其他 item 影响。

`align-items` 控制交叉轴对齐：默认 `stretch` 把 item 拉伸到容器高度，卡片等高靠的就是它，前提是 item 没写死高度。`center` 垂直居中，头像和文字对齐用这个。`flex-start`、`flex-end` 贴边。`baseline` 按文字基线对齐，字号不同的几段文字并排时用得上。

baseline 有个 Safari 的坑：文本输入框里没有文字时，基线划在哪，各浏览器不一致，Safari 尤其明显，输入框会和旁边的 label 错开一截。给输入框加 placeholder 能绕过去，反正多数输入框本来就该有 placeholder。

`flex-wrap` 决定放不下时换不换行。默认 `nowrap`，所有 item 挤在一行，挤不下就缩小或溢出。`wrap` 允许换行，标签列表、图片墙这类数量不定的横排用它。换行之后 `align-content` 才生效，它管多行整体在交叉轴上怎么分布，值和 `justify-content` 一套。单行时写 `align-content` 没有任何效果，这是个常见误会：想让单行垂直居中，写的是 `align-items: center`。

item 之间的间距用 `gap`，不用再给每个 item 写 margin 再处理最后一个的尾巴：

```css
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
}
```

`flex-flow` 是 `flex-direction` 和 `flex-wrap` 的简写，`flex-flow: row wrap` 这种写法能省一行，但是可读性一般，拆开写更清楚。

## flex-grow、flex-shrink、flex-basis

item 自己的尺寸由三个属性决定：`flex-basis` 是分配空间之前的初始大小，默认 `auto` 即内容大小；`flex-grow` 是剩余空间的分配比例，默认 0 不放大；`flex-shrink` 是空间不够时的收缩比例，默认 1 等比缩小。

拿数字算一遍。容器宽 600px，三个 item 的 basis 都是 100px，grow 分别是 1、1、2。初始占用 300px，剩余 300px 按 1:1:2 分，分别多拿 75、75、150，最终宽度 175、175、250。grow 分的是剩余空间，不是总宽度，这是最容易算错的一点。

收缩同理但多一层权重：实际收缩量和 `flex-shrink × flex-basis` 成正比。两个 item basis 分别 200px 和 100px，shrink 都是 1，容器只剩 240px，要砍掉 60px，砍的比例是 2:1，分别少 40 和 20，最终 160 和 80。basis 大的砍得多，所以 shrink 相同不等于砍掉的像素相同。

日常写简写 `flex` 就够了，它依次是 grow、shrink、basis。几个常用值：

- `flex: 1` 等于 `1 1 0%`，basis 为 0，宽度完全按 grow 比例分，等宽分栏用它
- `flex: auto` 等于 `1 1 auto`，先按内容大小占位，剩余空间再平分，内容多的 item 底子更大
- `flex: none` 等于 `0 0 auto`，不放大不缩小，固定尺寸的头像、图标用它

`flex: 1` 和 `flex: auto` 的区别在 basis：一个从 0 起算，一个从内容起算。三个卡片想严格等宽用 `flex: 1`；想让长标题的卡片本来就宽一点，用 `flex: auto`。选错的表现是卡片宽度莫名不等，查半天发现是 basis 在作怪。

## item 属性里剩下的

`order` 改排列顺序，数值小的靠前，默认 0，可以为负。视觉顺序变了，DOM 顺序没变，键盘 Tab 和读屏软件走的还是 DOM 顺序。拿 order 做响应式重排时，这个不一致会坑到无障碍，重要内容别靠它调顺序。

`align-self` 让单个 item 覆盖容器的 `align-items`。一排卡片整体 stretch，其中一张想贴顶，写 `align-self: flex-start` 就行，不用动容器。

## 最常见的溢出坑

flex item 默认 `min-width: auto`，意思是它不会被压缩到内容宽度以下。文字区里有一串不换行的长 URL 或者长英文单词时，item 撑破容器，旁边的元素被挤出屏幕，`flex-shrink: 1` 写了也不管用，因为 min-width 拦在前面。

解法是给 item 写 `min-width: 0`，允许它缩到内容以下，再配合 `overflow: hidden` 或 `text-overflow: ellipsis` 处理文字。`flex-direction: column` 时对应的是 `min-height: 0`，内部滚动区域不生效多半是它。记住这条：flex 布局里出现「怎么都缩不下去」，先查 min-width。

另一个坑是百分比高度。item 的 `height: 100%` 要求容器有确定高度，容器高度靠内容撑开时百分比算不出来，表现是高度塌陷。等高需求优先靠 `stretch`，别绕道百分比。

## 和 Grid 怎么选

Flexbox 管一维，Grid 管二维。判断方法：排列方向只有一个、item 尺寸由内容决定、需要按剩余空间弹性分配，用 Flexbox，比如导航、工具栏、表单行。行列都要对齐、布局先于内容定好，用 Grid，比如整页骨架、卡片矩阵、相册。两者经常嵌套：页面骨架 Grid，骨架里面的导航栏 Flexbox，各管一层。

边界也清楚：Flexbox 做不了跨行跨列的对齐，换行后的第二行和第一行列宽对不齐，那是 Grid 的活；Grid 做弹性分配不如 Flexbox 顺手，内容驱动的横排硬用 Grid 会写一堆模板列。选的时候看问题是一维还是二维，别看哪个属性记得熟。
