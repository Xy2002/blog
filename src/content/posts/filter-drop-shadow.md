---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "filter - drop shadow"
slug: filter-drop-shadow
featured: false
draft: false
tags:
  - CSS
description: "透明 PNG 和不规则图标用 box-shadow 会得到一个矩形阴影，filter: drop-shadow() 按 alpha 通道的形状投影，代价是性能和层叠上下文的副作用。"
---

一张透明底的 PNG 图标，或者一个 CSS 画的三角形气泡，加上 `box-shadow` 之后阴影是一个规整的矩形，和图形本身的轮廓对不上。问题出在 `box-shadow` 的工作方式：它在元素的整个边框盒后面画阴影，只认盒子，不认盒子里面的内容长什么样。图片透明的部分，在它看来和不透明的部分没有区别。

这个时候换 `filter: drop-shadow()`。`filter` 是给元素加图形效果的属性，模糊、变色这些都归它管，`drop-shadow()` 是其中一个函数。它先看元素的 alpha 通道，哪里不透明、哪里透明，按实际形状生成阴影。三角形投出三角形阴影，镂空的图标阴影也跟着镂空。

![截屏2024-09-02 09.45.34.png](https://bucket.naiquoy.com/2024/09/23d6ba0a926737c1fff02847e9d4dfea.png)

## 语法

```css
.icon {
  filter: drop-shadow(2px 4px 6px rgba(0, 0, 0, 0.3));
}
```

参数顺序是水平偏移、垂直偏移、模糊半径、颜色。和 `box-shadow` 对比一下，少了两个东西：没有 spread（扩散半径），也没有 `inset`（内阴影）。想让阴影比图形大一圈，`box-shadow` 写 `0 0 0 4px` 就行，`drop-shadow` 做不到，只能靠加大模糊半径凑，效果还不一样。颜色可以省略，省略时取 `color` 的值，这一点和 `box-shadow` 相同。

再来看看叠加。`filter` 可以串多个函数，`drop-shadow` 也能写两次：

```css
.badge {
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.2))
          drop-shadow(0 8px 16px rgba(0, 0, 0, 0.15));
}
```

一层贴身的锐利阴影加一层大范围的柔和阴影，这是卡片阴影的常见配方。`box-shadow` 用逗号分隔多层，`filter` 是空格串联，写混了整条声明直接失效，不报错，排查时先看这个。

## 和 box-shadow 怎么选

判断标准就一条：阴影要贴合盒子还是贴合内容。

卡片、按钮、弹窗这类矩形元素，用 `box-shadow`。它便宜，能写 spread 和 inset，还能用逗号叠很多层。元素有 `border-radius` 时阴影跟着圆角走，这点 `box-shadow` 也处理得对。

透明图片、SVG 图标、不规则形状（三角形、气泡的小尾巴、clip-path 裁出来的图形），用 `drop-shadow`。clip-path 的场景尤其典型：元素被裁成六边形，`box-shadow` 还是按裁剪前的矩形投，`drop-shadow` 放在父元素上则按裁剪后的形状投。注意要放在父元素上，因为 `filter` 和 `clip-path` 写在同一个元素上时，filter 先作用、clip-path 后裁剪，阴影会被一起裁掉。

文字阴影还有第三个选项 `text-shadow`。纯文字用它最直接，偏移和模糊参数齐全，不用动 filter。文字和图标混排、想让两者阴影连成一片时，`drop-shadow` 作用在容器上更合适，它把整个容器渲染成一张图再投影，文字和图标的阴影自然合并。

## 性能代价

`drop-shadow` 比 `box-shadow` 贵。`box-shadow` 浏览器画起来相对轻，`filter` 要把元素先渲染到离屏缓冲，再做一遍图像处理。静态图标加一个没问题，麻烦的是动画：对 `filter` 做 transition 或者逐帧改偏移量，等于每帧重跑一遍滤镜，低端机上直接掉帧。hover 时阴影加深这种需求，优先考虑只改 `opacity` 或 `transform` 的方案，比如预先放一层阴影元素淡入。实在要动 filter，元素面积越小越好，别给整屏容器加。

还有个连带影响：`filter` 会创建层叠上下文（stacking context），还会成为固定定位后代的包含块。也就是说，子元素写了 `position: fixed`，本来相对视口定位，祖先一旦有 filter，它就改成相对这个祖先定位，滚动时跟着跑。这个坑和 `transform`、`will-change` 是同一类，给容器加 drop-shadow 之前先确认里面没有 fixed 元素。

## 边界情况

阴影被裁掉是另一个常见问题。`drop-shadow` 的阴影画在元素盒子外面，父元素如果有 `overflow: hidden`，超出部分直接切掉，看起来像阴影缺了一边。给父元素留足 padding，或者把 overflow 去掉，二选一。

半透明元素的效果也要注意。元素本身 opacity 是 0.5 时，alpha 通道整体减半，阴影跟着变淡，这是按形状投影的必然结果，想要浓阴影就得把颜色的 alpha 调回去。另外 `drop-shadow` 的模糊半径算法和 `box-shadow` 不完全一致，同样的 6px 视觉上略有差别，两个方案混用在同一界面里时，数值对齐了看起来也可能不齐，靠肉眼微调。

适用边界总结成一句：形状不规则才轮到 `drop-shadow`，矩形元素老老实实 `box-shadow`，纯文字 `text-shadow`。用错工具的代价不只是阴影形状不对，还有性能和定位的连带问题。
