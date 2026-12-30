---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "BFC（块格式化上下文）"
slug: bfc-block-formatting-context
featured: false
draft: false
tags:
  - CSS
description: "父元素只装浮动子元素时高度塌陷为 0、子元素 margin 穿透父元素，都是没形成 BFC 的表现；display: flow-root 是现在无副作用的触发方式。"
---

父元素里只放了一个浮动图片，父元素高度变成 0，背景色消失，下面的内容顶了上来。给父元素加 `overflow: hidden` 又好了。这类“加个属性就好”的现象，背后是 BFC（Block Formatting Context，块格式化上下文）在起作用。

BFC 是一块独立的布局区域：内部元素怎么排、margin 怎么折叠、浮动怎么算高度，都在这块区域内部解决，不往外漏，外部的浮动也进不来。根元素 `<html>` 本身就建立了最外层的 BFC，页面默认的块级布局都在它里面。其他格式化上下文还有行内的 IFC、flex 的 FFC、grid 的 GFC，管的是各自容器内部的排布方式，这里只看 BFC。

## 什么时候形成 BFC

满足任一条件，元素就为其内容建立新的 BFC：

- 根元素 `<html>`
- `float` 不是 `none`
- `position` 是 `absolute` 或 `fixed`
- `display` 是 `inline-block`、`table-cell`、`table-caption`
- `overflow` 不是 `visible` 和 `clip`，比如 `hidden`、`auto`、`scroll`
- `display: flow-root`
- `contain` 是 `layout`、`content`、`paint` 或 `strict`
- flex、grid 容器的直接子元素（子元素自身不是 flex、grid、table 容器时）
- 多列容器，`column-count` 或 `column-width` 不是 `auto`

可以看出触发条件大多是其他布局手段的附带效果。浮动元素自己形成 BFC，所以浮动元素内部的 margin 不会和外面折叠；`overflow: hidden` 形成 BFC 纯属副作用，早期拿它清浮动就是借的这个副作用。

## BFC 解决三个具体问题

**包含浮动。** BFC 会扩展高度，把内部浮动后代算进去。父元素只装浮动子元素时高度塌陷，给父元素形成 BFC 就恢复：

```css
.parent {
  display: flow-root;
}
.parent img {
  float: left;
  width: 120px;
  height: 80px;
}
```

父元素高度变成 80px，不再是 0。

**阻止 margin 折叠穿透。** 子元素 `margin-top: 24px`，父元素没设 margin，页面上父元素却离上面隔了 24px，这是子元素的 margin 和父元素的 margin 折叠、穿透到了外面。父元素形成 BFC 后，内部 margin 不再和外部折叠，24px 留在父元素内部，表现为内容下移而不是整个父元素下移。相邻兄弟之间的 margin 折叠在 BFC 内部照常发生，BFC 挡的只是跨边界的那部分。

**不和外部浮动重叠。** 形成 BFC 的块盒，边框盒不会和同一上下文里的浮动元素重叠。左边一个 200px 宽的浮动侧栏，右边的正文块形成 BFC 后会自动缩到剩余宽度，而不是文字绕着图片排、背景却钻到图片底下：

```css
.sidebar { float: left; width: 200px; }
.content { display: flow-root; } /* 占据剩余宽度，不环绕 */
```

这是 flex、grid 普及之前做两栏布局的常用手法。现在两栏布局直接用 flex 或 grid 更清楚，BFC 这条规则的价值主要体现在看懂老代码，以及处理图文混排时正文不该环绕的场景。

另外 `clear` 只对同一 BFC 内的浮动生效，跨 BFC 清不掉。元素写了 `clear: both` 却没躲开浮动，先看它和浮动元素是不是在同一个 BFC 里。

## 触发方式怎么选

历史上清浮动、挡 margin 折叠的写法各有副作用：

- `overflow: hidden`：会裁掉溢出内容，下拉菜单、阴影、tooltip 伸出容器就被切掉；`overflow: auto` 可能多出滚动条。
- `float` 套 float：父元素自己浮动，宽度收缩、还要处理它和后续元素的纠缠。
- clearfix 伪元素：`::after { content: ""; display: block; clear: both; }`，只解决包含浮动，不挡 margin 折叠。
- `display: flow-root`：专门为形成 BFC 设计，没有裁剪、没有滚动条、宽度行为和普通块盒一致。

判断很简单：新代码一律 `display: flow-root`。看到老代码里的 `overflow: hidden` 先确认它到底是想裁剪内容还是借 BFC，想借 BFC 的换成 flow-root 之前，要检查有没有元素依赖那个裁剪效果，换完菜单被放出来盖住别的内容，也是一种事故。

flex、grid 容器内部其实已经不需要操心这些：flex item、grid item 本身就形成独立的格式化环境，margin 不折叠，浮动在 item 上不生效。所以 BFC 的实际战场是常规流文档排版：文章页、图文混排、老式 float 布局。组件内部用 flex、grid 排布时，高度塌陷和 margin 穿透基本不会出现。

## 坑

`display: flow-root` 只形成 BFC，不改变元素自身的宽度行为，它还是块盒，`width: auto` 照样填满包含块。想让它同时收缩宽度，得另外处理，别指望 flow-root 一并解决。

还有一个隐蔽的点：`overflow: hidden` 形成 BFC 的同时会让元素成为滚动容器，`position: sticky` 的子元素粘贴范围随之改变。sticky 突然不粘了，往上找祖先的 overflow，往往就是它。换成 flow-root 后 sticky 恢复，这也是优先用 flow-root 的另一个理由。

最后，BFC 不是越多越好。每形成一个 BFC 就多一层隔离，内部浮动、margin 的行为都和外部切断。调试布局时遇到“margin 没按预期折叠”“浮动没影响到外面”，先确认中间是不是隔了一层 BFC，比逐个属性试错快。
