---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "Symbol 的静态属性"
slug: symbol-static-properties
featured: false
draft: false
tags:
  - JavaScript
description: "instanceof、for...of、对象转数字这些语言行为，背后都查一个 Symbol 静态属性。Symbol.hasInstance、Symbol.iterator、Symbol.toPrimitive 分别改的是哪一步。"
---

`[] instanceof Array` 为什么是 true，`for...of` 怎么知道一个对象能不能遍历，对象参与 `+` 运算时先转成什么？这些语言行为都有一个可定制的入口，就是挂在 Symbol 上的静态属性，规范里叫 well-known symbols。引擎执行到那一步时，去对象上查对应的 Symbol 键，有就调用它。

## Symbol.hasInstance 改 instanceof

`a instanceof B` 实际调用的是 `B[Symbol.hasInstance](a)`。默认实现查原型链，自己写一个就能改判定规则：

```js
class ArrayLike {
  static [Symbol.hasInstance](instance) {
    return Array.isArray(instance);
  }
}

[] instanceof ArrayLike; // true
({ length: 0 }) instanceof ArrayLike; // false
```

实际用途不多，主要是给鸭子类型做 instanceof 兼容，或者让一个类把别的实例认作自己人。要注意它写在类上是 static 的，查的是构造函数那一侧。乱改的代价是 instanceof 结果和原型链对不上，排查时先想不到这里。能不用就不用，真要用就把规则写得一目了然。

## Symbol.iterator 让对象可遍历

`for...of`、展开语法、解构赋值，都会先查 `Symbol.iterator`。给普通对象加上它，就能被遍历：

```js
const range = {
  from: 1,
  to: 3,
  [Symbol.iterator]() {
    let current = this.from;
    const last = this.to;
    return {
      next() {
        return current <= last
          ? { value: current++, done: false }
          : { done: true };
      },
    };
  },
};

[...range]; // [1, 2, 3]
for (const n of range) console.log(n); // 1 2 3
```

返回的对象要有 next 方法，每次返回 `{ value, done }`。用生成器写更短，`*[Symbol.iterator]() { yield* ... }` 一行搞定，状态管理交给生成器。异步版是 `Symbol.asyncIterator`，配 `for await...of`，分页接口逐页拉数据这种场景用得上。

自定义数据结构（链表、树）想接入展开和解构，靠的就是这个入口。反过来，普通对象默认不可遍历，`[...obj]` 报错是故意的，键值对遍历用 `Object.entries`。

## Symbol.toPrimitive 改类型转换

对象转原始值时引擎查 `Symbol.toPrimitive`，参数 hint 告诉这次转换的意图是 "number"、"string" 还是 "default"：

```js
const money = {
  cents: 1299,
  [Symbol.toPrimitive](hint) {
    if (hint === "string") return `¥${(this.cents / 100).toFixed(2)}`;
    return this.cents;
  },
};

`${money}`; // "¥12.99"
money + 1; // 1300，走 default，这里返回 cents
money * 2; // 2598，走 number
```

不写它的话，引擎退回去调 valueOf 和 toString，顺序看 hint。写了 toPrimitive 就一处管完，规则清楚。Date 就是这么做的，`date + ""` 和 `+date` 结果不同。坑在于 hint 的 default 在 `+` 和 `==` 时出现，返回数字还是字符串要想好，不然 `money + 1` 可能变成字符串拼接。

## 其他几个常见的

`Symbol.toStringTag` 决定 `Object.prototype.toString.call(obj)` 返回的标签：

```js
class Queue {
  get [Symbol.toStringTag]() {
    return "Queue";
  }
}
Object.prototype.toString.call(new Queue()); // "[object Queue]"
```

调试和类型判断工具库里常见。注意它只影响这个字符串，别拿它做可靠的类型判断，标签是可以伪造的。

`Symbol.species` 决定派生方法返回什么类型的对象。比如 Array 子类调 map，默认返回的还是子类实例，species 可以改成返回普通 Array。继承内置类时碰到返回类型不对劲，查这里。日常业务代码很少需要动它。

字符串方法也有对应入口：`Symbol.replace`、`Symbol.match`、`Symbol.search`、`Symbol.split`，让自定义对象能传给 `str.replace(obj, ...)` 这类方法。写正则的替代实现时才用得上。

`Symbol.isConcatSpreadable` 控制数组 concat 时要不要展开，类数组对象设成 true 就能被 concat 摊平。`Symbol.unscopables` 是给 with 语句打补丁的历史遗留，知道有这么个东西就行。

## Symbol.for 和普通 Symbol 的区别

静态方法还有两个：`Symbol.for(key)` 在全局注册表里按名字取 symbol，同名永远同一个，跨 iframe、跨 realm 也一致；`Symbol.keyFor(sym)` 反查名字。普通 `Symbol("id")` 每次都是新的，只适合做本文件内的唯一键。需要跨模块共享一个约定键（比如插件协议），用 Symbol.for；只是防撞名，用普通 Symbol，别人拿到描述也造不出同一个。

再来看看属性可见性：Symbol 键不会出现在 `Object.keys` 和 `for...in` 里，`JSON.stringify` 也忽略它。所以拿 Symbol 做对象的内部字段，能躲开常规遍历，但不是真私有，`Object.getOwnPropertySymbols` 照样能拿到。真私有要用 `#field` 或者闭包。

最后留个边界：well-known symbols 改的是语言行为的入口，改得越多，代码越不像表面看起来的样子。iterator 和 toPrimitive 是正当用途，hasInstance 和 species 能不动就不动，动了要在类定义处写清楚，免得下一个人对着 instanceof 结果发呆。
