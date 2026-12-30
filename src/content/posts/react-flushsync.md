---
author: Marshall
pubDatetime: 2026-04-12T13:26:52Z
title: "flushSync"
slug: react-flushsync
featured: false
draft: false
tags:
  - React
description: "setState 之后立刻读 DOM 读到的是旧值，flushSync 把回调里的更新同步刷到 DOM，打印和第三方库集成时才用得上。"
---

往列表里加一条新消息，然后立刻把容器滚到底部。代码写得很顺：先 `setMessages`，再读容器的 `scrollHeight` 并设置 `scrollTop`。但是滚完发现差了一截，因为读到的 `scrollHeight` 还是加消息之前的旧高度。

问题其实出在 React 的批处理上。`setState` 只是把更新排进队列，DOM 要等这一轮渲染提交之后才变，紧跟其后的同步代码读到的必然是旧 DOM。

## 强制同步刷新

思路一句话：把状态更新包进 `flushSync` 的回调，React 会在回调返回之前把更新同步提交到 DOM。

下面的代码在添加消息后立刻滚动，这次读到的高度就是新的：

```jsx
import { flushSync } from 'react-dom';

function handleAdd(text) {
  flushSync(() => {
    setMessages(prev => [...prev, text]);
  });
  // 到这里 DOM 已经更新完
  listRef.current.scrollTop = listRef.current.scrollHeight;
}
```

可以看出，`flushSync` 本身不返回有用的值，返回的是 `undefined`，它的作用全在时序上：回调里的更新不再排队等批处理，而是当场渲染、当场提交。回调执行完的那一刻，DOM 就是最新状态。

但是代价也在这里。批处理本来是把多次更新攒成一次渲染，`flushSync` 把这个优化拆掉了。回调里改 3 个状态，如果不用 `flushSync` 是一次渲染，包进去之后仍然是一次同步渲染，区别不大；真正的代价是频繁调用，比如在循环里对每条数据调一次，50 条数据就是 50 次同步渲染，页面会明显卡。官方的说法是它可能严重影响性能，这句话其实不夸张。

## 打印场景

再来看看一个更典型的场景：浏览器打印。`beforeprint` 事件触发时，打印对话框马上就要打开，这个时候再 `setState` 切到打印样式，正常批处理下 DOM 还没来得及更新，对话框里看到的还是屏幕样式。

下面的代码在 `beforeprint` 回调里用 `flushSync` 把状态刷进 DOM，同时留了一个没包的版本做对比：

```jsx
useEffect(() => {
  function handleBeforePrint() {
    flushSync(() => {
      setIsSyncPrinting(true);
    });
    setIsPrinting(true); // 没包 flushSync，打印时可能还是 false
  }
  function handleAfterPrint() {
    setIsSyncPrinting(false);
    setIsPrinting(false);
  }
  window.addEventListener('beforeprint', handleBeforePrint);
  window.addEventListener('afterprint', handleAfterPrint);
  return () => {
    window.removeEventListener('beforeprint', handleBeforePrint);
    window.removeEventListener('afterprint', handleAfterPrint);
  };
}, []);
```

可以看出，两个状态在同一个回调里设置，结果却不一样：包了 `flushSync` 的那个在打印对话框打开时已经是「是」，没包的那个大概率还停在「否」。这类浏览器 API 的特点是回调结束就立刻拿 DOM 去用，不给 React 留异步提交的时间，这个时候 `flushSync` 就是对的工具。

## 它会连带刷掉别的东西

`flushSync` 刷的不只是回调里的更新。其实为了把回调里的更新提交掉，React 可能顺带把之前挂起的更新、待执行的 Effect、甚至 Effect 里触发的更新一起刷掉。比如点击事件里已经排了一个更新还没提交，紧接着调 `flushSync`，那个更新会先被刷掉，然后才轮到回调里的。

还有一个边界和 Suspense 有关：如果同步刷新导致某个组件挂起，最近的 Suspense 边界可能会被迫显示 fallback。平时靠 transition 压住的 loading，这个时候可能直接闪出来。所以在有 Suspense 边界的树里用 `flushSync`，要预想 fallback 闪现的可能。

另外它不能在渲染过程中调用。组件函数执行到一半调 `flushSync`，React 会直接报错，因为渲染中途强制提交另一轮更新，状态就乱套了。它只能出现在事件处理、浏览器 API 回调、第三方库回调这类渲染之外的位置。

## 和 useLayoutEffect、requestAnimationFrame 比

如果用 `useLayoutEffect` 的话，思路是换个时序：状态照常异步更新，DOM 提交之后、浏览器绘制之前，effect 里再读布局、做滚动。

```jsx
useLayoutEffect(() => {
  listRef.current.scrollTop = listRef.current.scrollHeight;
}, [messages]);
```

这个时候滚动逻辑跟着 `messages` 的变化走，不需要谁来强制同步，批处理也保住了。代价是它对每次 `messages` 变化都生效，包括历史消息加载那种不需要滚到底的场景，得再加条件判断。

再来看看 `requestAnimationFrame`。把读 DOM 的代码推迟到下一帧，React 通常已经提交完了。但是这只是「通常」，帧回调和 React 提交之间没有契约保证，赶上长任务时读到的还是旧值，属于碰运气的写法。

判断其实可以这么分：更新和后续 DOM 操作都在 React 内部时，用 `useLayoutEffect`，这是正道；外部代码要求回调返回前 DOM 必须就绪，比如 `beforeprint`、第三方库的同步回调，这个时候才轮到 `flushSync`。`requestAnimationFrame` 两种场景都不该当作保证来用。

## 坑在哪

`flushSync` 最容易被滥用的方式，是拿它掩盖时序设计问题。读不到新 DOM 就包一层，包到最后每个事件处理里都有一个，批处理形同虚设，性能问题还查不到源头。

适用边界其实就一句话：只和 React 自己的 API 打交道时，它基本用不上；只有当浏览器 API 或第三方代码在回调结束时就要读 DOM，才把它拿出来，而且调用点越少越好。
