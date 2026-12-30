---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "可替换元素"
slug: replaced-elements
featured: false
draft: false
tags:
  - CSS
description: "img、video、iframe 这类元素的内容不由 CSS 渲染，尺寸规则也和普通盒子不同：固有尺寸、object-fit、基线对齐的坑都在这里。"
---

给一个 `<div>` 写 `width: 200px; height: 100px`，盒子就是这个尺寸，里面的文字排不下就溢出或者换行。给一张 `<img>` 写同样的尺寸，图片会被拉伸变形。区别在于 img 是可替换元素，div 不是。

可替换元素的内容来自文档之外：一张图片文件、一段视频、一个嵌套的页面。CSS 能决定这个元素在页面上占多大地方、放在哪里，但是元素内部长什么样，CSS 管不着。iframe 里有自己的文档和样式表，父页面的样式不会继承进去；video 的播放控件是浏览器画的，样式也改不了多少。

典型的可替换元素有 `img`、`video`、`iframe`、`embed`。`canvas`、`audio`、`object` 在特定情况下也按可替换元素处理。`input` 比较特殊，`type="image"` 时像 img 一样是可替换的，其他类型在规范里明确归为非可替换元素，渲染交给平台的原生控件。

## 固有尺寸

可替换元素自带固有尺寸和固有宽高比。一张 800×600 的图片，不写任何 CSS 时就按 800×600 显示，这是普通 inline 元素没有的待遇：给 `<span>` 写 width 和 height 是无效的，给 `<img>` 写就有效，因为它本质上是个带尺寸的盒子，只是默认 `display: inline` 参与行内排版。

只写一个方向时，另一个方向按固有宽高比自动算：

```css
img {
  width: 200px; /* 高度自动变成 150px，保持 4:3 */
}
```

两个方向都写死，比例对不上就变形。响应式图片的常见写法是只限制宽度、高度自动，再把尺寸提前告诉浏览器避免布局抖动：

```css
img {
  max-width: 100%;
  height: auto;
}
```

```html
<img src="photo.jpg" width="800" height="600" alt="示例图片" />
```

HTML 上的 width、height 属性现在的作用主要是让浏览器在图片加载完之前先算出宽高比、预留位置，减少 CLS。CSS 里的 `height: auto` 配合属性给的比例，加载前后的高度一致，页面不会跳。

## 内容怎么填满盒子

盒子尺寸和内容比例不一致时，`object-fit` 决定内容怎么塞进去，行为和 `background-size` 对应：

- `fill`：默认值，拉伸填满，变形。
- `cover`：等比放大到盖满盒子，多出的部分裁掉。头像、封面图常用这个。
- `contain`：等比缩小到完整放进盒子，留白。
- `none`：不缩放，按固有尺寸居中，超出裁掉。
- `scale-down`：在 none 和 contain 里取更小的那个。

```css
.avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  object-fit: cover;
}
```

64×64 的圆头像，不管上传的图片是横是竖，cover 都能填满不变形，代价是边缘被裁。裁的位置用 `object-position` 调，比如人像图 `object-position: top` 保住头顶。

不用 object-fit 的替代方案是把图片改成背景图，用 `background-size: cover`。效果一样，但是背景图没有 alt 文本、不能被搜索引擎收录、也不能右键保存，内容性图片不该这么写。object-fit 现在浏览器支持没有问题，优先用它。

## 基线对齐的空隙

图片下面多出几像素空隙，是可替换元素最常见的坑。img 默认 inline，排在文本行里按基线对齐，基线下面还要留出给字母下伸部（比如 g、y 的尾巴）的空间，于是图片底部和容器底部之间出现一条缝。容器高 200px、图片高 200px，量出来容器实际 204px 左右，就是这条缝。

解决办法三个，选一个就行：

```css
img {
  display: block; /* 脱离行内排版，没有基线问题 */
}
```

或者 `vertical-align: middle`（bottom、top 都行，只要不是 baseline），或者给父容器 `line-height: 0`。图片单独成行展示时 display: block 最干净；图片要和文字混排时用 vertical-align。

## 尺寸算不出来的时候

有几种情况固有尺寸不存在或者不可靠。SVG 没有写死 width、height 时固有尺寸可能只有宽高比没有具体数值，浏览器默认给 300×150 的替换元素默认尺寸，iframe、video 没写尺寸时也是这个 300×150。嵌入视频时看到一个小小的 300×150 框，多半就是没给尺寸。

canvas 的坑在另一边：它的固有尺寸是绘图缓冲区的像素数，CSS 尺寸和缓冲区尺寸是两回事。只写 CSS 把 canvas 拉大，画面会糊；要清晰得把 canvas 的 width、height 属性设成 CSS 尺寸乘以 devicePixelRatio，再用 ctx.scale 缩放坐标。

还有一个边界：`::before`、`::after` 伪元素对可替换元素基本无效。给 img 加伪元素做遮罩或者角标写不出来，因为内容区不归 CSS 渲染。想要角标，得在外面包一层容器，伪元素加在容器上。
