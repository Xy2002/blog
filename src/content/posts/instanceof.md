---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "instanceOf"
slug: instanceof
featured: false
draft: false
tags:
  - JavaScript
description: "instanceof 查的是构造函数的 prototype 在不在对象的原型链上，不是查类型本身。手写实现沿原型链逐级比对，以及跨 iframe、改 prototype 时为什么会判断错。"
---

拿到一个值，想知道它是不是某个类的实例，`typeof` 帮不上忙：数组、日期、普通对象，`typeof` 全是 `"object"`。这个时候用 `instanceof`：

```js
[] instanceof Array; // true
new Date() instanceof Date; // true
({}) instanceof Array; // false
```

它的判断方式其实和名字有点出入。`instanceof` 不查对象"是不是由这个构造函数创建的"，查的是构造函数的 `prototype` 属性，出现在不在对象的原型链上。原型链就是对象一层层往上找原型的链条，最后到 `null` 为止。

```js
function Animal() {}
function Dog() {}
Dog.prototype = Object.create(Animal.prototype);

const myDog = new Dog();
myDog instanceof Dog; // true，链上有 Dog.prototype
myDog instanceof Animal; // true，链上也有 Animal.prototype
myDog instanceof Object; // true，链的尽头附近是 Object.prototype
myDog instanceof Array; // false，整条链都没有 Array.prototype
```

可以看出只要原型链上出现过，就算数，继承层级再深都认。这也是它和 `typeof` 的分工：`typeof` 分原始类型，`instanceof` 分对象属于哪条继承链。

## 手写 instanceof

思路就是把上面的过程照着写一遍：拿到对象的原型，逐级往上比对，看有没有哪一级等于构造函数的 `prototype`。

```js
function myInstanceOf(obj, constructor) {
  if (obj === null || (typeof obj !== "object" && typeof obj !== "function")) {
    return false;
  }
  let proto = Object.getPrototypeOf(obj);
  while (proto !== null) {
    if (proto === constructor.prototype) {
      return true;
    }
    proto = Object.getPrototypeOf(proto);
  }
  return false;
}

myInstanceOf([], Array); // true
myInstanceOf([], Object); // true
myInstanceOf("hello", String); // false，原始值直接排除
myInstanceOf(null, Object); // false
```

边界有三个。原始值返回 `false`，哪怕 `"hello" instanceof String` 直觉上像 `true`，实际就是 `false`，因为原始字符串不在任何原型链上，包装对象 `new String("hello") instanceof String` 才是 `true`。函数本身也是对象，`typeof` 是 `"function"`，要放行，`myInstanceOf(Array, Function)` 应该是 `true`。右边不是函数或者没有 `prototype` 的情况，原生 `instanceof` 会抛 `TypeError`，比如 `[] instanceof 42`、箭头函数没有 `prototype`，`[] instanceof (() => {})` 也抛错。手写版如果想对齐，可以在开头加校验，练习里一般省略。

## Symbol.hasInstance 改判断规则

右边那个构造函数可以自己定义判断规则，靠的是 `Symbol.hasInstance`。`instanceof` 执行时，先看右边有没有这个方法，有就直接用它的返回值，不再走原型链。

```js
class EvenNumber {
  static [Symbol.hasInstance](value) {
    return typeof value === "number" && value % 2 === 0;
  }
}

4 instanceof EvenNumber; // true
5 instanceof EvenNumber; // false
```

这也是为什么有些库的类型判断看起来"不讲原型链"，比如某些工具类能让普通对象通过 `instanceof` 检查。手写版要完整对齐，第一步就得先查 `constructor[Symbol.hasInstance]`。实际业务里很少自己写这个，知道判断结果可能被右边改掉，排查问题时不至于对着原型链干瞪眼，就够了。

## 两个会判断错的场景

第一个是跨 iframe。每个 iframe 有自己的一套全局对象，子页面里的 `Array` 和父页面的 `Array` 不是同一个构造函数，`prototype` 自然也不同。子页面创建的数组传到父页面，`arr instanceof Array` 是 `false`，但 `Array.isArray(arr)` 是 `true`，因为它查的是内部标记，不依赖原型链。判断数组永远用 `Array.isArray`，不要用 `instanceof`。

第二个是改 `prototype`。实例创建之后把构造函数的 `prototype` 换成新对象，老实例的原型链上还是旧的那个，判断立刻变 `false`：

```js
function Foo() {}
const foo = new Foo();
foo instanceof Foo; // true
Foo.prototype = {};
foo instanceof Foo; // false，链上的是旧 prototype
```

同理，手动 `Object.setPrototypeOf` 改对象的原型，也能让一个毫不相干的对象通过判断。所以 `instanceof` 适合判断"这个值能不能按这个类的接口来用"，不适合当安全校验或者严格的类型证明。真要区分具体类型，优先用各自的专用方法：数组用 `Array.isArray`，日期、正则这类可以看 `Object.prototype.toString.call(value)` 返回的 `[object Date]`，跨 iframe 也准。`instanceof` 留给自定义类的继承判断，那是它最稳的场合。
