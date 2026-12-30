---
author: Marshall
pubDatetime: 2026-04-12T13:27:39Z
title: "useSyncExternalStore"
slug: react-usesyncexternalstore
featured: false
draft: false
tags:
  - React
description: "状态不在 React 里、存在外部 store 时怎么订阅才不撕裂。useSyncExternalStore 的 subscribe 和 getSnapshot 分别管什么。"
---

有些状态不在 React 里。比如一个独立文件里维护的分数、浏览器自己的 online 状态、或者状态管理库内部的 store。React 组件要跟着它变，最先想到的写法是 useState 加 useEffect 订阅：

```jsx
function ScoreDisplay() {
  const [score, setScore] = useState(getScoreSnapshot());
  useEffect(() => {
    const unsubscribe = subscribeToScore(() => {
      setScore(getScoreSnapshot());
    });
    return unsubscribe;
  }, []);
  return <p>Score: {score}</p>;
}
```

平时能跑。但是并发渲染下有个问题：一次渲染被打断、稍后恢复，期间外部 store 又变了，同一棵树里前半部分读到旧值、后半部分读到新值，画面上两个组件显示的分数对不上，这叫 tearing（撕裂）。useEffect 订阅解决不了，因为问题出在渲染过程中读值不一致。

useSyncExternalStore 就是为这个场景准备的：订阅外部 store，并且保证一次渲染里读到的快照一致。状态管理库内部基本都靠它触发更新，实际用到的状态片段变了才重渲染。

## 两个必填参数

下面的代码是一个最小的外部 store，加上订阅它的组件：

```jsx
// externalScore.js，React 之外
let currentScore = 0;
const listeners = new Set();

function subscribeToScore(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getScoreSnapshot() {
  return currentScore;
}

setInterval(() => {
  currentScore = Math.floor(Math.random() * 100);
  listeners.forEach((listener) => listener());
}, 1000);

// 组件里
function ScoreDisplaySynced() {
  const score = useSyncExternalStore(subscribeToScore, getScoreSnapshot);
  return <p>Score: {score}</p>;
}
```

可以看出分工很清楚。subscribe 负责登记 callback，store 变了就调用 callback 通知 React，返回值是取消订阅的函数。getSnapshot 负责读当前值。React 收到通知后重新调用 getSnapshot，用 Object.is 和上次比，不一样才重渲染。

被订阅的外部 store 其实就是发布订阅模式：一个能更新状态的类，或者一个单独文件，核心都是维护一份 listeners。上面这个例子每秒更新一次分数，两个组件并排放在页面上，用 useEffect 的那个在高频更新时更容易看出不一致，useSyncExternalStore 的那个始终和 store 对齐。

## getSnapshot 的坑

这个 hook 最常见的坑在 getSnapshot。它有个硬要求：store 没变的时候，重复调用必须返回同一个值。如果 getSnapshot 每次返回一个新对象，比如 `() => ({ score: currentScore })`，Object.is 每次都不相等，React 会认为数据一直在变，陷入无限重渲染，控制台直接报错。

底层 store 是可变数据的话，数据变了才返回新快照，没变就返回缓存的那个。写法上一般在 store 内部维护快照引用，更新时整体替换。

再来看看 subscribe 的坑。如果 subscribe 写在组件内部，每次渲染都是一个新函数，React 会退订再重新订阅，频率高了就是浪费。把 subscribe 声明在组件外，或者用 useCallback 包住，就没这个问题。上面例子里 subscribeToScore 在模块顶层，天然稳定。

## 服务端渲染要多传一个

第三个参数 getServerSnapshot 只在服务端渲染和 hydration 时用，返回初始快照，服务端和客户端必须一致，通常是服务端序列化后传过来的。忽略这个参数又在服务端渲染这个组件，会直接抛错。

什么时候该用它，什么时候不用？状态本来就在 React 里，用 useState 或 useReducer 就够了，套一层外部 store 是绕远路。状态在 React 之外（浏览器 API、第三方库、自己写的状态管理）才轮到 useSyncExternalStore。判断标准其实就一条：这个值的更新是不是 React 触发的。不是，就用它订阅；是，别碰。
