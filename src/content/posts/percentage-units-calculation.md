---
author: Marshall
pubDatetime: 2026-03-19T07:14:33Z
title: "百分比单位的计算方式"
slug: percentage-units-calculation
featured: false
draft: false
tags:
  - CSS
description: "margin-top: 10% 参照的不是高度而是包含块的宽度，width、height、top、translate 各自参照什么，逐个拆开算一遍。"
---

给一个盒子写 `padding-top: 10%`，直觉上应该参照高度算，毕竟是上下方向的内边距。实际结果不是这样：上下左右四个方向的 padding 百分比，全部参照包含块的宽度计算。margin 也一样，`margin-top: 10%` 拿的还是宽度。

包含块一般就是父元素的内容区。父元素宽 400px、高 1000px，子元素写 `padding: 10%`，四个方向都是 40px，而不是上下 100px、左右 40px。父元素高度怎么变，这 40px 都不动；父元素宽度变成 800px，四个方向立刻变成 80px。

## 为什么参照宽度

规范里 margin 和 padding 的百分比都定义为参照包含块的 inline size，横排文字下就是宽度。这样定有个实际好处：一个盒子四周的留白能保持相等，容器拉宽拉窄时比例不变。如果上下参照高度、左右参照宽度，同一个 `padding: 10%` 在宽扁容器和窄高容器里形状完全不同，写起来反而没法预测。

这个规则还带来一个经典用法：等比例盒子。想让一个盒子宽高比固定在 16:9，又不想写死高度，可以利用 `padding-top` 参照宽度这一点：

```css
.ratio-box {
  width: 100%;
  padding-top: 56.25%; /* 9 / 16 = 0.5625 */
  position: relative;
}

.ratio-box > .inner {
  position: absolute;
  inset: 0;
}
```

容器宽 800px 时 padding-top 就是 450px，盒子总高正好是宽度的 9/16，窗口怎么缩放比例都不变。内容得绝对定位铺满，因为正常流里的内容会把高度继续往上撑。这个技巧现在有 `aspect-ratio: 16 / 9` 可以替代，一行搞定，还不用绝对定位子元素。新代码直接用 aspect-ratio，padding 技巧只在维护老代码时需要认出来。

## 其他属性各参照什么

百分比不是统一规则，每个属性在规范里单独定义参照对象。常用的几个：

- `width`、`min-width`、`max-width`：包含块宽度。`width: 50%` 就是父内容区的一半，这个最符合直觉。
- `height`、`min-height`、`max-height`：包含块高度。但是有个前提，父元素高度得是确定的。父元素高度靠内容撑开时，子元素 `height: 50%` 算不出来，按 `auto` 处理。这是百分比高度最常见的坑，父级一路往上都要有确定高度，或者改用 flex、grid 让子元素拉伸。
- `top`、`bottom`：包含块高度；`left`、`right`：包含块宽度。定位偏移是按方向分开参照的，和 margin、padding 不一样。
- `font-size`：父元素的 font-size。父级 16px，`font-size: 150%` 就是 24px。
- `line-height`：元素自身的 font-size。`line-height: 150%` 和 `line-height: 1.5` 在当前元素上结果相同，但是继承行为不同：百分比算出的是一个固定像素值，子元素继承这个像素值；无单位的 1.5 继承的是倍数，子元素按自己的 font-size 重新算。字号层级多的页面里，这个差别会让小字号文本的行高莫名偏大，所以 line-height 一般写无单位数值。
- `border-radius`：参照元素自身的宽高，水平半径按宽度、垂直半径按高度。`border-radius: 50%` 在正方形上是正圆，在长方形上是椭圆，原因就在这里。
- `background-position`：参照的是容器尺寸减去背景图尺寸之后的剩余空间，不是容器本身。`background-position: 100% 100%` 是图片右下角对齐容器右下角，公式是 `(容器宽 - 图片宽) × 百分比`。按容器宽度理解的话，100% 时图片应该整个被推出去，实际并没有。

## translate 是个例外

再来看看 `transform: translate()`，它的百分比参照元素自身尺寸：`translateX(50%)` 是自身宽度的一半，`translateY(50%)` 是自身高度的一半，和父元素没关系。

这个例外恰好是居中写法的根基：

```css
.centered {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}
```

`top: 50%`、`left: 50%` 参照包含块，把元素左上角放到容器中心；`translate(-50%, -50%)` 参照自身，再往回挪半个身位。两组百分比参照对象不同，拼起来才成立。元素尺寸未知、还会变的弹窗和浮层，用这个写法不用 JS 测量。现在 flex 和 grid 的 `place-items: center` 更直接，父容器能改布局时优先用那两个；元素必须脱离文档流绝对定位时，translate 写法仍然好用。

## 容易算错的地方

几个实际写代码时容易翻车的点：

第一，`width: 100%` 加 padding 会溢出。默认 `box-sizing: content-box` 下，width 只算内容区，再加左右 padding 和 border，总宽就超过父元素。全局 `box-sizing: border-box` 之后 width 包含 padding 和 border，这个问题基本消失，这也是现在项目普遍重置 box-sizing 的原因。

第二，百分比 margin 参与 margin 合并。上下 margin 用百分比时数值随父宽度变化，合并结果也跟着变，响应式下间距忽大忽小。垂直间距想要稳定，用固定 px 或者 rem 更可控；百分比 margin 更适合用在左右方向做比例留白。

第三，包含块不总是直接父元素。绝对定位元素的包含块是最近的已定位祖先，中间隔了几层没定位的父元素都不算。`left: 10%` 参照的是那个祖先的宽度，排查偏移量对不上的时候，先确认包含块到底是谁。

说到底，百分比的参照对象得按属性记：margin 和 padding 四个方向全看宽度，height 看高度但要求父高确定，translate 看自身，background-position 看剩余空间。记混任何一个，算出来的像素值都会差出一截，而且不报错，只能靠量尺寸发现。
