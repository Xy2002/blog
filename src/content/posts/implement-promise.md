---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "实现 Promise"
slug: implement-promise
featured: false
draft: false
tags:
  - JavaScript
description: "在开始写代码之前，最重要的是理解 Promise 究竟是什么，它要解决什么问题。"
---

## **第一部分：Promise 的核心理念与 Promises/A+ 规范**

在开始写代码之前，最重要的是理解 Promise 究竟是什么，它要解决什么问题。

**Promise 的本质** 是一个**异步操作最终完成（或失败）及其结果值的表示**。简单来说，它是一个容器，保存着某个未来才会结束的事件（通常是一个异步操作）的结果。

一个 Promise 必然处于以下三种状态之一：

1. **待定 (Pending)**: 初始状态，既没有被兑现，也没有被拒绝。
2. **已兑现 (Fulfilled / Resolved)**: 意味着操作成功完成。
3. **已拒绝 (Rejected)**: 意味着操作失败。

这个状态是**单向**的，一旦从 Pending 变为 Fulfilled 或 Rejected，状态就**凝固**了，不会再改变。这也是 Promise（承诺）这个名字的由来——一旦承诺达成（无论成功或失败），就不能反悔。

它的核心交互点是 `then` 方法。`then` 方法接收两个参数：`onFulfilled` 和 `onRejected`，分别用于处理成功和失败的情况。Promises/A+ 规范对 `then` 方法有非常严格的定义，其中最关键的两点是：

1. **异步执行**: `onFulfilled` 和 `onRejected` 回调必须是异步执行的，通常是通过微任务 (Microtask) 队列来实现，以确保执行顺序的确定性。
2. **链式调用**: `then` 方法必须返回一个新的 Promise，这使得链式调用（`.then().then()…`）成为可能。正是这个特性，解决了传统回调函数造成的"回调地狱"问题。

基于以上理解，我们可以开始着手实现一个我们自己的 Promise，我称之为 `MyPromise`。考虑到您平常的技术栈，我会使用 TypeScript 来编写，这样可以更好地利用类型系统来保证代码的健壮性。

**1. 基本结构和状态**

首先，我们定义 Promise 的三种状态和基本结构。

```JavaScript
// 定义三种状态
const PENDING = 'pending';
const FULFILLED = 'fulfilled';
const REJECTED = 'rejected';

type PromiseState = typeof PENDING | typeof FULFILLED | typeof REJECTED;

class MyPromise {
  private state: PromiseState = PENDING;
  private value: any = null; // 成功的值或失败的原因
  private onFulfilledCallbacks: Function[] = [];
  private onRejectedCallbacks: Function[] = [];

  constructor(executor: (resolve: (value: any) => void, reject: (reason: any) => void) => void) {
    try {
      executor(this.resolve, this.reject);
    } catch (error) {
      this.reject(error);
    }
  }

  // 使用箭头函数绑定 this
  private resolve = (value: any): void => {
    // 状态只能从 pending 改变
    if (this.state === PENDING) {
      this.state = FULFILLED;
      this.value = value;
      // 执行所有成功回调
      this.onFulfilledCallbacks.forEach(fn => fn());
    }
  };

  private reject = (reason: any): void => {
    if (this.state === PENDING) {
      this.state = REJECTED;
      this.value = reason;
      // 执行所有失败回调
      this.onRejectedCallbacks.forEach(fn => fn());
    }
  };
}
```

这段代码搭建了 `MyPromise` 的骨架。它有 `state` 和 `value`，并且有两个回调数组，用于处理在 `PENDING` 状态时注册的 `then` 回调。`executor` 函数在 `new MyPromise` 时立即执行，并传入 `resolve` 和 `reject` 两个函数。

**2. 实现核心的 `then` 方法**

`then` 方法是 Promise 的灵魂，它的实现需要非常严谨，尤其是处理链式调用和异步回调。

```JavaScript
// 在 MyPromise 类中添加 then 方法
public then(onFulfilled?: (value: any) => any, onRejected?: (reason: any) => any): MyPromise {
  // 处理参数穿透，如果 onFulfilled 或 onRejected 不是函数，则创建一个默认函数
  onFulfilled = typeof onFulfilled === 'function' ? onFulfilled : value => value;
  onRejected = typeof onRejected === 'function' ? onRejected : reason => { throw reason; };

  const promise2 = new MyPromise((resolve, reject) => {
    const handleCallback = (callback: Function, handler: (value: any) => void) => {
      // 模拟微任务异步执行
      queueMicrotask(() => {
        try {
          const x = callback(this.value);
          // 解析 then 回调的返回值 x
          this.resolvePromise(promise2, x, resolve, reject);
        } catch (error) {
          reject(error);
        }
      });
    };

    if (this.state === FULFILLED) {
      handleCallback(onFulfilled!, resolve);
    }

    if (this.state === REJECTED) {
      handleCallback(onRejected!, reject);
    }

    if (this.state === PENDING) {
      this.onFulfilledCallbacks.push(() => {
        handleCallback(onFulfilled!, resolve);
      });
      this.onRejectedCallbacks.push(() => {
        handleCallback(onRejected!, reject);
      });
    }
  });

  return promise2;
}
```

这里的关键点是：

-   **返回一个新的 Promise (`promise2`)**: 这是实现链式调用的基础。
-   **模拟异步执行**: 我使用了 `queueMicrotask` 来模拟规范中的异步回调，`setTimeout` 也可以，但 `queueMicrotask` 更符合 V8 引擎的底层实现。
-   **处理 `then` 的返回值**: `then` 内部回调（`onFulfilled` 或 `onRejected`）的返回值 `x` 需要被特殊处理，这个过程通常被称为 "Promise Resolution Procedure"。

**3. 实现 Promise Resolution Procedure**

这是最复杂但也是最关键的一步，它定义了如何根据 `then` 回调的返回值 `x` 来决定 `promise2` 的状态。

```JavaScript
// 在 MyPromise 类中添加 resolvePromise 方法
private resolvePromise(promise2: MyPromise, x: any, resolve: (value: any) => void, reject: (reason: any) => void): void {
  // 防止循环引用
  if (promise2 === x) {
    return reject(new TypeError('Chaining cycle detected for promise #<MyPromise>'));
  }

  let called = false; // 防止重复调用

  if ((typeof x === 'object' && x !== null) || typeof x === 'function') {
    try {
      const then = x.then;
      if (typeof then === 'function') {
        // 如果 x 是一个 thenable 对象或 Promise
        then.call(x,
          (y: any) => { // x.then 的 resolve 回调
            if (called) return;
            called = true;
            this.resolvePromise(promise2, y, resolve, reject); // 递归解析
          },
          (r: any) => { // x.then 的 reject 回调
            if (called) return;
            called = true;
            reject(r);
          }
        );
      } else {
        // 普通对象或函数
        resolve(x);
      }
    } catch (error) {
      if (called) return;
      called = true;
      reject(error);
    }
  } else {
    // x 是一个普通值
    resolve(x);
  }
}
```

这个函数的核心逻辑是：

- **处理循环引用**：如果 `then` 返回了它自己，则必须抛出错误。
- **判断 `x` 是否为 `thenable`**：如果 `x` 是一个有 `then` 方法的对象或函数，就认为它是一个 "thenable"，然后尝试以 Promise 的方式去执行它的 `then` 方法。
- **递归解析**：如果 `x.then` 的成功回调 `y` 依然是一个 Promise 或 thenable，则需要递归调用 `resolvePromise` 直到解析出一个普通值为止。
- **确保只调用一次**：使用 `called` 标志位确保 `resolve` 或 `reject` 只被执行一次。
