---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "new 做了什么"
slug: new-operator
featured: false
draft: false
tags:
  - JavaScript
description: "new User() 背后其实是四步：建空对象、接原型、绑 this 执行构造函数、决定返回谁。手写一遍就清楚了，顺带看 new.target 和哪些内置对象不能 new。"
---

写 `new User("tom")` 的时候，构造函数里明明没有 return，却拿到了一个带 name 的对象。这个对象是谁建的，`this` 又是怎么指过去的？

其实 `new` 做的事不多，一共四步：

1. 创建一个空对象
2. 把这个对象的原型指向构造函数的 `prototype` 属性（前提是 `prototype` 是对象，否则原型是 `Object.prototype`）
3. 以这个对象为 `this` 执行构造函数，参数照常传进去
4. 构造函数返回对象或函数，就用那个返回值；返回原始值或者没 return，就用第 1 步建的对象

第 4 步最容易被忽略。构造函数里写 `return { name: "override" }`，`new` 出来的就不是 `this` 那个对象了，`this` 上挂的属性全部作废。写 `return 42` 则没事，42 被丢掉，还是返回新对象。

## 手写 new

把四步翻译成代码，就是手写版：

```js
function customNew(Constructor, ...args) {
  if (typeof Constructor !== "function") {
    throw new TypeError(`${Constructor} is not a constructor`);
  }
  const instance = Object.create(Constructor.prototype);
  const result = Constructor.apply(instance, args);
  const isObject =
    (typeof result === "object" && result !== null) ||
    typeof result === "function";
  return isObject ? result : instance;
}

function User(name) {
  this.name = name;
}
User.prototype.sayHi = function () {
  return `hi, ${this.name}`;
};

const u = customNew(User, "tom");
u.sayHi(); // "hi, tom"
u instanceof User; // true
```

可以看出 `Object.create(Constructor.prototype)` 一行就把第 1、2 步做完了，新对象的原型直接接好。`instanceof` 能返回 true，靠的也是这条原型链。

但是手写版和真 `new` 有个差距：它没法处理 class。class 的构造函数有内部标记，只能被 `new` 调用，`Constructor.apply(...)` 会直接抛 TypeError。箭头函数同理，它没有 `prototype`，也不能被 `new`。手写 new 只适合理解原理，实际代码里没有替代 `new` 的理由；想不写 `new` 就拿到实例，常见做法是工厂函数，内部还是 `new` 或者 `Object.create`，只是把这一步藏起来。

还有一个细节：`new Foo` 和 `new Foo()` 等价，不写括号就是无参调用。`new` 后面不能跟可选链，`new Foo?.()` 是语法错误。

## 忘了写 new 会怎样

普通函数忘了 `new`，不会报错，只会出怪事：

```js
function User(name) {
  this.name = name;
}
const u = User("tom"); // u 是 undefined
// 非严格模式下 this 指向全局，window.name 被改成了 "tom"
```

严格模式下 `this` 是 undefined，给它挂属性直接抛错，反而好排查。class 更干脆，不用 `new` 调用直接抛 TypeError。判断是老式构造函数还是 class，从报错就能看出来。

## new.target

函数内部可以用 `new.target` 判断这次是不是被 `new` 调用的。普通调用时它是 undefined，`new` 调用时它指向构造函数本身。这个时候就能让同一个函数两种调用方式返回不同东西：

```js
function Car(color) {
  if (!new.target) {
    return `${color} car`;
  }
  this.color = color;
}

Car("red"); // "red car"
new Car("red"); // Car { color: "red" }
```

实际用途主要是防御：构造函数发现没被 `new` 调用时，自动补一个 `new` 返回，或者直接抛错提醒。比起事后查全局变量被谁污染了，在入口拦住省事得多。

## 哪些能 new，哪些不能

内置对象在这件事上分三类，记混了就抛 TypeError：

- 两种都行，行为还一样：`Array()`、`Error()`、`Function()`
- 两种都行，行为不同：`Number(1)` 返回原始值 1，`new Number(1)` 返回包装对象；`String`、`Boolean` 同理。`Date()` 返回当前时间的字符串，`new Date()` 返回 Date 对象
- 只能一种：`Symbol()` 和 `BigInt()` 只能当函数调用，`new Symbol()` 报错；`Map`、`Set`、`Proxy`、`Promise` 只能 `new`，直接调用报错

再来看看包装对象这个坑：`new Boolean(false)` 造出来的是对象，对象转布尔永远是 true，所以 `if (new Boolean(false))` 会进分支。日常代码里没人需要包装对象，转换类型用 `Number()`、`String()` 这种函数调用形式就够了。

## Reflect.construct 这个替代写法

参数个数不固定、要把数组展开传给构造函数时，老写法是 `new (Function.prototype.bind.apply(User, [null, ...args]))`，绕且难读。现在有 `Reflect.construct(User, args)`，效果等同于 `new User(...args)`，而且能传第三个参数指定新对象的原型来自哪个构造函数，继承场景里模拟 `super` 行为时用得上。判断标准很简单：参数写死在调用处，用 `new`；参数是运行时拼出来的数组，用 Reflect.construct。两者造出的对象没有区别，instanceof 和原型链都一致。

反过来，想禁止某个函数被 `new`，在函数里查 `new.target`，有值就抛错。工具函数、纯计算函数加上这一句，能挡住误用；class 不需要，它默认就只能被 new，普通函数默认两种都行，约束要自己加。

最后留一个边界：`new` 解决的是建对象加接原型，构造函数里做太多事（发请求、绑事件）会让对象建出来就带副作用，测试时很难单独构造。构造函数只赋值，初始化逻辑拆成单独的方法或者工厂函数，后面改起来轻一点。
