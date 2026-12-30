---
author: Marshall
pubDatetime: 2026-04-12T13:27:07Z
title: "React 合成事件"
slug: react-synthetic-events
featured: false
draft: false
tags:
  - React
description: "onClick 拿到的不是原生事件，而是 React 包了一层的 SyntheticEvent。事件统一委托到根节点处理，冒泡顺序、stopPropagation 的实际效果都和原生写法有差别。"
---

列表里有 1000 行，每行一个删除按钮。原生写法如果给每个按钮都 `addEventListener`，就是 1000 个监听器，行删掉还要记得解绑。React 里写 `onClick` 看起来也是绑在按钮上，其实一个监听器都没绑在按钮上。

React 把事件统一委托到根节点。点击发生后，原生事件先冒泡到根，React 再根据组件树模拟一遍捕获和冒泡，依次调用沿途组件的 onClick。这个包了一层的事件对象，就是 SyntheticEvent。

## 委托到哪一层

React 17 之前委托到 document，17 之后改到根容器，也就是 `createRoot` 挂的那个节点。这个改动解决了一个实际问题：页面上跑多个 React 应用、或者 React 应用嵌在别的框架里时，事件互不干扰，不会一个应用 stopPropagation 把另一个应用的事件也掐了。

但是委托也带来一个顺序问题。原生监听器和 React 的 onClick 谁先执行，取决于原生监听器绑在哪：绑在按钮本身或中间元素上，先于 React 执行，因为事件要先冒泡到根，React 才开始分发；绑在 document 上，则在 React 之后。在组件里用 ref 加原生监听、同时又写 onClick，两边逻辑有依赖时，这个顺序要想清楚。

```tsx
function Row() {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const handler = () => console.log('原生监听');
    el.addEventListener('click', handler);
    return () => el.removeEventListener('click', handler);
  }, []);
  return <button ref={ref} onClick={() => console.log('React onClick')}>删除</button>;
}
// 点击后先打印「原生监听」，再打印「React onClick」
```

## SyntheticEvent 里有什么

常用属性和原生事件基本对齐：`target`、`currentTarget`、`preventDefault()`、`stopPropagation()` 都有。原生的事件对象放在 `nativeEvent` 上，需要原生特有属性时从那里取。

`target` 和 `currentTarget` 的区别在委托场景下更明显：target 是实际被点的元素，currentTarget 是当前处理函数挂的那个元素。列表行里点到图标，target 是图标，currentTarget 是行。想拿行的数据，用 currentTarget 或者闭包里的 id，不要指望 target。

事件池是老版本的事。React 17 之前 SyntheticEvent 对象会被复用，事件处理函数执行完属性就被清空，异步回调里再读 `event.target.value` 会拿到 null，当时要调 `event.persist()`。17 之后事件池取消，异步读没问题。维护老项目时看到 persist，可以确认是历史遗留，新代码不用写。

## 冒泡和阻止传播

React 的冒泡是按组件树模拟的，不是按 DOM 树。Portal 渲染到 body 末尾的弹窗，在 DOM 上离父组件很远，但点击弹窗里的按钮，事件照样冒泡到父组件的 onClick，因为组件树里它就是子节点。做弹窗时如果父层有个点击关闭的逻辑，弹窗内部点击会误触发，要在弹窗内容上 stopPropagation。

stopPropagation 阻止的是 React 模拟的后续传播，它同时也会调原生事件的 stopPropagation，所以绑在 document 上的原生监听也收不到。但是反过来不行：原生监听器里 stopPropagation，事件到不了根节点，React 的 onClick 就整个不触发了，排查「按钮点了没反应」时，这个方向值得查一下。

捕获阶段写 `onClickCapture`，先于冒泡阶段的 onClick 执行。实际用得少，常见场景是埋点统计、或者在子组件处理之前先拦截。

## 哪些事件不委托

不是所有事件都走委托。scroll、focus、blur 这类不冒泡的事件，React 单独处理：onFocus、onBlur 实际用的是 focusin、focusout，所以它们能冒泡，和原生 focus 的行为不一样，写失焦校验时心里要有数。媒体事件、load 之类直接绑在元素上。

高频事件比如 onMouseMove、onScroll，React 不做节流，处理函数里 setState 就是每帧渲染。需要节流自己加，或者用 ref 存值、requestAnimationFrame 合并。

## 和原生事件怎么选

日常交互用 onClick 这类合成事件就够了，自动清理、不用管解绑，批量更新也跟着生效。只有几种情况需要原生监听：监听 window 的 resize、scroll，监听 document 的点击用来关闭下拉菜单，或者要 passive 选项优化滚动性能。这类监听记得在 useEffect 的清理函数里解绑，漏解绑在组件反复挂载卸载时会叠加，表现是处理函数执行好几遍。

还有一个坑：合成事件处理函数里 setState 会被批量更新，原生监听里在 React 18 之前不会。同一逻辑从 onClick 挪到 addEventListener，渲染次数可能变化，前面 setState 那篇讲过这个差别。React 18 之后两边一致，这个坑基本消失，但老项目还在。
