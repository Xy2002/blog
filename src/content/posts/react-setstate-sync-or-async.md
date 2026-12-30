---
author: Marshall
pubDatetime: 2026-04-12T13:27:08Z
title: "setState 是同步还是异步"
slug: react-setstate-sync-or-async
featured: false
draft: false
tags:
  - React
description: "setState 调用后立刻读 state，读到的还是旧值。原因不是异步，而是 React 把多次更新攒起来批量处理；React 18 之后 setTimeout 和原生事件里也一样攒。"
---

点击按钮，`setCount(count + 1)` 之后立刻 `console.log(count)`，打印出来还是旧值。这个现象几乎每个写 React 的人都会撞上一次，然后得出结论：setState 是异步的。

其实这个说法不准确。setState 本身没有变成异步操作，React 做的是批量更新：把同一轮事件处理里的多次更新攒起来，事件处理函数跑完之后统一渲染一次。读到的旧值，是因为当前这次渲染用的 state 本来就是一个快照，更新还没轮到它。

## 为什么要攒

一个点击处理函数里连着改三个 state，如果每次都立刻渲染，组件要渲染三遍，中间两遍的结果用户根本看不到，纯浪费。

```tsx
function handleClick() {
  setCount(count + 1);
  setFlag(!flag);
  setName('next');
  // 这里读 count、flag、name，全是更新前的值
}
```

攒起来之后只渲染一遍。这就是「异步」感的来源：更新被推迟到了当前函数执行完之后。

还有一个连带坑：连续三次 `setCount(count + 1)`，结果只加 1。因为三次读到的 count 都是同一个快照值，算出来的都是 `count + 1`。想连加三次，要用函数式更新，让 React 把上一次的结果传进来：

```tsx
setCount((c) => c + 1);
setCount((c) => c + 1);
setCount((c) => c + 1); // 结果 +3
```

## React 18 之前：看上下文

老版本里批量更新只在 React 管辖范围内生效：合成事件处理函数、生命周期方法里，更新会被攒起来。但是到了 `setTimeout`、Promise 回调、原生 `addEventListener` 里，批量上下文已经结束，每次 setState 都立刻同步渲染一遍。

```tsx
// React 17 及以前
setTimeout(() => {
  setCount(1); // 立刻渲染
  setFlag(true); // 再渲染一遍
}, 0);
```

同一段代码，放在 onClick 里渲染一遍，挪进 setTimeout 里渲染两遍，行为不一致，排查性能问题时很容易漏掉这一层。

## React 18：自动批量更新

React 18 把批量更新推广到了所有场景，setTimeout、Promise、原生事件里也攒。条件是用 `createRoot` 挂载，老的 `ReactDOM.render` 不享受这个行为，升级时漏改挂载方式，就会发现「明明升了 18，行为还是旧的」。

这个时候再问同步还是异步，答案基本统一了：更新总是被攒起来，在当前任务结束后统一处理。可以看出 React 的方向是让开发者不用关心更新发生在什么上下文里。

确实需要立刻拿到渲染结果的场景也有，比如更新完马上要量 DOM 高度、或者要把滚动位置顶回去。这时用 `flushSync` 强制同步渲染：

```tsx
import { flushSync } from 'react-dom';

flushSync(() => setCount(count + 1));
// 这里 DOM 已经是新值了
```

但是 flushSync 会打断批量更新，频繁用等于把性能优化还回去，只适合量尺寸、处理滚动这类必须读最新 DOM 的地方。普通的「更新后做点事」，用 useEffect 监听 state 变化，或者直接在事件处理函数里用算好的新值，不要绕一圈等 state。

## 几个容易混的点

类组件的 setState 第二个参数是回调，更新完成后执行；Hooks 的 setter 没有这个回调，写了也不会报错，就是不执行，迁移老代码时容易踩。

还有，批量更新攒的是渲染，不是把更新丢掉。函数式更新按顺序排队执行，每一步都拿到上一步的结果，这点可以放心。真正会丢更新的是直接传值又连着传好几次，前面说的连加三次只加一就是这种情况。

再来看看一个实际场景：分页组件点下一页，要发请求，还要把页码显示更新。如果写成 setPage(page + 1) 之后拿 page 去拼请求参数，请求发出去的还是上一页的数据，界面页码和列表内容对不上，刷新一下又好了，这种 bug 特别难查，因为代码看着没毛病。正确写法是先算出 nextPage 变量，setPage(nextPage)，请求也用 nextPage，两边用同一个值，不依赖 state 更新时机。

最后是边界：不要指望 setState 之后立刻读到新值，也不要为了读新值到处加 flushSync。把新值先算出来存进变量，后续逻辑用变量，渲染交给 React，这个习惯能避开大部分相关问题。
