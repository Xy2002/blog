---
author: Marshall
pubDatetime: 2026-03-20T02:10:47Z
title: "闭包"
slug: closure
featured: false
draft: false
tags:
  - JavaScript
description: "函数执行完了，它里面的变量却还能被内部函数访问，这就是闭包。计数器的私有状态、循环里 var 共享同一个 i、模块模式，都是同一条词法作用域规则的不同表现。"
---

循环里给 3 个按钮绑点击，点哪个都打印 3：

```js
for (var i = 0; i < 3; i++) {
  document.getElementById("button" + i).onclick = function () {
    console.log(i);
  };
}
```

原因不在点击事件，在变量的存活时间。`var` 声明的 `i` 只有一个，3 个回调函数引用的是同一个 `i`；点击发生时循环早结束了，`i` 已经是 3，打印的自然全是 3。

反过来，一个函数执行完之后，它内部的变量本该被回收，却因为内部函数还引用着而活了下来，这就是闭包。定义一句话：函数加上它定义时所在的词法环境。JavaScript 用词法作用域，函数能访问哪些变量在写代码时就定死了，看的是定义位置，不是调用位置。内部函数被传到外面去之后，照样能访问定义它的那个作用域里的变量。

```js
function outer() {
  let count = 0;
  return function inner() {
    count += 1;
    return count;
  };
}

const next = outer();
next(); // 1
next(); // 2
next(); // 3
```

`outer` 执行完就退出了，但是 `count` 没有被回收，因为返回的 `inner` 还引用着它。每次调用 `next()` 改的都是同一个 `count`，所以能累加。再调一次 `outer()` 拿到的是另一份独立的 `count`，互不影响。可以看出闭包保存的不是变量值的副本，是变量本身，后续修改互相看得见。

## 私有状态

计数器这个例子往前走一步，就是私有变量。JavaScript 的普通对象没有真正的私有成员，挂在对象上的属性谁都能改；把状态放进闭包，只暴露操作它的方法，外面就碰不到状态本身。

```js
function createCounter() {
  let count = 0;
  return {
    increment() {
      count += 1;
      return count;
    },
    decrement() {
      count -= 1;
      return count;
    },
    getValue() {
      return count;
    },
  };
}

const counter = createCounter();
counter.increment(); // 1
counter.increment(); // 2
counter.count; // undefined，外面访问不到
```

现在有两种替代方案，判断标准看场景。class 的 `#count` 私有字段是语言层面的私有，写法更直白，调试时在控制台能看到，类这种结构化场景优先用它。闭包的优势是不需要类，一个工厂函数就能造出带私有状态的对象，防抖、节流、只执行一次这类工具函数全靠它保存上次调用的时间和结果。缺点是每个实例都带一份函数副本，实例数量上万的时候，class 把方法放在原型上共享，内存更省。

ES6 模块普及之前，闭包加 IIFE 还是模块模式的标准写法：一个立即执行函数包住私有变量和方法，只返回公共接口，避免污染全局作用域。现在有真正的模块系统，这套写法基本只在老代码里见了，原理和计数器是同一回事。

## 循环里捕获变量

回到开头 3 个按钮的问题。修法有两种。把 `var` 换成 `let`，`let` 在循环里每次迭代都创建一个新的绑定，3 个回调各自引用自己的那份，打印 0、1、2。这是最省事的，现代代码默认就该用 `let`。

老代码里用 IIFE 手动造作用域，效果一样：

```js
for (var i = 0; i < 3; i++) {
  (function (savedIndex) {
    document.getElementById("button" + savedIndex).onclick = function () {
      console.log(savedIndex);
    };
  })(i);
}
```

每次迭代调用一次 IIFE，参数 `savedIndex` 是新的一份，回调捕获的是它。`setTimeout` 版本是同一个问题：

```js
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i));
}
// 3 3 3
```

定时器回调执行时循环已结束，`i` 是 3。换 `let` 就输出 0、1、2。要注意闭包捕获的是变量不是值，所以哪怕用 `let`，如果在回调执行前手动改了那个变量，回调看到的也是改后的值。

再来看看回调函数这个日常场景，其实处处是闭包。`setTimeout`、事件监听、Promise 的 `then`，传进去的函数在未来某个时刻执行时，访问的还是定义时作用域的变量。防抖函数就是典型：

```js
function debounce(fn, delay) {
  let timer = null;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}
```

`timer` 活在闭包里，每次调用都能清掉上一次的定时器。没有闭包，这种"记住上次状态"的工具函数就得把状态挂到全局或者对象属性上，污染又容易撞名。

## 内存和边界

闭包的代价是被引用的变量活得久。只要闭包还被引用，它捕获的整个词法环境就不能回收。坑主要出在两处。一是捕获了大对象却只用其中一小部分，比如在一个存着几 MB 数据的函数里返回一个只读 `id` 的回调，整个数据都跟着活下来。现代引擎会优化，只保留真正被引用的变量，但是跨函数引用复杂时不保证，稳妥做法是先把需要的值取出来再返回回调。二是事件监听、定时器里挂着闭包又忘了移除，组件卸载了回调还在，引用链断不掉。解法是移除监听时传同一个函数引用，临时持有的闭包用完置 `null`。

性能上不用担心。访问闭包变量比访问局部变量多走一层作用域链，现代引擎的优化下这个差距基本测不出来，为这点开销避开闭包不划算。真正的边界是可读性：嵌套三层以上的闭包，变量从哪来、被谁改，追踪成本陡增。这个时候把状态提成一个显式的对象或者 class，代码反而更好维护。闭包适合保存少量、生命周期明确的私有状态，状态一多就该换结构了。
