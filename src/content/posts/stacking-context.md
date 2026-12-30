---
author: Marshall
pubDatetime: 2026-03-19T07:47:32Z
title: "层叠上下文"
slug: stacking-context
featured: false
draft: false
tags:
  - CSS
description: "z-index 写到 9999 还被盖住，多半是父元素形成了层叠上下文，子元素的 z-index 只在父级内部有效。"
---

弹窗的 z-index 写了 9999，还是被导航栏盖住。再把数值加大也没用，因为问题不在数值大小，在层叠上下文。

层叠上下文可以理解成一个独立的堆叠分组。元素一旦形成层叠上下文，它和它的所有子元素在父级里作为一个整体参与排序，子元素的 z-index 只在组内有效，跨不出组。弹窗 z-index 9999 所在的组如果整体排在导航栏的组下面，组内数值再大也翻不了身。

## 哪些情况形成层叠上下文

常见的触发条件：

- 根元素 `<html>`，天然一个。
- `position: relative/absolute` 且 `z-index` 不是 `auto`。注意只写 position 不写 z-index 不形成，这是最容易记错的一条。
- `position: fixed` 或 `sticky`，不写 z-index 也形成。
- flex 或 grid 容器的子元素，且 `z-index` 不是 `auto`。这时候子元素不用定位，z-index 直接生效。
- `opacity` 小于 1。哪怕 0.99，也形成。动画里 opacity 从 1 淡出，中间帧突然形成层叠上下文，子元素的堆叠关系会跟着变，闪烁类 bug 经常出在这里。
- `transform`、`filter`、`backdrop-filter`、`perspective`、`clip-path`、`mask` 不为 `none`。
- `isolation: isolate`，专门用来显式创建。
- `mix-blend-mode` 不为 `normal`。
- `contain: layout`、`contain: paint` 或包含它们的组合值，比如 `contain: strict`。
- `will-change` 指定了上面这些属性，或者 `z-index`。

可以看出触发条件远不止定位加 z-index。给一个容器加了 transform 做动画，顺带就把它变成了一个堆叠分组，里面的下拉菜单 z-index 再高也出不去。排查盖不住的问题时，要查的是祖先链上有没有这些属性，而不是继续加数值。

## z-index: auto 和 0 的区别

定位元素 z-index 写 `auto` 和写 `0`，层级相同，按文档顺序后写的盖住先写的。但是 `auto` 不形成层叠上下文，子元素的 z-index 还能和外面的元素直接比较；`0` 形成，子元素被关在组内。

这个区别在做组件时很实际。卡片里有个下拉菜单要盖住后面的卡片，卡片本身如果写了 `position: relative; z-index: 0`，菜单在卡片内部 z-index 写多少都出不了卡片的组，后面的卡片只要层级相同且文档顺序靠后，就能盖住菜单。把卡片的 z-index 改回 auto，或者给当前卡片单独抬高，问题就解了。

## 一个具体例子

父元素 `.parent` 是 absolute 加 `z-index: 10`，里面两个子元素 z-index 分别是 2 和 15；外面的兄弟元素 `.sibling` 是 relative 加 `z-index: 4`：

```html
<style>
.parent {
  position: absolute;
  z-index: 10;
  width: 200px;
  height: 200px;
  background: lightblue;
}
.child {
  position: absolute;
  z-index: 2;
  width: 100px;
  height: 100px;
  background: salmon;
  top: 50px;
  left: 50px;
}
.child2 {
  position: absolute;
  z-index: 15;
  width: 100px;
  height: 100px;
  background: lime;
  top: 100px;
  left: 100px;
}
.sibling {
  position: relative;
  z-index: 4;
  width: 200px;
  height: 200px;
  background: lightgreen;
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

结果是 parent 整个组盖在 sibling 上面，因为 10 大于 4，比较的是组和组。child 的 2 和 sibling 的 4 根本不在一个比较范围里，child2 的 15 也只决定它在组内盖住 child。把 sibling 的 z-index 改成 11，整个 parent 组连同两个子元素一起被压下去，child2 的 15 救不回来。

![层叠上下文示例](https://bucket.naiquoy.com/2024/09/54335c0e6f7987952b39a25d2cb083e4.png)

## 同一个上下文里怎么排序

没有 z-index 参与时，同一个层叠上下文内部按固定顺序画，后画的盖住先画的：根元素的背景和边框在最底下，然后是负 z-index 的子上下文，再是块级背景、浮动元素、行内内容，接着是 z-index 为 auto 或 0 的定位元素，最后是正 z-index，数值大的在上面。

这解释了两个常见现象。一是负 z-index 元素会钻到父元素背景后面，甚至看不见，前提是父元素没有形成层叠上下文；父元素加 `isolation: isolate` 之后，负 z-index 只沉到组内最底，露在父背景之上。二是文字默认盖在块背景上，因为行内内容排在块级背景后面画，不需要给文字加任何定位。

## isolation: isolate 的用法

z-index 军备竞赛的典型场景：页面有 sticky 导航栏，内容区三张卡片，中间那张要盖住左右两张，给它加了 z-index。滚动之后卡片盖到了导航栏上面，于是给导航栏也加更大的 z-index。后面再来个弹窗，又得加。数值越写越大，谁也不敢改。

换个思路，给卡片的容器加 `isolation: isolate`，卡片的 z-index 就被关在容器内部，怎么写都盖不到导航栏。导航栏和弹窗在根上下文里用小数值排好顺序就行。isolation 不影响布局、不改变渲染，只是划一条堆叠边界，组件库里给每个组件根节点加这个，能省掉大量跨组件的 z-index 冲突。

边界也要说清：isolation 解决的是组内数值外溢，解决不了真正需要跨层级的元素。弹窗、下拉菜单这类要盖住一切的东西，该用 portal 挂到 body 下，或者用 Popover API、dialog 的 top layer，那是另一套机制，z-index 在 top layer 面前同样无效。
