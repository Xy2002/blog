---
author: Marshall
pubDatetime: 2026-01-07T07:36:30Z
title: "柯里化"
slug: currying
featured: false
draft: false
tags:
  - JavaScript
description: "同一个函数反复传相同的前几个参数时，柯里化把参数一个个收齐再执行。通用 curry 怎么靠 fn.length 判断收够没有，以及它和 bind 偏函数的区别。"
---

写一个日志函数，参数是级别、模块名、消息：

```js
function log(level, module, message) {
  console.log(`[${level}] ${module}: ${message}`);
}

log("error", "auth", "登录失败");
log("error", "auth", "token 过期");
log("error", "auth", "权限不足");
```

前两个参数每次都一样，只有消息在变。柯里化处理的就是这种重复：把接收多个参数的函数，改成一串只接收部分参数、返回新函数的调用，参数收齐了才真正执行。上面的例子柯里化之后是这样：

```js
const curriedLog = curry(log);
const authError = curriedLog("error")("auth");
authError("登录失败");
authError("token 过期");
```

`authError` 是一个已经把级别和模块定死的专用函数，后面只传消息。严格定义里柯里化每次只收一个参数，`f(a, b, c)` 变成 `f(a)(b)(c)`；实际用的通用实现通常放宽，允许一次传多个，`f(a, b)(c)`、`f(a)(b, c)` 都行，收够总数就执行。

## 靠闭包收集参数

实现的基础是闭包。每次调用返回的新函数，都记住了之前收到的参数，等下一次调用把剩下的补上。

```js
function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) {
      return fn.apply(this, args);
    }
    return function (...nextArgs) {
      return curried.apply(this, [...args, ...nextArgs]);
    };
  };
}

function add(a, b, c) {
  return a + b + c;
}

const curriedAdd = curry(add);
curriedAdd(1, 2, 3); // 6
curriedAdd(1)(2)(3); // 6
curriedAdd(1, 2)(3); // 6
curriedAdd(1)(2, 3); // 6
```

判断收够没有，靠的是 `fn.length`，也就是函数声明时形参的个数。`add` 有 3 个形参，`fn.length` 是 3，累计参数达到 3 就执行。可以看出整个实现就一个递归：不够就返回一个把新旧参数拼起来再调用自己的函数。

但是 `fn.length` 有几个坑。有默认值的参数不计入，`function f(a, b = 1) {}` 的 `length` 是 1；剩余参数也不计入，`function f(...args) {}` 的 `length` 是 0，这种函数一柯里化就立刻执行，根本收不了参数。所以通用 `curry` 只适合形参个数固定、没有默认值和剩余参数的函数。参数个数不定的场景，比如 `add(1)(2)(3)()` 靠空调用收尾求和，那是另一套写法，不靠 `length` 判断。

还有一个坑是 `this`。上面的实现里用了 `apply(this, ...)` 把调用时的 `this` 透传下去。如果写成箭头函数或者直接 `fn(...args)`，把柯里化后的方法从对象上拆下来调用，`this` 就丢了，和普通函数拆下来是一个问题。

## 和 bind 做偏函数有什么区别

预设前几个参数这件事，`bind` 也能做，这叫偏函数（partial application）：

```js
const authError2 = log.bind(null, "error", "auth");
authError2("登录失败");
```

两者效果接近，区别在灵活性。`bind` 一次把要预设的参数定死，剩下的参数调用时一次传完；柯里化可以分多次喂，`curriedLog("error")` 先得到一个 error 级别的通用日志函数，再按模块继续拆。需要分层特化的时候柯里化更顺手，只预设一次的话 `bind` 是原生方法，不用自己维护实现，优先用 `bind`。

再来看看柯里化在函数组合里的位置。参数一个个收的函数，天然适合塞进 `compose`、`pipe` 这类组合工具，因为组合要求每个函数只收一个参数、返回一个值。`lodash/fp`、`Ramda` 这类库的函数默认就是柯里化的，就是为了配合组合。反过来，业务代码里很少有纯粹的组合流水线，硬把普通函数柯里化只会让调用处多一层括号，查参数时还要跳来跳去。

适用边界其实很窄：同一个函数被反复以相同的前缀参数调用，或者要参与函数组合，柯里化才划算。偶尔预设一次参数用 `bind` 或箭头函数包一层就够了。另外参数超过 4 个还想柯里化，先想想是不是函数本身该拆了，参数列表太长的问题柯里化解决不了，只是把括号换了个位置。
