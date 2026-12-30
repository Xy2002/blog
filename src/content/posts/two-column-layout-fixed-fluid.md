---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "左侧固定、右侧自适应的两栏布局"
slug: two-column-layout-fixed-fluid
featured: false
draft: false
tags:
  - CSS
description: "左侧 200px 固定、右侧占满剩余空间，flex 和 grid 各一行搞定，float 和绝对定位是老办法，代价各不相同。"
---

后台页面最常见的骨架：左边导航栏固定 200px，右边内容区占满剩下的宽度，窗口拉伸时只有右边跟着变。实现方法有四种，新项目其实只需要在 flex 和 grid 里选一个，另外两种知道原理、能认出老代码就行。

HTML 结构四种方法共用：

```html
<div class="container">
  <aside class="left">左侧固定宽度</aside>
  <main class="right">右侧自适应宽度</main>
</div>
```

## flex

```css
.container {
  display: flex;
}

.left {
  width: 200px;
  flex-shrink: 0;
}

.right {
  flex: 1;
  min-width: 0;
}
```

左侧写死 200px，再加 `flex-shrink: 0` 防止空间不足时被压缩。右侧 `flex: 1` 占满剩余空间，容器 1200px 时右侧就是 1000px，容器缩到 800px，右侧自动变 600px。

`min-width: 0` 是关键的一行。flex 子元素默认最小宽度等于内容宽度，右侧放一张宽表格或者一长串不换行的文本，子元素拒绝收缩，整个布局被撑出横向滚动条。加上 min-width: 0，右侧才肯缩，内部溢出交给自己的 overflow 处理。

flex 的好处是顺带解决对齐：两栏等高是默认行为，左侧导航想垂直居中或者底部对齐，align-items 一行搞定。缺点是栏宽写在子元素上，布局结构分散在两处，栏数变多时不如 grid 一眼看清。

## grid

```css
.container {
  display: grid;
  grid-template-columns: 200px 1fr;
}
```

一行定义完两列：第一列 200px，第二列 1fr 占满剩余。子元素不用写任何宽度，结构全在容器上。列间距用 `gap: 16px`，不用给子元素加 margin 还要算最后一个。

grid 同样有最小宽度坑，1fr 的实际含义是 `minmax(auto, 1fr)`，内容太宽时列会被撑大。写成 `grid-template-columns: 200px minmax(0, 1fr)` 就免疫了。

选 flex 还是 grid，看布局会不会长大。单纯两栏、以后可能加第三栏或者调整顺序，flex 灵活；页面骨架是二维的，头部横跨两列、底部通栏，grid 用 `grid-template-areas` 把结构画出来，后期改版只动模板字符串。实际项目里骨架用 grid、栏内小布局用 flex，是很常见的组合，不用二选一站队。

## float

flex 和 grid 出现之前的做法：左栏浮动，右栏用 BFC 避开浮动。

```css
.left {
  float: left;
  width: 200px;
}

.right {
  overflow: hidden; /* 形成 BFC，不和浮动元素重叠 */
}
```

右栏形成 BFC 后不会钻到浮动元素下面，自动占满剩余宽度。父容器还要处理高度塌陷，浮动元素不撑父高，得加 clearfix 或者给父容器也 `overflow: hidden`。

问题不止清浮动。两栏不等高，左侧背景色短一截；栏间距要靠 margin 算；右栏 overflow: hidden 顺带把下拉菜单、tooltip 这类要溢出显示的东西也裁掉。新项目没有用 float 做页面骨架的理由，只在文字环绕图片这种 float 的本职场景用它。

## 绝对定位加 margin

```css
.container {
  position: relative;
}

.left {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 200px;
}

.right {
  margin-left: 200px;
}
```

左栏脱离文档流钉在左边，右栏用 margin-left 让出 200px。`top: 0; bottom: 0` 让左栏和容器等高，看着像那么回事。

代价是左栏高度不参与容器高度计算。右栏内容很短、左栏菜单很长时，容器高度只按右栏算，左栏会溢出到容器外面，盖住下面的页脚。左栏宽度改了，右栏的 margin-left 得同步改，两个数字散在两处，早晚对不上。绝对定位适合做覆盖层和角标，做主骨架是拿自己跟文档流较劲。

## 响应式时怎么办

固定 200px 在窄屏上占掉大半。flex 和 grid 都能用媒体查询切成单列，改动很小：

```css
@media (max-width: 768px) {
  .container {
    grid-template-columns: 1fr;
  }
}
```

左侧导航在移动端通常变成顶部横条或者抽屉，这个切换点和样式细节看设计稿，但是骨架层面 grid 只改一行模板就完成重排，float 和绝对定位版本要改的东西多得多。这也是新项目直接上 flex 或 grid 的实际理由，不只是写法短。
