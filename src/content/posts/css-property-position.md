---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "position"
slug: css-property-position
featured: false
draft: false
tags:
  - CSS
description: "position 五个值里 static、relative 还在文档流里，absolute、fixed 脱离文档流，sticky 卡在两者之间，各自的参照物和失效条件不同。"
---

角标要贴在头像右上角，导航栏要吸在页面顶部，弹窗要固定在屏幕中间，表格表头滚动时要停住。四个需求都靠 `position`，但用的是四个不同的值，参照物也各不一样。选错值的表现通常是元素跑到意想不到的位置，或者滚动时行为不对。

`position` 一共五个常用值：`static`、`relative`、`absolute`、`fixed`、`sticky`。前两个还在文档流里占位置，后两个脱离文档流，sticky 两边都沾。

## static：默认值

static 就是常规流布局，元素按 HTML 顺序一个接一个排。`top`、`right`、`bottom`、`left` 写了也不起作用，`z-index` 同样不生效，这是默认值，不用显式写。

有个例外要知道：flex 和 grid 的子元素即使是 static，`z-index` 也能生效。所以在 flex 容器里调层级没问题，脱离 flex 之后同样的写法就失效了。

## relative：占着位置偏移

relative 还在文档流里，原来的位置保留着，视觉上按 `top`、`left` 等偏移。偏移 10px 之后，它原来占的空间还在，后面的元素不会补上来，页面上会留一个洞。

```css
.badge {
  position: relative;
  top: -2px;
}
```

relative 更常见的用途其实是当参照物：给父元素写 `position: relative`，子元素的 absolute 就相对它定位。父元素自身不需要偏移，不写 top 和 left 就行。另外 relative 元素可以写 z-index 参与层级比较，这一点 static 做不到。

## absolute：脱离文档流找祖先

absolute 把元素从文档流里拿出来，不再占位置，其他元素当它不存在一样排布。定位参照是最近的非 static 祖先，找不到就一路往上到初始包含块，基本等于页面根部。

```css
.avatar-wrap {
  position: relative;
  width: 64px;
  height: 64px;
}
.dot {
  position: absolute;
  top: 0;
  right: 0;
  width: 12px;
  height: 12px;
  border-radius: 50%;
}
```

红点贴在头像右上角，靠的就是父元素的 relative。父元素漏写 relative 时，红点会跑去贴最近的某个祖先甚至页面右上角，这是 absolute 最常见的翻车方式。

不写 `top`、`right`、`bottom`、`left` 中的任何一个时，absolute 元素停在它本来在文档流里的位置，也就是静态位置。这个特性有时候很有用：下拉菜单紧跟在按钮后面写在 DOM 里，只写 `position: absolute` 不写坐标，它就自然出现在按钮下方，不用手动算偏移。但是前面的元素尺寸一变，静态位置也跟着变，依赖它之前要想清楚稳定性。

同时写 `left: 0; right: 0` 再加固定宽度和 `margin: 0 auto`，元素会在参照物里水平居中；四个方向都写 0 再加 `margin: auto`，水平垂直一起居中。弹窗居中在 flex 普及之前就是这么做的，现在 flex 和 grid 更直观，这个写法主要在需要脱离文档流又要居中时才用。

## fixed：相对 viewport

fixed 和 absolute 很像，同样脱离文档流，区别在参照物：fixed 相对初始包含块，也就是 viewport，页面滚动时它不动。回到顶部按钮、固定导航栏、弹窗遮罩都用它。

不写坐标时 fixed 元素也停在静态位置，但是保持 fixed 特性。下面这个例子里 box 没写 top 和 left，初始位置遵循流布局，在 wrapper 的 padding 内侧：

```html
<div class="wrapper">
  <div class="box"></div>
</div>
<style>
  * {
    box-sizing: border-box;
  }
  div {
    border: 1px solid black;
  }
  html {
    height: 1000px;
  }
  .wrapper {
    height: 200px;
    width: 200px;
    padding: 20px;
  }
  .box {
    height: 100px;
    width: 80px;
    position: fixed;
  }
</style>
```

![截屏2024-09-27 11.03.56.png](https://bucket.naiquoy.com/2024/09/61f6db9c22ba69558f8a027fbdcbd50f.png)

滚动页面之后，box 停在屏幕原地，不跟着文档走：

![截屏2024-09-27 11.04.02.png](https://bucket.naiquoy.com/2024/09/084f19a50381e56fa25ea202522b8b92.png)

fixed 有个经典失效场景：祖先元素写了 transform、filter、perspective、`will-change: transform`、`contain: paint` 中任何一个，fixed 的参照物就从 viewport 变成那个祖先，滚动时跟着祖先走。弹窗莫名其妙不固定了，先沿祖先链查这几个属性。移动端还有个坑，虚拟键盘弹起时 viewport 高度变化，贴底的 fixed 元素可能被键盘顶起或者遮住，输入框场景要单独测。

## sticky：滚到阈值就粘住

sticky 在文档流里占位置，滚动到阈值之前跟普通元素一样，碰到阈值就粘住，直到父元素滚出范围。

```css
th {
  position: sticky;
  top: 0;
  background: #fff;
}
```

表头吸顶、侧边栏跟随、分组列表的组标题都用它。必须写 `top`、`bottom`、`left`、`right` 至少一个作为粘住的阈值，不写就不粘，表现和 relative 一样。

sticky 失效的原因通常有三个。父元素高度不够，粘住的活动范围只有父元素那么高，父元素滚过去它就跟着走了，这其实是正常行为，写错了父级结构才会觉得失效。祖先元素写了 `overflow: hidden`、`overflow: auto`、`overflow: scroll`，粘住的参照变成那个祖先的滚动区域，页面级滚动就粘不住了，这个最隐蔽。还有就是 top 阈值写了负值或者百分比算出来不对。

再来看看 sticky 和 fixed 的取舍。导航栏吸顶用 sticky 时，它在文档流里占着位置，页面内容不会被盖住，不用给 body 加 padding-top 补偿；fixed 导航栏脱离文档流，内容会钻到它下面，要手动留出等高空白。能用 sticky 的场景优先 sticky，弹窗、遮罩这类必须脱离文档流的才用 fixed。

## z-index 只在定位元素上比

最后说层级。z-index 只对非 static 元素和 flex、grid 子元素生效，而且比较范围是同一个 stacking context 内部。子元素 z-index 写 9999 也盖不过父元素同级的一个普通元素，如果父元素自己创建了 stacking context 且层级更低。层级调不明白的时候，先查祖先链上有没有 transform、opacity、contain 这类创建 stacking context 的属性，而不是继续把数字写大。
