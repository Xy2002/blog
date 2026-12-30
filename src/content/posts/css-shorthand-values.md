---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "CSS shorthand 的值顺序"
slug: css-shorthand-values
featured: false
draft: false
tags:
  - CSS
description: "margin 写两个值是上下、左右，border-radius 写两个值是对角，gap 写两个值是行、列；shorthand 的顺序每个属性各算各的，写在后面还会重置长属性。"
---

`margin: 8px 16px` 是上下 8px、左右 16px，这个顺序多数人记得住。但是 `border-radius: 8px 16px` 是左上右下 8px、右上左下 16px，`gap: 8px 16px` 是行间距 8px、列间距 16px，`overflow: hidden auto` 是 x 方向 hidden、y 方向 auto。shorthand 没有统一的值顺序，每个属性按自己的逻辑定，靠一个口诀记全部必然出错。

## 四边类：上右下左

margin、padding、border-width、border-style、border-color、inset 这类四边属性，顺序是从上开始顺时针：上、右、下、左。值的个数决定怎么补齐：

```css
.box {
  margin: 8px;                /* 四边都是 8px */
  margin: 8px 16px;           /* 上下 8px，左右 16px */
  margin: 8px 16px 24px;      /* 上 8px，左右 16px，下 24px */
  margin: 8px 16px 24px 4px;  /* 上 8px，右 16px，下 24px，左 4px */
}
```

补齐规则是镜像：两个值时上下共用第一个、左右共用第二个；三个值时左右共用第二个。记忆方法就是从上开始顺时针写，缺的从对边抄。

实际写代码时，两个值和四个值最常用，三个值容易看错，评审时还要停下来想一下左右是多少。三个值的场景拆成两个值加一个长属性反而清楚：

```css
.box {
  margin: 8px 16px;
  margin-bottom: 24px;
}
```

## 四角类：从左上角顺时针

border-radius 是四角属性，顺序是左上、右上、右下、左下，同样顺时针，但是起点和四边类不同。两个值时是对角成对，不是上下成对，这是和 margin 最大的区别。

```css
.card {
  border-radius: 8px 16px;  /* 左上、右下 8px；右上、左下 16px */
}
```

弹窗只有上边两个角圆，写 `border-radius: 16px 16px 0 0`；叶子形状对角圆，写两个值正好。把 margin 的顺序套到 border-radius 上，圆角位置就整体错位一格。

## 两轴类：先行后列、先 x 后 y

gap、overflow 这类两轴属性只接受一到两个值。gap 是行间距在前、列间距在后：

```css
.grid {
  gap: 8px 16px;  /* row-gap: 8px; column-gap: 16px */
}
```

overflow 是 x 在前、y 在后：

```css
.panel {
  overflow: hidden auto;  /* overflow-x: hidden; overflow-y: auto */
}
```

这两个顺序和日常说法正好相反，中文说横竖、英文说 width height，都是水平在前，但 gap 和 overflow 的定义里垂直方向排前面。写反了不会报错，只是间距和滚动方向互换，排查时很难一眼看出来。

## 复合类：顺序任意但会重置

border、background、font、flex 这类复合 shorthand，值的顺序相对自由，浏览器按类型识别：

```css
.box {
  border: 1px solid #ddd;
  flex: 1 1 auto;
}
```

但是这类 shorthand 有个更重要的特性：没写到的子属性会被重置为初始值。`background: url(a.png)` 会把之前设置的 `background-color`、`background-size`、`background-repeat` 全部重置。font 更狠，`font: 16px sans-serif` 会重置 line-height、font-weight、font-style，之前单独写的 `line-height: 1.6` 如果排在前面就被冲掉。

```css
.text {
  line-height: 1.6;
  font: 16px sans-serif;  /* line-height 被重置为 normal */
}
```

顺序换过来，或者把 line-height 写进 font 里用斜杠分隔，才保得住：

```css
.text {
  font: 16px/1.6 sans-serif;
}
```

background 也有斜杠语法，`background: url(a.png) center / cover no-repeat`，斜杠前面是 position，后面是 size，不写斜杠直接写 cover 是无效的。

## shorthand 和长属性的覆盖顺序

shorthand 和长属性在层叠里没有谁优先，完全看书写顺序和选择器权重，后写的赢：

```css
.box {
  margin-left: 32px;
  margin: 8px 16px;  /* margin-left 被覆盖成 16px */
}
```

组件库覆盖样式时经常栽在这里：以为单独写了 margin-left 就能改掉组件的 margin，结果组件的 shorthand 在层叠顺序上更靠后或者权重更高。排查覆盖不生效，先确认两条声明的先后和权重，不要急着加 `!important`。

再来看看逻辑属性这个替代选择。`margin-inline: 16px` 只管左右，`margin-block: 8px` 只管上下，`inset-inline-start` 对应方向相关的起始边。页面要支持 RTL 语言时，逻辑属性会自动翻转，物理属性写死的 left、right 不会。只做中文和英文页面，物理属性够用；要做多语言，间距和定位优先逻辑属性，shorthand 的四边顺序问题也顺带少了一半。

## 什么时候别用 shorthand

shorthand 省字，但是有三个场景长属性更合适。只改一个方向时，长属性意图明确，不用算补齐规则。需要被后续样式单独覆盖时，长属性留的覆盖点更细。复合 shorthand 里只想改一个子属性时，比如只改 background-color，写长属性不会重置其他子属性。

留一个坑收尾：`border: none` 和 `border: 0` 效果接近但不完全一样，前者把 border-style 设为 none，后者把 border-width 设为 0。后面如果有样式单独设置了 border-width，想恢复边框时两者的表现不同。重置边框时想清楚后面还要不要再打开，不要随手混用。
