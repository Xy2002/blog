---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "块元素的默认 width"
slug: block-element-default-width
featured: false
draft: false
tags:
  - CSS
description: "块元素默认 width 是 auto 而不是 100%，auto 会先扣掉 margin、padding、border 再填满剩余空间，写成 100% 反而容易溢出。"
---

给一个块元素加了 `padding` 之后，横向滚动条突然冒出来了。代码里明明没写宽度，或者写了 `width: 100%` 想让它铺满。这两种情况结果完全不同，原因在默认值：块元素的默认 `width` 是 `auto`，不是 `100%`。

## auto 是怎么算的

常规流里的块盒有一条等式要满足：

```text
margin-left + border-left + padding-left + width
+ padding-right + border-right + margin-right
= 包含块的 content 宽度
```

`width: auto` 的意思是，这条等式里缺多少，`width` 就补多少。它和 `margin: auto` 是一类值，可以理解成“饥饿值”：尽可能长大，但只长到把等式填满为止，不会多出一像素。

拿具体数字看。容器 content 宽度 600px，里面的 `h1` 有 `margin-left: 16px`，其余为 0：

```css
.container { width: 600px; }
h1 { margin-left: 16px; }
```

`h1` 的 width 算出来是 584px，正好填满容器减去左边距的那部分。换成 `padding: 0 20px` 也一样，width 自动缩到 560px，盒子总宽还是 600px，不溢出。

## 写成 100% 会发生什么

`width: 100%` 的 100% 指包含块的 content 宽度，也就是上面例子里的 600px，而且在默认的 `content-box` 下，这个 600px 只算 content。padding 和 border 是另外加的：

```css
h1 {
  width: 100%;
  padding: 0 20px;
  border: 1px solid;
}
```

总宽变成 600 + 40 + 2 = 642px，比容器宽 42px，溢出就是这么来的。很多“明明写了 100% 怎么还超出”的问题，根源都在这里。

改法有两种。一种是干脆不写 width，让 auto 自己算，块元素本来就会填满。另一种是保留 `width: 100%`，同时加 `box-sizing: border-box`，让 100% 包含 padding 和 border。表单控件、图片这类元素默认不是块盒或者有固有尺寸，想铺满时确实要写 100%，这时候 border-box 基本是必配的。纯粹的块级容器则没必要写 100%，写了还要多操心一层。

## margin: auto 和 width: auto 抢空间

等式里同时出现多个 auto 时，分配规则有先后。`width` 是 auto，`margin` 也是 auto，width 先吃掉全部剩余空间，margin 只能拿到 0。这就是为什么块元素不设宽度时 `margin: 0 auto` 不居中：没有剩余空间可分。

反过来，width 定死，左右 margin 都是 auto，剩余空间平分给两个 margin，居中成立：

```css
.box {
  width: 300px;
  margin: 0 auto; /* 容器 600px 时，左右各 150px */
}
```

只有一个 margin 是 auto 时，它吃掉全部剩余，元素被推到另一侧。`margin-left: auto` 把元素顶到右边，导航栏里把按钮推到最右端用的就是这一招，不需要 float。

还有一个边界：等式算不平的时候怎么办。比如 width 定死 700px，容器只有 600px，左右 margin 又都是 0，超出的 100px 不会让 width 缩小，而是 `margin-right` 被强制改成 -100px 来配平（LTR 方向下）。元素照样溢出，只是账算平了。定宽元素塞进窄容器不会自动变窄，这一点和 flex item 的默认收缩行为不一样，别混。

## 不是所有 auto 都填满

auto 的行为取决于元素类型，上面说的填满只适用于常规流块盒。再来看看几个常见的例外：

- `inline-block`、`float`、绝对定位元素的 `width: auto` 是 shrink-to-fit，宽度由内容决定，最宽不超过包含块。按钮、浮动图片多宽就是内容多宽，原因在这里。
- flex item 的主轴尺寸由 flex-basis 和 flex-grow 分配，`width: auto` 退居其次；交叉轴上 `align-items: stretch` 默认拉满，看起来像填满，其实是 stretch 的效果。
- 表格、替换元素（img、video）有自己的尺寸规则，auto 通常取固有尺寸。

所以看到一个元素没铺满，先确认它是不是常规流块盒。给 `span` 写 `margin: 0 auto` 没反应、给浮动元素指望它自动变宽，都是拿块盒的规则套错了对象。

## 坑

`min-width` 和 `max-width` 会在 auto 算完之后再钳制一次。容器 600px，元素 `max-width: 400px; margin: 0 auto`，width 先按 auto 想填满，被 max-width 压到 400px，多出的 200px 再分给 auto margin，于是居中成立。这也是响应式容器最常见的写法：

```css
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
}
```

注意这里没写 width。写成 `width: 100%` 再加 padding，在 content-box 下小屏幕会溢出；加上 border-box 又能救回来。两种写法效果接近，但是 auto 版本少一层依赖，改 padding 时不用惦记 box-sizing 有没有配上。

最后一个容易忽略的点：百分比 width 的参照是包含块的 content 宽度，不含包含块的 padding。父元素 `width: 600px; padding: 0 50px`，子元素 `width: 100%` 是 600px，不是 700px。嵌套层级多了之后按视觉宽度估算百分比，经常差出父级的 padding。
