---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "内联元素导致父级容器尺寸稍大"
slug: inline-element-parent-size
featured: false
draft: false
tags:
  - CSS
description: "图片放进 div 后容器总比图片高几像素，底部多出一条缝，原因是内联元素按文字基线对齐，基线下方给字母下伸部留了空间。"
---

一张高 200px 的图片放进 div，div 的高度量出来是 204px 左右，图片底部多出一条几像素的缝，背景色从缝里透出来。图片没写 margin，div 没写 padding，缝就是凭空多出来的。

原因在内联元素的排版方式。`img` 默认是内联级元素，浏览器把它当成一个大号文字排进一行里。文字排版有基线（baseline），字母坐在基线上，而 g、y、p 这类字母的下半截要伸到基线以下，所以一行文字的高度不止基线以上的部分，基线下方还要留出下伸部的空间。图片的底部默认和基线对齐，基线下方那截预留空间就成了图片底部的缝。

缝的高度取决于父元素的 font-size 和 line-height。字号 16px、line-height 1.5 的容器里，缝大约 4 到 5px。字号越大缝越宽，父元素字号改成 32px，缝能到 8px 以上。所以这个 bug 有时候「换个页面就不复现」，其实是父级字号不同。

![image.png](https://bucket.naiquoy.com/2024/07/d450be70a7c06f5187df979b50bdef78.png)

这里还有一个隐藏角色：每一行内联内容里，浏览器都会假设存在一个看不见的零宽字符，按父元素的 font-size 和 line-height 参与排版，规范里叫 strut。哪怕容器里只有一张图片、一个字都没有，这行也被当成「有文字的一行」来算高度，基线和下伸部预留照样存在。所以删掉图片周围的空白文本没有用，缝不是空白字符造成的，和内联元素之间的空格间距是两个不同的问题。理解这一点之后，解法的思路就统一了：要么让图片脱离行内排版，要么改对齐方式，要么把行高和字号压到不预留空间。

## 解法一：display: block

图片单独占一行、周围没有文字时，把它改成块级元素：

```css
img {
  display: block;
}
```

块级元素不参与行内排版，没有基线，也就没有预留空间，容器高度严丝合缝等于图片高度。副作用是图片独占一行，后面的内容另起一行。图片本来就是整行展示的场景（文章配图、banner、卡片封面）正好符合，文字环绕图片的场景就不能用。很多 CSS reset 直接给 img 加 `display: block`，图的就是省掉这个坑，代价是需要内联图片时得手动改回来。

## 解法二：vertical-align

图片需要和文字同行时，改对齐方式，让它不再坐在基线上：

```css
img {
  vertical-align: bottom;
}
```

`vertical-align` 默认值是 `baseline`，改成 `bottom`、`top` 或 `middle` 都能消除底部的缝，区别在图片和同行文字的相对位置。图标和文字并排的按钮里，`vertical-align: middle` 最常用，图标大致和文字中线对齐。但是 middle 对齐的是基线加 x 高度的一半，不是严格的视觉居中，图标尺寸和字号差得多时看起来还是偏，这时候用 Flexbox 的 `align-items: center` 更准。vertical-align 适合图文混排的段落，组件级对齐交给 Flexbox。

## 解法三：line-height: 0

把父容器的行高压到 0：

```css
.wrapper {
  line-height: 0;
}
```

行高为 0，基线下方的预留空间跟着消失，缝没了。这个写法不动图片本身，图片保持内联。但是容器里只要有文字，文字会挤成一团甚至重叠，所以只适用于纯图片容器。还有个变体是父元素 `font-size: 0`，效果类似，同样只适合没有文字的容器。两种写法都属于「容器只装图片」的场景，而那种场景解法一更直接，所以 line-height: 0 的实际适用面很窄，知道原理即可。

再来看看第四种：父容器改 Flexbox。`display: flex` 之后图片变成 flex item，不再参与行内排版，缝自然消失，还顺带拿到对齐能力。图片加说明文字的卡片、头像加昵称的行，都适合这么处理。

## 怎么选

判断顺序很简单。图片独占一行，用 `display: block`，一行 CSS 解决。图文混排在同一段落里，用 `vertical-align`。图片和文字组成组件，用 Flexbox。`line-height: 0` 只在不能改图片 display、容器又没文字时用。

同样的坑不止 img。`video`、`canvas`、`iframe`、`svg` 这些替换元素默认都是内联级，放进容器都会在底部留缝，解法完全一致。`inline-block` 元素也参与基线对齐，一个 inline-block 的 div 里装了文字，它的基线是内部最后一行文字的基线，空的 inline-block 基线在底部 margin 边缘，几个 inline-block 并排时高低不齐，多半是这个原因，给它们统一写 `vertical-align: top` 就能对齐。

排查顺序也固定：容器比内容高几像素，先看内容是不是内联级元素，再看父级 font-size 和 line-height。确认是基线预留之后，按上面的场景选解法，别用负 margin 去抵那几像素，字号一变数值就对不上。
