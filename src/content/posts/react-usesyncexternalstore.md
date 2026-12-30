---
author: Marshall
pubDatetime: 2026-04-12T13:27:39Z
title: "useSyncExternalStore"
slug: react-usesyncexternalstore
featured: false
draft: false
tags:
  - React
description: "useSyncExternalStore 是一个让你订阅外部 store 的 React Hook。"
---

`useSyncExternalStore` 是一个让你订阅外部 store 的 React Hook。

被订阅的这个外部 store 实际上是基于发布订阅模式创建的一个可更新状态的一个类或者一个单独的文件。

s

## **Reference**

**`useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)`**

它返回 store 中数据的快照。你需要传两个函数作为参数：

1. `subscribe` 函数应当订阅该 store 并返回一个取消订阅的函数。
2. `getSnapshot` 函数应当从该 store 读取数据的快照。

### **参数**

-   `subscribe`：一个函数，接收一个单独的 `callback` 参数并把它订阅到 store 上。当 store 发生改变，它应当调用被提供的 `callback`。这会导致组件重新渲染。`subscribe` 函数会返回清除订阅的函数。
-   `getSnapshot`：一个函数，返回组件需要的 store 中的数据快照。在 store 不变的情况下，重复调用 `getSnapshot` 必须返回同一个值。如果 store 改变，并且返回值也不同了（用 `[Object.is](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Object/is)` 比较），React 就会重新渲染组件。
-   **可选** `getServerSnapshot`：一个函数，返回 store 中数据的初始快照。它只会在服务端渲染时，以及在客户端进行服务端渲染内容的 hydration 时被用到。快照在服务端与客户端之间必须相同，它通常是从服务端序列化并传到客户端的。如果你忽略此参数，在服务端渲染这个组件会抛出一个错误。
-   `getSnapshot` 返回的 store 快照必须是不可变的。如果底层 store 有可变数据，要在数据改变时返回一个新的不可变快照。否则，返回上次缓存的快照。
-   如果在重新渲染时传入一个不同的 `subscribe` 函数，React 会用新传入的 `subscribe` 函数重新订阅该 store。你可以通过在组件外声明 `subscribe` 来避免。

暂时无法在飞书文档外展示此内容

## 总结

在状态管理库中，最核心的问题就是如何触发更新，利用`useSyncExternalStore` 可以在实际所需的状态片段发生更改时触发组件重新渲染来提高性能。

## Example

用AI写了个demo

```JSX
const { createRoot } = ReactDOM;
const { useState,useEffect,useSyncExternalStore } = React;
//--------------------------------
// externalScore.js (这个文件在 React 组件之外)
let currentScore = 0;
const listeners = new Set(); // 用来存储订阅者回调

// 订阅函数：当分数变化时，通知所有订阅者
function subscribeToScore(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback); // 返回取消订阅函数
}

// 获取当前分数的快照
function getScoreSnapshot() {
  return currentScore;
}

// 模拟外部机制频繁更新分数
setInterval(() => {
  currentScore = Math.floor(Math.random() * 100);
  listeners.forEach((listener) => listener()); // 通知所有订阅者分数变了
  console.log("External score updated to:", currentScore);
}, 10); // 每秒更新一次
//----------------------

function ScoreDisplayA() {
  const [score, setScore] = useState(getScoreSnapshot()); // 初始值

  useEffect(() => {
    // 当外部数据变化时，更新组件状态
    const unsubscribe = subscribeToScore(() => {
      setScore(getScoreSnapshot());
    });
    return unsubscribe; // 组件卸载时取消订阅
  }, []);

  console.log("ScoreDisplayA renders with:", score);
  return <p>Component A Score: {score}</p>;
}

function ScoreDisplayA_Synced() {
  const score = useSyncExternalStore(subscribeToScore, getScoreSnapshot);
  console.log("ScoreDisplayA_Synced renders with:", score);
  return <p>Synced Component A Score: {score}</p>;
}

function App() {
  return (
    <div>
      <h1>Live Score</h1>
      <ScoreDisplayA />
      <ScoreDisplayA_Synced />
    </div>
  );
}

const root = createRoot(document.getElementById("root"));

root.render(<App />);
```
