---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "事件流"
slug: event-flow
featured: false
draft: false
tags:
  - JavaScript
description: "点一个按钮，父元素的 click 也跟着触发，这是冒泡。事件从 window 向下捕获、到目标、再向上冒泡，委托、stopPropagation 和 preventDefault 分别管哪一段。"
---

页面上有个卡片，卡片里有个删除按钮。给卡片绑了点击跳转详情，给按钮绑了点击删除，结果点删除的时候详情页也跳了。原因就是事件冒泡：点击发生在按钮上，但是事件会一路向上，经过卡片、body、html，最后到 window，沿途绑了 click 的元素全都会被触发。

事件的完整路线分三段。捕获阶段从 window 向下，依次经过目标的各个祖先；目标阶段到达真正被点击的元素；冒泡阶段再从目标的父元素一路向上回到 window。默认绑定的监听器在冒泡阶段触发，`addEventListener` 第三个参数传 `true` 或者 `{ capture: true }`，才改到捕获阶段。

```html
<div id="outer">
  <button id="inner">删除</button>
</div>
<script>
  const outer = document.getElementById("outer");
  const inner = document.getElementById("inner");

  outer.addEventListener("click", () => console.log("outer 捕获"), true);
  inner.addEventListener("click", () => console.log("inner 目标"));
  outer.addEventListener("click", () => console.log("outer 冒泡"));
  // 点按钮输出：outer 捕获 → inner 目标 → outer 冒泡
</script>
```

目标元素自己身上的监听器有个细节：不管注册时写的是捕获还是冒泡，都在目标阶段按注册顺序执行，`event.eventPhase` 是 2。想靠捕获让目标自己的某个监听器先跑，是行不通的，只能调整注册顺序。

## 捕获什么时候用

日常开发 90% 的场景用冒泡就够了，捕获主要解决两类问题。一类是在事件到达目标之前先拦截，比如全局埋点统计点击，或者下拉菜单点外部关闭：在 document 上用捕获监听 click，先判断点击位置在不在菜单内。另一类是处理不冒泡的事件，`focus` 和 `blur` 不冒泡，想在容器层面感知内部焦点变化，要么用捕获监听，要么改用会冒泡的 `focusin`、`focusout`。后者语义更直接，能用 `focusin` 就不用捕获。

还有个历史原因顺带一提：早期 Netscape 用捕获模型，IE 用冒泡模型，W3C 标准把两个都收了，所以现在是先捕获后冒泡的完整路线。

## 事件委托

冒泡最实际的用途是事件委托。列表有 1000 项，每项都绑一个 click，就是 1000 个监听器；只在父元素上绑 1 个，靠冒泡拿到点击，内存和绑定开销都小得多。动态增删列表项也不用重新绑，新加的项自动被父元素接住。

```js
const list = document.getElementById("list");
list.addEventListener("click", (event) => {
  const item = event.target.closest("[data-id]");
  if (!item || !list.contains(item)) return;
  console.log("点击了", item.dataset.id);
});
```

这里分清两个属性。`event.target` 是真正被点击的最深层元素，可能是列表项里面的 span；`event.currentTarget` 是绑监听器的那个元素，也就是 list，整个传播过程中它随当前执行的监听器变化。用 `closest` 从 target 往上找带 `data-id` 的祖先，比直接判断 `event.target` 是不是 li 稳得多，因为点到内部图标、文字时 target 都不是 li 本身。

但是委托也有代价。事件要冒泡到父元素才处理，中间任何一层调用了 `stopPropagation`，委托就接不到。排查"点了没反应"的时候，先查是不是子组件把冒泡拦了。

## stopPropagation 和 preventDefault 别混

这两个方法管的是完全不同的事。`stopPropagation()` 阻止事件继续传播，捕获阶段调用，事件到不了目标；冒泡阶段调用，祖先收不到。它不阻止默认行为，链接照样跳转。它也不阻止同一元素上的其他监听器执行，那个要用 `stopImmediatePropagation()`，它连同元素上排在后面的监听器一起拦掉。

`preventDefault()` 反过来，只阻止浏览器默认行为：链接不跳转、表单不提交、复选框不勾选。事件该冒泡还冒泡。能不能阻止看 `event.cancelable`，是 `false` 的事件调用了也没用。表单校验失败时两个都要：`preventDefault` 拦提交，冒泡则一般不用拦。

回到开头卡片和删除按钮的问题，修法是在按钮的处理器里 `stopPropagation()`。但是这个修法有副作用：以后想在 document 上做全局点击统计，点删除按钮的事件被拦在半路，统计不到。更稳的做法是卡片的处理器里先判断 `event.target` 是不是来自删除按钮，是就跳过跳转，让事件继续冒泡。判断逻辑收在消费方，不切断传播链，后面加全局监听不会踩坑。

边界就一条：`stopPropagation` 只在确实要把事件隔离在组件内部时用，比如弹窗内部点击不触发外部关闭。用之前先想想，有没有靠冒泡吃饭的祖先监听器，包括事件委托和全局埋点。想不起来就别拦，用 target 判断代替。
