---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "Style Observer：观测 CSS 属性变化"
slug: style-observer-css-property-changes
featured: false
draft: false
tags:
  - CSS
description: "DOM 有 MutationObserver，CSS 属性变化没有原生事件。轮询 getComputedStyle 能做但贵，借 transitionstart 触发回调是更巧的办法。"
---

DOM 变化有 MutationObserver，尺寸变化有 ResizeObserver，唯独 CSS 属性变化没有原生事件。想知道某个元素的 `--theme-color` 什么时候变了，或者 `visibility` 被谁改了，只能自己想办法。

## 轮询 getComputedStyle

最直白的做法是轮询：用 requestAnimationFrame 每帧读一次计算样式，和上一帧比对，变了就回调。[ComputedStyleObserver](https://github.com/keithclark/ComputedStyleObserver) 和 [StyleObserver](https://github.com/PixelsCommander/StyleObserver) 两个库都是这个路子。

问题在成本。`getComputedStyle` 会触发样式重计算，读的还是布局相关属性时还可能触发重排。一帧里观察 10 个元素、每个比对 5 个属性，就是 50 次读取，每秒 60 帧。元素数量一多，主线程就被轮询吃掉，页面该卡还是卡。只观察一两个元素、属性也少的时候，这个方案其实够用，代码也简单。

还有一个容易踩的点：读自定义属性要用 `getPropertyValue('--theme-color')` 按名字取，枚举计算样式时自定义属性不一定出现在列表里；`element.style` 只能读到内联样式，样式表里定义的变量读不到。观察变量变化必须走 getComputedStyle 按名取值。

## 借 transition 当事件源

再来看看 [bramus/style-observer](https://github.com/bramus/style-observer) 的做法，思路很巧：给要观察的每个属性挂一个极短的 transition，属性值一变，transition 就启动，监听 `transitionstart` 事件就能收到通知，完全不用轮询。

核心就三步。第一步给元素设置 transition，时长 0.001ms，timing 用 `step-start` 让它立刻开始：

```ts
const cssTransitionValue = observedProperties
  .map((prop) => `${prop} 0.001ms step-start`)
  .join(", ");

element.style.setProperty("transition", cssTransitionValue);
element.style.setProperty("transition-behavior", "allow-discrete");
```

第二步监听 `transitionstart`。第三步在回调里用 getComputedStyle 读当前值，和缓存的旧值比对，确认真的变了再通知外部。读值这一步省不掉，因为 transitionstart 事件只告诉哪个属性动了，不给新旧值。但是读取从每帧轮询变成了变化时才读，成本降了一个量级。

## allow-discrete 是关键

普通 transition 只对能插值的属性生效，`opacity` 从 0 到 1 可以平滑过渡，`visibility` 这种离散属性不行，值只能跳变，transition 不会触发。自定义属性也一样，没注册过的 `--theme-color` 属于离散动画。

`transition-behavior: allow-discrete` 改的就是这个规则：允许离散属性也参与 transition，值在某个时间点直接跳变，但是 transitionstart 事件照样发。观测方案要的正是这个事件，动画效果本身无所谓，0.001ms 的时长也看不出来。

## 缺陷

这个方案有几个边界要先知道：

- 会覆盖元素原有的 transition。库的源码里自己标了 TODO，`setProperty('transition', ...)` 直接把元素上已有的过渡动画冲掉。元素本身有 hover 过渡动画的话，两边会打架，需要把观察用的 transition 和业务的拼在一起写。
- 浏览器 bug 不少。离散 transition 和自定义属性组合时各家实现都有问题，有人专门收集了 [Discrete Transition Bug Reports](https://allow-discrete-bugs.netlify.app/)。上生产前要在目标浏览器上实测观察的属性。
- 只能观察提前列出的属性。transition 得逐个属性写，没列进去的属性变了不会有事件，通配符 `all` 在这里帮不上忙，因为还要靠事件区分是哪个属性变的。
- 值没变但被重新赋值，不会触发。transition 只在计算值真正变化时启动，这其实是好事，省得自己过滤。

## 选哪个

观察一两个元素、几个属性，轮询方案代码最少，性能也够。观察的元素多，或者观察的是 CSS 变量这类变化不频繁但要及时知道的，transition 方案更合适，前提是目标浏览器支持 `transition-behavior`，且元素上没有已有的 transition 要保。

其实还有第三条路：从源头控制。变量是自己代码改的，就在改的地方直接发事件或者走状态管理，别绕一圈去观测。只有变量来自外部、改动入口不受控的时候，比如第三方组件、主题切换脚本，才真的需要 Style Observer 这种观测手段。

## 参考

- [Introducing @bramus/style-observer, a MutationObserver for CSS](https://www.bram.us/2024/08/31/introducing-bramus-style-observer-a-mutationobserver-for-css/)
