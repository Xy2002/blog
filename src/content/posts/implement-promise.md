---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "实现 Promise"
slug: implement-promise
featured: false
draft: false
tags:
  - JavaScript
description: "回调嵌套三层就没法看了，Promise 把异步结果装进一个有状态的对象里。手写 MyPromise 要处理状态凝固、then 返回新 Promise、回调返回值是 thenable 时的递归解析。"
---

请求用户信息，拿到 id 再请求订单，拿到订单再请求物流，回调写法是这样嵌下去的：

```js
getUser((user) => {
  getOrders(user.id, (orders) => {
    getShipping(orders[0].id, (shipping) => {
      console.log(shipping);
    });
  });
});
```

嵌套层数等于异步步骤数，错误处理还得每层写一遍。Promise 把异步操作的结果装进一个对象里，状态只有三种：`pending` 待定、`fulfilled` 已兑现、`rejected` 已拒绝。状态只能从 pending 变到后两种之一，变完就凝固，再调用 `resolve` 也改不动。链式调用靠的是 `then` 每次都返回一个新 Promise，下一步的输入是上一步回调的返回值。

手写一个符合 Promises/A+ 规范的版本，难点不在状态，在 `then` 的细节。下面用纯 JavaScript 写，拆三步。

## 状态和 executor

`new MyPromise(executor)` 时 executor 立刻同步执行，拿到 `resolve` 和 `reject` 两个函数。状态变化时，要通知之前注册的回调，所以 pending 期间注册的回调先存进数组。

```js
const PENDING = "pending";
const FULFILLED = "fulfilled";
const REJECTED = "rejected";

class MyPromise {
  constructor(executor) {
    this.state = PENDING;
    this.value = undefined;
    this.onFulfilledCallbacks = [];
    this.onRejectedCallbacks = [];

    const resolve = (value) => {
      if (this.state !== PENDING) return;
      this.state = FULFILLED;
      this.value = value;
      this.onFulfilledCallbacks.forEach((fn) => fn());
    };

    const reject = (reason) => {
      if (this.state !== PENDING) return;
      this.state = REJECTED;
      this.value = reason;
      this.onRejectedCallbacks.forEach((fn) => fn());
    };

    try {
      executor(resolve, reject);
    } catch (error) {
      reject(error);
    }
  }
}
```

executor 里同步抛错，等于调用了 `reject`，所以要用 `try/catch` 包住。`resolve` 和 `reject` 开头都查状态，这是状态凝固的保证：`resolve(1); resolve(2);` 第二次直接被忽略，最终值是 1。

但是这个版本有个缺口：`resolve` 传入的如果本身是个 Promise 或者 thenable，按规范要等它落定再跟着变。完整实现里 `resolve` 要走下面第三步的解析流程，这里先简化，`then` 回调返回值的解析才是重点。

## then 返回新 Promise

`then` 做三件事。参数不是函数时要穿透：`onFulfilled` 缺省就原样传值，`onRejected` 缺省就把错误继续往后抛，这样 `.then().then(fn)` 和中间没写 `catch` 的链才能正常工作。回调必须异步执行，哪怕 Promise 已经落定，规范要求 `then` 的回调不能在当前同步代码里跑，用 `queueMicrotask` 排进微任务队列。最后返回新 Promise `promise2`，它的状态由回调的返回值决定。

```js
then(onFulfilled, onRejected) {
  onFulfilled =
    typeof onFulfilled === "function" ? onFulfilled : (value) => value;
  onRejected =
    typeof onRejected === "function"
      ? onRejected
      : (reason) => {
          throw reason;
        };

  const promise2 = new MyPromise((resolve, reject) => {
    const handle = (callback) => {
      queueMicrotask(() => {
        try {
          const x = callback(this.value);
          resolvePromise(promise2, x, resolve, reject);
        } catch (error) {
          reject(error);
        }
      });
    };

    if (this.state === FULFILLED) {
      handle(onFulfilled);
    } else if (this.state === REJECTED) {
      handle(onRejected);
    } else {
      this.onFulfilledCallbacks.push(() => handle(onFulfilled));
      this.onRejectedCallbacks.push(() => handle(onRejected));
    }
  });

  return promise2;
}
```

可以看出 pending 时存进数组的不是原始回调，是包了一层 `handle` 的函数，因为状态变化时还要走异步执行和返回值解析这两步。用 `setTimeout` 代替 `queueMicrotask` 也能过大部分测试，但是时序和原生 Promise 不一致，混用时顺序会错，规范语境下就该用微任务。

回调里抛错，`promise2` 就 rejected，这是 `catch` 能接住前面任何一步错误的原因。`catch` 本身不用单独实现，它就是 `then(null, onRejected)`。

## 解析回调返回值

回调返回值 `x` 决定 `promise2` 的状态，规则叫 Promise Resolution Procedure，是整个实现最绕的部分。`x` 是普通值，直接 fulfilled。`x` 是 Promise 或 thenable（有 `then` 方法的对象），要等它落定，`promise2` 跟着它的结果走，而且它落定的值如果还是 thenable，要递归解析下去。

```js
function resolvePromise(promise2, x, resolve, reject) {
  if (promise2 === x) {
    return reject(new TypeError("Chaining cycle detected"));
  }

  if ((typeof x === "object" && x !== null) || typeof x === "function") {
    let called = false;
    try {
      const then = x.then;
      if (typeof then === "function") {
        then.call(
          x,
          (y) => {
            if (called) return;
            called = true;
            resolvePromise(promise2, y, resolve, reject);
          },
          (r) => {
            if (called) return;
            called = true;
            reject(r);
          }
        );
      } else {
        resolve(x);
      }
    } catch (error) {
      if (called) return;
      called = true;
      reject(error);
    }
  } else {
    resolve(x);
  }
}
```

三个坑都在这段里。循环引用：回调返回了 `promise2` 自己，`const p = promise.then(() => p)`，不拦就会无限等待，规范要求抛 `TypeError`。`then` 只读一次：`x.then` 可能是 getter，读第二次可能返回不同的值甚至抛错，所以先存进变量。`called` 标志防重复：thenable 的实现不可信，可能先调用 resolve 又调用 reject，或者调用完 resolve 再抛错，只认第一次。

再来看看和原生 Promise 的差距。上面的版本没实现 `Promise.all`、`race`、`allSettled` 这些静态方法，也没处理 `resolve(thenable)` 的展开，未处理的 rejection 也不会触发全局警告。这些在练习里可以省，真要当库用就得补齐，或者直接用原生的。

适用边界很清楚：手写 Promise 的价值是理解状态机和 thenable 解析，生产代码用原生 Promise，`async/await` 写的就是同一套语义。排查异步顺序问题时，记住两条就够：`then` 回调永远异步进微任务队列，回调返回 Promise 时外层要等它落定，多等一轮微任务。
