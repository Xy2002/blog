---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "事件循环"
slug: event-loop
featured: false
draft: false
tags:
  - JavaScript
description: "setTimeout 0 毫秒也不会立刻执行，Promise.then 却总排在它前面。浏览器里宏任务一次取一个、微任务一次清完，Node 还多出阶段划分和 process.nextTick。"
---

这段代码的输出顺序，很多人第一次看会猜错：

```js
console.log("1");
setTimeout(() => console.log("2"), 0);
Promise.resolve().then(() => console.log("3"));
console.log("4");
// 1 4 3 2
```

JavaScript 是单线程的，同一时刻只能执行一个任务。同步代码直接在调用栈上跑，所以 1 和 4 先出来。`setTimeout` 和 Promise 的回调不会立刻执行，它们被交给宿主环境，等当前同步代码跑完再排队进来。排队的规则就是事件循环。

关键在于队列有两种，优先级不同。宏任务队列放 `setTimeout`、`setInterval`、I/O 回调、DOM 事件这类回调；微任务队列放 Promise 的 `then`、`catch`、`finally`，还有 `queueMicrotask` 和 `MutationObserver`。运行规则就两条：调用栈空了，先把微任务队列全部清空，包括执行过程中新加进来的微任务；然后从宏任务队列取一个执行，执行完再回去清微任务，如此循环。

上面的例子里，同步代码结束时微任务队列里有打印 3，宏任务队列里有打印 2。先清微任务，所以 3 在 2 前面。`setTimeout(fn, 0)` 的 0 只是最小延迟，还要排在当前任务和所有微任务后面，浏览器里嵌套超过 5 层的定时器还有 4 毫秒的最小间隔下限。

再来看看 `async/await`，它本质上是 Promise 的语法糖，`await` 后面的代码相当于塞进 `then` 回调，所以也是微任务：

```js
async function run() {
  console.log("a");
  await null;
  console.log("b");
}
run();
console.log("c");
// a c b
```

`run()` 执行到 `await` 就让出控制权，后面的 b 进微任务队列，同步的 c 先打印。这个细节在排查"状态还没更新就读了"的问题时经常用到。

## 微任务的坑：饿死渲染

微任务一次清完才轮到下一个宏任务，渲染也排在宏任务之间。所以微任务里不断产生新微任务，能把页面活活饿死：

```js
function loop() {
  Promise.resolve().then(loop);
}
loop(); // 页面卡死，点什么都没反应
```

每个微任务执行完又加一个，队列永远清不空，浏览器没机会渲染，也没机会处理点击。想分片执行长任务、让页面保持响应，应该用 `setTimeout` 或者 `requestAnimationFrame` 切分，每片之间让浏览器喘口气。用微任务分片是反的，它只会让阻塞更彻底。

反过来，微任务适合"当前任务结束前必须收尾"的场景，比如状态变更后批量通知订阅者。Vue 的 `nextTick`、React 的调度都跟这个时机有关，改完数据立刻读 DOM 读不到新值，等一个微任务或者 `nextTick` 之后才行，原因就在这。

## Node 的事件循环多了阶段

Node 的事件循环由 libuv 驱动，分成几个阶段轮流执行，每个阶段有自己的回调队列：

```
   ┌───────────────────────────┐
┌─>│           timers          │  setTimeout / setInterval
│  └─────────────┬─────────────┘
│  ┌─────────────┴─────────────┐
│  │     pending callbacks     │  延迟的系统回调
│  └─────────────┬─────────────┘
│  ┌─────────────┴─────────────┐
│  │       idle, prepare       │  内部使用
│  └─────────────┬─────────────┘      ┌───────────────┐
│  ┌─────────────┴─────────────┐      │   incoming:   │
│  │           poll            │<─────┤  connections, │
│  └─────────────┬─────────────┘      │   data, etc.  │
│  ┌─────────────┴─────────────┐      └───────────────┘
│  │           check           │  setImmediate
│  └─────────────┬─────────────┘
│  ┌─────────────┴─────────────┐
└──┤      close callbacks      │  socket 关闭等
   └───────────────────────────┘
```

日常需要记住的其实只有 poll 和 check。poll 阶段处理 I/O 回调，队列空了又没有 `setImmediate` 要执行，就在那里等新事件；check 阶段执行 `setImmediate`。微任务和 `process.nextTick` 的队列，在每个阶段的回调执行完、进入下一阶段之前清空。

`process.nextTick` 的优先级比 Promise 微任务还高，它有自己的队列，当前操作一结束就先清它。可以看出它适合"同步代码跑完、任何异步回调之前"的收尾，但是滥用同样会饿死 I/O：递归调用 `process.nextTick`，事件循环永远进不了 poll 阶段，文件读写、网络请求全被堵住。Node 官方的建议是优先用 `setImmediate`，它保证在当前 poll 阶段之后执行，不堵 I/O。

## setTimeout 0 和 setImmediate 谁先

在主模块里直接写，两者顺序不确定：

```js
setTimeout(() => console.log("timeout"), 0);
setImmediate(() => console.log("immediate"));
// 顺序不保证，取决于进程启动耗时
```

`setTimeout(fn, 0)` 实际最小延迟是 1 毫秒，事件循环启动后如果已经过了 1 毫秒，timers 阶段就先执行它；没过的话先到 check 阶段，`setImmediate` 先跑。但是在 I/O 回调里写，顺序是确定的：

```js
const fs = require("fs");
fs.readFile(__filename, () => {
  setTimeout(() => console.log("timeout"), 0);
  setImmediate(() => console.log("immediate"));
});
// immediate 先打印
```

`readFile` 的回调在 poll 阶段执行，接下来就是 check 阶段，timers 要等下一轮循环，所以 `setImmediate` 稳赢。依赖这个顺序的代码，要把两个调用放在 I/O 回调里，或者干脆别依赖顺序，用回调嵌套把先后写死。

适用边界：浏览器里记住"宏任务一个一个取、微任务一次清完"就够了，阶段划分是 Node 特有的。写同构代码时 `setImmediate` 和 `process.nextTick` 在浏览器里不存在，要用得先做环境判断。顺序敏感的逻辑不要靠猜队列，用 Promise 链把依赖关系显式写出来。
