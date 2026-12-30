---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "call、apply和bind"
slug: call-apply-bind
featured: false
draft: false
tags:
  - JavaScript
description: "方法从对象上拆下来传给回调，this 就丢了。call 和 apply 立刻执行并指定 this，bind 返回一个绑好的新函数，三者的参数传法和手写实现分别怎么处理。"
---

把对象的方法拆下来单独传出去，`this` 就丢了：

```js
const user = {
  name: "Marshall",
  greet() {
    return `hello, ${this.name}`;
  },
};

const fn = user.greet;
fn(); // this 是 undefined（严格模式）或全局对象，读不到 name
```

`greet` 本身没变，变的是调用方式。`user.greet()` 里点号左边是 `user`，`this` 就是 `user`；`fn()` 没有点号，`this` 没人给。这个时候想把 `this` 补回去，用的就是 `Function.prototype` 上的三个方法：`call`、`apply`、`bind`。

## 三个方法差在哪

共同点只有一个：第一个参数都是要指定的 `this`。区别在参数怎么传、什么时候执行。

```js
function introduce(city, job) {
  return `${this.name} 在 ${city} 做 ${job}`;
}

introduce.call(user, "深圳", "前端"); // 立刻执行，参数逐个传
introduce.apply(user, ["深圳", "前端"]); // 立刻执行，参数装在数组里
const bound = introduce.bind(user, "深圳"); // 不执行，返回新函数
bound("前端"); // 预设参数和调用时参数拼起来
```

可以看出 `call` 和 `apply` 是一回事，只是参数形式不同。参数已经在一个数组里的时候用 `apply`，比如把数组展开传给 `Math.max`，不过现在有展开运算符，`Math.max(...arr)` 更直接，`apply` 的用武之地少了很多。`bind` 是另一类：它不执行，返回一个 `this` 和前几个参数都定死的新函数，适合把方法当回调传出去的场景，比如事件监听、定时器。

第一个参数还有两个边界。传 `null` 或 `undefined` 时，非严格模式下 `this` 会变成全局对象，严格模式下就是 `undefined` 本身。传原始值比如 `call(42)`，`this` 会被包装成 `Number` 对象，函数里 `typeof this` 得到的是 `"object"`。箭头函数是例外，它没有自己的 `this`，`call`、`apply`、`bind` 对它改 `this` 完全无效，传什么都还是定义时外层的那个。

## 手写 call

思路其实很绕但很直白：`this` 由调用方式决定，那就把函数临时挂到目标对象上，用点号调用它，`this` 自然就是这个对象。调用完再把临时属性删掉。

```js
Function.prototype.myCall = function (context, ...args) {
  if (typeof this !== "function") {
    throw new TypeError("myCall 只能被函数调用");
  }
  context = context === null || context === undefined ? globalThis : Object(context);
  const key = Symbol("fn");
  context[key] = this;
  try {
    return context[key](...args);
  } finally {
    delete context[key];
  }
};
```

几个细节。属性名用 `Symbol`，避免覆盖目标对象上已有的同名属性。`Object(context)` 处理原始值，把 `42` 包成 `Number` 对象，否则没法往上挂属性。用 `try/finally` 是因为原函数抛错时也要把临时属性删干净，不然目标对象上会留一个看不见的 Symbol 属性。

但是这个实现有个先天缺陷：目标对象如果是冻结的，`context[key] = this` 直接失败，严格模式下抛错。原生 `call` 没这个问题。手写版只适合理解原理，真要改 `this` 就用原生的。

## 手写 apply

和 `call` 只差参数形式，把数组展开就行。要注意第二个参数可以不传，也可以传类数组对象，比如 `arguments`。

```js
Function.prototype.myApply = function (context, argsArray) {
  if (typeof this !== "function") {
    throw new TypeError("myApply 只能被函数调用");
  }
  context = context === null || context === undefined ? globalThis : Object(context);
  const key = Symbol("fn");
  context[key] = this;
  try {
    return argsArray ? context[key](...argsArray) : context[key]();
  } finally {
    delete context[key];
  }
};
```

原生 `apply` 对第二个参数的校验更严，传一个数字会抛 `TypeError`。上面的版本用展开运算符，传数字同样会抛错，传字符串则会按字符展开，原生版本对字符串是按类数组逐个取下标，结果其实一样。差别不大，不必在手写版里复刻全部校验。

## 手写 bind

`bind` 麻烦一点，因为返回的新函数有两种调用方式：普通调用时 `this` 用绑定的那个，被 `new` 调用时 `this` 应该是新创建的实例，绑定的 `this` 要作废。

```js
Function.prototype.myBind = function (context, ...boundArgs) {
  if (typeof this !== "function") {
    throw new TypeError("myBind 只能被函数调用");
  }
  const original = this;
  function boundFunction(...callArgs) {
    const args = [...boundArgs, ...callArgs];
    if (new.target) {
      return Reflect.construct(original, args, new.target);
    }
    return original.apply(context, args);
  }
  if (original.prototype) {
    boundFunction.prototype = Object.create(original.prototype);
  }
  return boundFunction;
};
```

判断是不是 `new` 调用，用 `new.target` 比 `this instanceof boundFunction` 更准，后者在有人手动 `boundFunction.call(instance)` 时会误判。原型也要接上：`boundFunction.prototype` 继承自原函数的 `prototype`，这样 `new boundFunction()` 出来的实例，`instanceof original` 才是 `true`。

再来看看原生 `bind` 的几个特性手写版没覆盖的。绑定的函数再 `bind` 一次，`this` 以第一次为准，后面的改不动，因为新函数内部已经写死了。`bound.length` 是原函数参数个数减去预设参数个数，手写版算不准。另外 `bind` 返回的函数没有 `prototype` 属性（普通函数才有），所以对它用 `instanceof` 判断要小心，这也是上面手动补原型的原因。

实际写代码时三者的取舍很简单：立刻执行用 `call`，参数在数组里用展开运算符代替 `apply`，要把函数传出去当回调、或者预设参数，用 `bind`。能用箭头函数包一层解决的，比如 `setTimeout(() => user.greet(), 1000)`，就不用 `bind`，可读性更好。`bind` 真正不可替代的场合是偏函数预设参数，或者把类的方法传给第三方库当回调、对方调用方式不可控的时候。
