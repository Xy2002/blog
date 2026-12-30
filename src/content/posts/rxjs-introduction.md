---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "RxJS 入门"
slug: rxjs-introduction
featured: false
draft: false
tags:
  - JavaScript
description: "Push 和 Pull 是两种不同的协议，它们描述了数据消费者和数据生产者是如何进行通信的。"
---

## 重要概念

### Push 和 Pull

Push 和 Pull 是两种不同的协议，它们描述了数据消费者和数据生产者是如何进行通信的。

#### Pull

在 Pull systems 中，消费者决定何时从生产者那里接受数据，生产者不知道数据何时会被交付给消费者。

在 JavaScript 中，每个 Function 都是一个 Pull system，函数就是数据生产者，调用函数的代码通过 Pull 其调用的 **单个** 返回值来消费。

在 ES2015 中，新增了 generator function 和 iterators ，这是另一种 Pull system，调用`iterator.next()` 的代码是消费者，从 iterators Pull **多个**值来消费。

#### Push

在 Push systems 中，生产者决定何时向消费者发送数据，消费者不知道何时会受到这写数据。

在 JavaScript 中，Promises 是最常见的 Push System，Promise 将解析的值传递给已注册的回调（消费者），Promises 负责准确地确定何时将值 Push 到回调。

RxJS 引入了 Observables， Observable 是多个值的生产者，它将这些值 Push 给 Observers（消费者）。

### 总结

在了解了这两种概念后，可以画这么一个表格：

|      | SINGLE   | MULTIPLE   |
| ---- | -------- | ---------- |
| Pull | Function | Iterator   |
| Push | Promise  | Observable |

- **函数(Function)**：是一种懒加载(lazily evaluated)的计算，这意味着只有在函数被调用（invocation）时，它才会执行。函数是同步执行的，意味着它会在调用它的代码继续执行前完成计算，并返回单个值。
- **生成器(Generator)**：生成器也是一种懒加载的计算，但它在迭代（iteration）时同步返回零个到无限个值。生成器通过 yield 关键字实现，每次迭代返回一个值，直到没有更多的值可以返回。
- **承诺(Promise)**：承诺表示一个可能（或不可能）最终返回单个值的计算。在 JavaScript 中，Promise 用于处理异步操作，它代表了一个最终可能完成的操作，并且可以成功（fulfilled）或失败（rejected）。
- **可观察对象(Observable)**：可观察对象是一种懒加载的计算，它可以在被调用后同步或异步返回零个到无限个值。这种模式在响应式编程中常见，如 RxJS 库。可观察对象允许你订阅数据流，数据流可以在任何时间点推送数据。

## Observables

> **Observables 作为函数的泛化**
> Observable 类似于不需要任何参数的函数。在函数中，你调用一个函数名，它就会执行并返回一个结果。Observables 也类似，它们可以被"调用"或"订阅"，然后它们会发出一系列的值。不过，与函数只返回一个值不同，Observables 可以发送多个值，这些值可以是连续的、实时的数据流。

Observables 在编程中的行为特点：

1. **懒惰计算（Lazy Computations）**：  函数和可观察对象都是"懒惰"的，意味着它们不会立即执行。它们只有在被明确调用时才会执行其内部的操作。
2. **调用与执行**：对于函数，如果你不调用它（例如，不执行  myFunction()），那么函数内的代码（如  console.log('Hello')）不会执行。对于可观察对象，如果你不通过  subscribe  方法"调用"它，那么可观察对象内部的代码（如  console.log('Hello')）同样不会执行。
3. **孤立的操作（Isolated Operations）**：每次调用函数或订阅可观察对象都是一个独立的操作。这意味着每次调用或订阅都会触发一次独立的副作用（如日志输出）。例如，两次函数调用将导致两次  console.log('Hello')  的执行，两次订阅可观察对象也将导致两次独立的日志输出。
4. **与 EventEmitters 的对比**：EventEmitters 与可观察对象不同，它们即使在没有订阅者的情况下也会执行其副作用。这意味着它们的执行是"急切"的（eager），并且副作用是共享的，即所有订阅者都会看到相同的副作用。相比之下，可观察对象没有共享执行。每个订阅都是独立的，它们是懒惰的，只有在订阅时才会执行。

还有很重要的一点，Observables 可以同步或者异步地传递多个值，例如：

```JavaScript
import { Observable } from 'rxjs';

const foo = new Observable((subscriber) => {
	console.log('Hello');
	subscriber.next(42);
	subscriber.next(100); // "return" another value
	subscriber.next(200); // "return" yet another

	Promise.resolve().then(()=>{
		subscriber.next(66)
	})

	setTimeout(()=>{
		subscriber.next(55)
	})
});

console.log('before');
foo.subscribe((x) => {
	console.log(x);
});
console.log('after');
// 输出结果： before Hello 42 100 200 after 66 55
```

## Observer

Observer 是一个接收由 Observable 发出的值的实体，也就是说，Ovserver 是 Observable 传递的值的消费者，Observers 只是一组回调，每个回调对应于 Observable 传递的每种类型的通知：next , error & complete。下面是一个典型的 Observer 对象的例子:

```JavaScript
const observer = {
  next: x => console.log('Observer got a next value: ' + x),
  error: err => console.error('Observer got an error: ' + err),
  complete: () => console.log('Observer got a complete notification'),
};
```

Observer 只是具有三个回调的对象，每个回调对应 Observable 可能传递的每种类型的通知。并且 Observer 也可以是可选的，如果不提供其中任意某个或多个回调，Observable 的执行仍然会正常发生，但是没有响应回调的通知将会被忽略。例如：

```JavaScript
const observer = {
  next: x => console.log('Observer got a next value: ' + x),
  error: err => console.error('Observer got an error: ' + err),
};

observable.subscribe(x => console.log('Observer got a next value: ' + x));
```

## Operators

**尽管 Observable 是 RxJS 的基础，但 RxJS 最有用的部分是它的操作符。** 它们是允许以声明式方式轻松组合复杂异步代码的基本组件。

未完待续
