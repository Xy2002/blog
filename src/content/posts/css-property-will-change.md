---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "will-change"
slug: css-property-will-change
featured: false
draft: false
tags:
  - CSS
description: "will-change 是提前通知浏览器某个元素要变，让它先准备好图层；写在样式表里长期挂着反而吃内存，正确用法是动画前后用脚本开关。"
---

抽屉滑出动画第一帧卡一下，后面就顺了。这种卡顿经常是因为浏览器在动画开始的那一刻才给元素建图层、上传纹理，第一帧的预算被准备工作吃掉。`will-change` 就是提前打招呼：这个元素的 transform 马上要变，先把优化准备好，动画开始时直接用。

它是一个提示，不是命令。浏览器可以采纳，也可以因为资源紧张忽略。理解这一点，后面的用法才不会跑偏。

## 值怎么写

`will-change` 接受逗号分隔的属性名列表，另外还有 `auto`、`scroll-position`、`contents` 三个关键词：

```css
.drawer {
  will-change: transform;
}
.fade {
  will-change: opacity, transform;
}
```

写哪个属性就只为哪个属性做准备。`will-change: transform` 时浏览器通常会把元素提升为独立合成层，动画时只需要在 GPU 上挪图层，不用重绘内容。写 `will-change: left` 就没这个待遇，left 变化要走布局和绘制，提前通知也省不掉多少。这也是动画优先用 transform 和 opacity 的原因：这两个属性能走合成，left、top、width 不能。

`scroll-position` 表示元素滚动位置要变，`contents` 表示内容要变，这两个用得很少，常规动画写具体属性名就够了。

## 不要写死在样式表里

最常见的误用是把 `will-change` 直接写进 CSS 类，元素从页面加载起就一直挂着。浏览器收到提示后会一直保持优化状态，图层一直占着内存不释放。

图层内存可以估算：一层 1920 × 1080 的图层，按每像素 4 字节算，大约 8MB。列表里 100 张卡片每张都写 `will-change: transform`，理论上就是 800MB 量级的纹理内存，低端机直接爆掉或者被浏览器强制降级，页面反而更卡。卡片尺寸小一点，比如 300 × 200，一层约 0.24MB，100 张也有 24MB，同样不是免费的。

正确做法是用脚本在变化前打开、变化后关掉：

```js
const drawer = document.querySelector(".drawer");

openButton.addEventListener("click", () => {
  drawer.style.willChange = "transform";
  requestAnimationFrame(() => {
    drawer.classList.add("open");
  });
});

drawer.addEventListener("transitionend", () => {
  drawer.style.willChange = "auto";
});
```

时序上有个细节：will-change 要提前一帧设置，给浏览器留出建图层的时间，和动画同一帧设置等于没提前。hover 场景可以借 hover 本身当提前量，鼠标移入时先设置，真正触发动画的点击发生时图层已经准备好了：

```css
.card:hover {
  will-change: transform;
}
```

但是 hover 写法在触屏设备上没有 hover 阶段，第一次点击直接触发动画，提前量就不存在了。触屏为主的页面还是靠脚本时序。

## 副作用和 transform 一样

`will-change` 写了会创建 stacking context 的属性时，效果和直接写那个属性一样。`will-change: opacity` 会立刻创建 stacking context，子元素 z-index 的比较范围随之改变，哪怕 opacity 本身还没变。`will-change: transform` 还会成为 fixed 后代的 containing block，元素内部如果有 fixed 弹窗，弹窗参照物就变了。

这意味着 will-change 不是无害的性能开关，它会提前改变布局语义。加上之后层级乱了、弹窗位置偏了，先怀疑它。

## 先确认真的卡

will-change 的定位是解决已经确认的性能问题，不是预防。页面本来就不卡，加了只会多占内存。判断顺序应该是：先在 DevTools 的 Performance 面板里录一段动画，看第一帧是不是有明显的图层创建或绘制开销，确认卡顿和图层准备有关，再加 will-change，加完再录一遍对比。没有这一步对比，加了到底有没有用纯属猜测。

很多卡顿其实和图层无关。比如动画里同时改了 width 触发重排，或者阴影面积太大绘制贵，这个时候 will-change 救不了，要改的是动画属性本身。把 left 动画换成 transform 往往比加 will-change 收益大得多。

再来看看和 `contain`、`content-visibility` 的分工。will-change 管的是单个元素即将发生的变化，提前准备；contain 管的是影响范围，告诉浏览器内部变化不外溢；content-visibility 管的是屏幕外元素干脆不渲染。长列表卡顿优先考虑后两个，单个元素的动画首帧卡顿才轮到 will-change。

## 适用边界

适合的场景很窄：已经定位到首帧卡顿、动画属性是 transform 或 opacity、元素数量少、能用脚本控制开关时机。抽屉、弹窗、轮播这类一次只动一个元素的动画是典型适用对象。

不适合的场景更多：给所有卡片批量加、写在全局选择器上、动画还没做就先加、指望它解决重排问题。还有一个收尾坑：动画被打断时 transitionend 可能不触发，will-change 就一直挂着不释放。开关逻辑要考虑中断路径，比如在关闭动画开始时一并重置，或者用 transitioncancel 事件兜底。
