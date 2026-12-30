---
author: Marshall
pubDatetime: 2026-03-19T07:48:55Z
title: "仅用 CSS 实现高度和宽度动画"
slug: css-height-width-animation
featured: false
draft: false
tags:
  - CSS
description: "height 从 0 过渡到 auto 以前做不到，只能用 max-height 或 JS 测量凑数；interpolate-size 和 calc-size() 让长度与 auto 之间可以直接插值。"
---

折叠面板展开动画是个老问题：收起时 `height: 0`，展开时 `height: auto`，加上 `transition` 却不生效，面板直接跳变。原因很简单，过渡需要两个可插值的数值，`auto` 不是数值，浏览器不知道中间帧该多高。

以前的凑法有三种，各有毛病。`max-height` 从 0 过渡到一个拍脑袋的大值，比如 500px，内容实际只有 120px 时动画前半段在空转，速度看起来先快后慢，收起时还有延迟。JS 先测量 `scrollHeight` 再写具体像素，效果准确，但是要写事件处理和清理逻辑，内容变化时还得重测。grid 的 `grid-template-rows: 0fr` 到 `1fr` 过渡是纯 CSS 里相对干净的办法，后面细说。

新方案是 `interpolate-size` 属性和 `calc-size()` 函数，让长度和固有尺寸关键字之间可以直接插值。

## interpolate-size

`interpolate-size` 控制固有尺寸关键字能不能参与插值。默认值 `numeric-only`，只允许数值之间过渡，`auto`、`min-content`、`max-content`、`fit-content` 这些关键字不参与。改成 `allow-keywords` 之后，长度到关键字的过渡就通了：

```css
:root {
  interpolate-size: allow-keywords;
}

.panel {
  height: 0;
  overflow: hidden;
  transition: height 0.3s ease;
}
.panel.open {
  height: auto;
}
```

这个属性可继承，写在 `:root` 上全站生效，也可以只给某个组件开。展开高度就是内容真实高度，动画速度均匀，不用猜 max-height，也不用 JS 测量。宽度同理，`width: 0` 到 `width: max-content` 的横向展开也能过渡。

但是要注意，动画的仍然是 height 本身，每一帧都要重新布局。面板内容简单时没问题，里面塞了长列表、复杂嵌套时，逐帧 layout 的开销会显形，掉帧先怀疑这里。能用 transform 做的动画还是优先 transform，height 动画适合折叠面板、展开更多这类结构确实在变的场景。

## calc-size()

`calc-size()` 解决的是另一个问题：在固有尺寸的基础上做计算。比如展开高度是 auto 再减 10px，或者宽度是 fit-content 加 2rem。普通 `calc()` 里不能出现 `auto`，`calc-size()` 可以：

```css
.box {
  width: calc-size(fit-content, size + 2rem);
}
.panel.open {
  height: calc-size(auto, size - 10px);
}
```

两个参数：第一个是基准，可以是固有尺寸关键字，也可以嵌套另一个 `calc-size()`；第二个是计算式，用关键字 `size` 引用基准值。上面第一行就是内容宽度再加 2rem 的留白。

`calc-size()` 和 `interpolate-size` 是配套的。只写 calc-size 不开 allow-keywords，尺寸计算能成立，但是从 0 过渡到 calc-size(auto, ...) 时插值还是不通。两个一起开，动画和计算才都齐。

## 和 grid 方案对比

在 interpolate-size 普及之前，纯 CSS 的最优解是 grid 行高过渡：

```css
.panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.3s ease;
}
.panel.open {
  grid-template-rows: 1fr;
}
.panel > div {
  overflow: hidden;
}
```

`fr` 是数值，可以插值，1fr 对应内容高度，动画速度也是均匀的。代价是多一层包裹元素，内部还要 `overflow: hidden` 防内容溢出，结构上比直接动画 height 别扭一点。

判断很直接：目标浏览器支持 interpolate-size，就用它，代码最接近直觉，折叠状态和展开状态各写一行 height。不支持时退回 grid 方案，不要退回 max-height 拍脑袋，动画节奏问题在内容高度变化大时非常明显。JS 测量方案只在需要精确控制动画曲线、或者要和滚动位置联动时才值得写。

## 兼容和兜底

这套能力目前是 Chromium 系先落地的，Safari 和 Firefox 的支持进度要上线前现查，别凭印象。兜底写法用 `@supports` 分流：

```css
@supports (interpolate-size: allow-keywords) {
  :root { interpolate-size: allow-keywords; }
  /* height: 0 -> auto 的过渡写在这里 */
}
```

不支持的浏览器走 grid 方案或者直接无动画切换。无动画切换其实没那么糟，折叠面板瞬间展开在可用性上没有损失，损失的只是观感；为了观感引入 JS 测量加一堆边界处理，性价比通常不高。

参考：[Animate to height: auto (and other intrinsic sizing keywords) in CSS](https://developer.chrome.com/docs/css-ui/animate-to-height-auto/)

## 坑

`overflow: hidden` 不能省。高度动画过程中内容比容器高，不裁剪的话文字会溢出来盖住下面的元素，动画结束才恢复正常，看起来像闪了一下。

另一个坑是过渡期间内容本身在变。图片异步加载、字体替换让 auto 高度中途变化，动画终点跟着挪，可能出现一次跳变。给图片预留 aspect-ratio 占位，能把这个变量去掉。

最后，`interpolate-size: allow-keywords` 写在 `:root` 上会影响全站所有尺寸过渡，原本靠“auto 不参与过渡”实现瞬间切换的地方，可能会突然开始动画。存量项目里先在组件范围内开启，确认没有误伤再考虑全局。
