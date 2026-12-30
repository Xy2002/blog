---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "RxJS 入门"
slug: rxjs-introduction
featured: false
draft: false
tags:
  - JavaScript
description: "搜索框输入要防抖、请求要取消上一次、多个事件流要合并——这类随时间来多个值的问题，Promise 装不下，Observable 是为它准备的。"
---

搜索框有个经典需求：用户打字，停 300 毫秒才发请求；新请求发出时，上一个还没回来的要作废；请求失败不能让整个搜索框死掉。用 Promise 写，这三件事每件都要手动维护状态。用 RxJS 写，是把输入看成一条随时间流动的数据流，在流上做变换。

先分清 Push 和 Pull。Pull 是消费者决定什么时候拿数据：函数调用拿一个返回值，iterator 调 `next()` 拿下一个值，节奏在消费者手里。Push 是生产者决定什么时候给：Promise 好了就通知回调，事件来了就触发监听，消费者只能等。

按单个还是多个值排一下：Pull 单个是 Function，Pull 多个是 Iterator，Push 单个是 Promise，Push 多个就是 Observable。Promise 只能 resolve 一次，装不下“用户还会继续打字”这种持续来值的情况，Observable 补的就是这一格。

## Observable 是懒的

Observable 可以理解成一个没参数的函数：不订阅就不执行，订阅一次执行一次，两次订阅是两份独立的执行。

```js
import { Observable } from "rxjs";

const foo = new Observable((subscriber) => {
  console.log("Hello");
  subscriber.next(42);
  subscriber.next(100);
  setTimeout(() => subscriber.next(55), 1000);
});

console.log("before");
foo.subscribe((x) => console.log(x));
console.log("after");
// 输出：before Hello 42 100 after，1 秒后 55
```

可以看出同步的 next 在 subscribe 期间就全发完了，异步的等定时器。没人订阅的话 Hello 永远不打印。

这和 EventEmitter 不一样。EventEmitter 是急切的，没人监听事件照样发生，多个监听者共享同一份副作用。Observable 默认每个订阅者一份独立执行，订阅两次，里面的请求就发两次。这个坑在 Angular 里很常见：同一个 HTTP Observable 被模板 async 管道和代码各订阅一次，请求发了两遍。解法是 `shareReplay(1)` 把执行共享出去，后来的订阅者直接拿缓存的最新值。

## Observer 和三种通知

订阅时传的对象叫 Observer，三个回调对应三种通知：next 来新值，error 出错，complete 结束。error 和 complete 都是终止信号，发过之后流就关了，后面的 next 不会再来。只关心值的时候直接传函数，等于只写了 next。

```js
foo.subscribe({
  next: (x) => console.log("值", x),
  error: (err) => console.error("出错", err),
  complete: () => console.log("结束"),
});
```

订阅返回一个 subscription，调 `unsubscribe()` 断开。不断开的后果和事件监听没移除一样：组件销毁了流还在跑，回调里改已销毁组件的状态。手动订阅就要手动退订，或者用 `takeUntil` 绑一个销毁信号流，组件销毁时发一个值，整条链自动断。

## Operators：流上的变换

RxJS 真正有用的部分是 operator，把一条流变换成另一条流，用 pipe 串起来。回到搜索框：

```js
import { fromEvent, debounceTime, map, distinctUntilChanged, switchMap, catchError, of } from "rxjs";

const input = document.querySelector("#search");
fromEvent(input, "input")
  .pipe(
    map((e) => e.target.value.trim()),
    debounceTime(300),
    distinctUntilChanged(),
    switchMap((keyword) =>
      fetch(`/api/search?q=${keyword}`).then((r) => r.json()).catch(() => [])
    )
  )
  .subscribe(renderResults);
```

逐个看：map 把事件换成输入值，debounceTime 等停顿 300 毫秒，distinctUntilChanged 挡掉没变化的重复输入，switchMap 是关键——新关键词来了就退订上一个内部流，旧请求的结果回来也不会渲染，竞态问题在这一步被消掉。其实 switchMap 取消的是订阅，fetch 本身还在跑，想真取消要把 AbortController 接进去。

几个常用的 operator 分工：

- 变换：map 换值，filter 过滤，scan 累积（类似 reduce 但每个中间结果都发）
- 时间：debounceTime 防抖，throttleTime 节流，delay 延迟
- 合并：merge 多条流并成一条，combineLatest 任一流更新就拿各流最新值组合，适合表单多个字段算总价
- 切换：switchMap 只认最新，concatMap 排队顺序执行，mergeMap 并行全跑，exhaustMap 忙的时候忽略新来的（防重复提交用这个）

switchMap、concatMap、mergeMap、exhaustMap 这四个最容易选错。判断标准就一条：新值来的时候，旧的内部任务怎么办。搜索选 switchMap，文件逐个上传选 concatMap，并行请求选 mergeMap，按钮防连点选 exhaustMap。

Subject 是个特殊角色，既是 Observable 又能手动 next 发值，相当于一个可控的事件源。BehaviorSubject 还存着当前值，新订阅者立刻拿到最新一份，拿来做简单的状态容器很顺手。但是 Subject 用多了流的来源就散了，能用 fromEvent、interval 这类源头表达的，就别手动 next。

## 什么时候不用 RxJS

RxJS 的代价是学习成本和调试难度，流套流之后，一个值从哪来、为什么没来，断点很难追。单次请求、简单的异步流程，async/await 更直白；状态管理有专门的库。RxJS 划算的场景是事件随时间持续来、还要组合和取消的：搜索、拖拽、WebSocket 消息、心跳重连。Angular 项目里框架本身就是 RxJS 风格，顺着用；React 项目里引入 RxJS 之前先想想，useEffect 加几个状态是不是就够了。

最后留个坑：error 会终止整条流。搜索请求失败如果让 error 冒泡到最外层，整个输入流就死了，用户再打字也没反应。catchError 要放在 switchMap 内部，只兜住单次请求，别放在 pipe 最外面。
