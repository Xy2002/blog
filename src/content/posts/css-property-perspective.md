---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "perspective"
slug: css-property-perspective
featured: false
draft: false
tags:
  - CSS
description: "perspective 决定 3D 变换有没有纵深感，写在父元素上和写成 transform 函数效果不同，数值大小直接换算成缩放比例。"
---

卡片翻转动画写了 `transform: rotateY(180deg)`，翻起来却像一张纸片在平面上压扁再展开，没有立体感。缺的就是 `perspective`。它指定观察者与 z=0 平面的距离，元素在 z 轴上往前走就变大，往后退就变小，纵深感就是这么来的。

没有 perspective 时，3D 变换按正交投影算，rotateY 只是把宽度按余弦压扁。加上之后，靠近观察者的那条边会放大，远离的那条边会缩小，看起来才像真的在转。

## 数值怎么换算

`perspective` 的值是一个长度，单位通常是 px，表示眼睛离屏幕多远。缩放比例有现成公式：

```text
scale = perspective / (perspective - z)
```

拿 `perspective: 500px` 算几个点。元素在 z=0 时 scale 是 1，正常大小；`translateZ(100px)` 往前走 100px，scale = 500 / 400 = 1.25，放大到 125%；`translateZ(-100px)` 往后退，scale = 500 / 600 ≈ 0.83，缩小到 83%。z 越接近 500，scale 越大，z 达到或超过 500 时元素跑到了观察者身后，直接不绘制。

数值大小决定透视强弱。`perspective: 200px` 时眼睛贴得很近，rotateY 一点角度边缘就夸张地放大，容易变形；`perspective: 1000px` 时透视很弱，接近平面效果。卡片翻转这类 UI 动画常用 600px 到 1000px，200px 以下基本只适合故意夸张的效果。元素本身尺寸也影响观感，200px 宽的卡片用 800px 和 400px 宽的卡片用 800px，透视强度看起来不一样，数值要按元素尺寸试，不能抄一个固定值到处用。

## 写在父元素上还是写成函数

`perspective` 有两种写法，效果不一样。

第一种写在父元素上，子元素共享同一个观察点：

```css
.scene {
  perspective: 800px;
}
.card {
  transition: transform 0.6s;
}
.scene:hover .card {
  transform: rotateY(180deg);
}
```

第二种写成 transform 函数，写在元素自己身上：

```css
.card {
  transform: perspective(800px) rotateY(45deg);
}
```

区别在多个元素一起动的时候。父元素写法下，所有子元素共用一个消失点，排成一排的卡片各自转的时候透视方向是连贯的，像站在同一个位置看一排实物。函数写法下每个元素有自己的观察点，每张卡片都正对着观察者转，排在一起时透视方向各算各的。

判断标准很简单：一组元素要营造同一个 3D 空间，用父元素写法；单个元素独立做个倾斜、翻转效果，函数写法少一层 DOM，更省事。还有一个顺序坑，函数写法里 `perspective()` 必须写在其他变换前面，写成 `rotateY(45deg) perspective(800px)` 透视就不生效了，因为变换是从左往右依次应用的。

## perspective-origin

观察点默认在元素中心，可以用 `perspective-origin` 挪位置，取值和 `transform-origin` 类似，写百分比或 top、left 这类关键词：

```css
.scene {
  perspective: 800px;
  perspective-origin: 50% 0;
}
```

观察点挪到顶部之后，元素旋转时看起来像从上方俯视。做倾斜卡片跟随鼠标的效果时，观察点位置和旋转角度要一起调，只改角度不改观察点，边缘放大的方向会显得别扭。

## 多层嵌套要 preserve-3d

perspective 只对直接子元素的 3D 变换生效。结构再深一层，比如场景里有卡片，卡片里有正反两面，中间层默认会把 3D 空间压平，子元素的 translateZ 和 rotate 就失去纵深。

```css
.scene {
  perspective: 800px;
}
.card {
  transform-style: preserve-3d;
  transition: transform 0.6s;
}
.face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
}
.face-back {
  transform: rotateY(180deg);
}
```

`transform-style: preserve-3d` 让中间层保留 3D 空间，正反两面才能真的背靠背。`backface-visibility: hidden` 负责翻过去之后把背面藏起来，不然会看到镜像的正面内容。

但是 preserve-3d 有个限制：中间层只要写了 `overflow: hidden`、opacity 小于 1、filter 这类会强制分组的属性，preserve-3d 就被浏览器改回 flat，3D 效果直接塌掉，而且控制台不报错。翻转动画突然变平面，先查中间层有没有这些属性。

## 副作用：stacking context 和 fixed

`perspective` 的值不是 `none` 时，会创建 stacking context，子元素的 z-index 只能在内部比较。还会成为 `position: fixed` 后代的 containing block，容器里的 fixed 元素不再相对 viewport 定位。这个行为和 transform 一样，做全屏弹窗时如果祖先链上有 perspective，弹窗位置就会偏，排查时往祖先上找 transform、filter、perspective 这几个属性。

再来看看它和 `translateZ` 的配合。只写 perspective 不写任何 3D 变换，页面看起来毫无变化，因为所有元素都在 z=0 平面上，scale 恒等于 1。perspective 本身不产生效果，它只是给子元素的 3D 变换提供投影方式。反过来，只写 rotateY 不写 perspective，变换照样执行，只是没有纵深。两个要一起出现才有立体感，缺哪个都达不到效果，但缺的方式不同，排查时别混。

## 适用边界

perspective 适合翻转、倾斜、3D 轮播这类明确需要纵深的动画。普通 hover 放大用 scale 就够了，引入 perspective 只会多一层 stacking context 的麻烦。数值也不要写太小，200px 以下的强透视在小元素上还行，放到 600px 宽的弹窗上边缘会拉伸得很夸张。先从元素宽度的 2 到 4 倍开始试，再按观感微调。
