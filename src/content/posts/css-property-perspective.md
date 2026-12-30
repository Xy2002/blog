---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "CSS Property - perspective"
slug: css-property-perspective
featured: false
draft: false
tags:
  - CSS
description: "css 属性 perspective 指定了观察者与 z=0 平面的距离，使具有三维位置变换的元素产生透视效果。z>0 的三维元素比正常大，而 z<0 时则比正常小，大小程度由该属性的值决定。"
---

css 属性  **`perspective`**  指定了观察者与 z=0 平面的距离，使具有三维位置变换的元素产生透视效果。z>0 的三维元素比正常大，而 z<0 时则比正常小，大小程度由该属性的值决定。

z 轴坐标值大于  `perspective`  属性值的部分不会绘制出来，因为此时三维元素在观察者后面。

当该属性值不为  `0`  和  `none`  时，会创建新的  层叠上下文。在这种情况下，容器内元素的层叠关系像是使用了  `position: fixed`  一样。
