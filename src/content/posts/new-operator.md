---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "new"
slug: new-operator
featured: false
draft: false
tags:
  - JavaScript
description: "MDN 中对 new 的定义 new 运算符允许开发者创建一个用户定义对象类型的实例，或一个具有构造函数的内置对象类型的实例。"
---

> **MDN 中对 new 的定义**
> `new`  运算符允许开发者创建一个用户定义对象类型的实例，或一个具有构造函数的内置对象类型的实例。

## 参数

constructor

一个类或函数，用于指定对象实例的类型。表达式可以是任何具有足够优先级的项，包括标识符、属性访问或另一个  `new`  表达式，但不允许使用可选链。

`arg1`, `arg2`, …, `argN`

一个将传递给  `constructor`  的值列表。 `new Foo`  等同于  `new Foo()` ，即，如果未指定参数列表， `Foo`  将无参数被调用。

## 描述

当使用  `new`  关键字调用函数时，该函数将用作构造函数。 `new`  将执行以下操作：

1. 创建一个空白的、简单的 JavaScript 对象。为了方便，我们称之为  `newInstance` 。
2. 将  `newInstance`  的 `Prototype` 指向构造函数的  `prototype`  属性，如果  `prototype`  是一个  `Object` 。否则， `newInstance`  将保持为一个简单的对象，其 `Prototype` 为  `Object.prototype` 。
3. 使用给定的参数执行构造函数，绑定  `newInstance`  作为  `this`  上下文（即，构造函数中的所有  `this`  引用现在都指向  `newInstance` ）。
4. 如果构造函数返回非原始值，则该返回值成为整个  `new`  表达式的结果。否则，如果构造函数不返回任何内容或返回原始值，则返回  `newInstance` 。（通常构造函数不会返回值，但它们可以选择这样做以覆盖正常的对象创建过程。）

> **注意**
> 添加到构造函数的  `prototype`  属性的属性/对象因此对所有从构造函数创建的实例都是可访问的。

类只能使用  `new`  运算符进行实例化——如果没有  `new`  调用类将抛出  `TypeError` 。

### 手写 new

#### 实现思路

1.  检查 Constructor 是否为函数
2.  创建一个新对象，并将其原型链接到构造函数的 prototype 对象
3.  将构造函数的作用域赋给新对象 (即 this 指向 newInstance)，并执行构造函数，使用 apply 方法，将 this 指向 newInstance，并将参数数组 args 传递给构造函数
4.  判断构造函数的返回值类型。如果构造函数显式返回了一个对象或函数，则返回该对象或函数。否则，返回新创建的对象 newInstance

```JavaScript
function customNew(Constructor, …args) {
  // 步骤 1: 检查 Constructor 是否为函数
  if (typeof Constructor !== 'function') {
    throw new TypeError(`${Constructor} is not a constructor`);
  }

  // 步骤 2: 创建一个新对象，并将其原型链接到构造函数的 prototype 对象
  // Object.create() 是实现这一步的理想方法
  const newInstance = Object.create(Constructor.prototype);

  // 步骤 3: 将构造函数的作用域赋给新对象 (即 this 指向 newInstance)，并执行构造函数
  // 使用 apply 方法，将 this 指向 newInstance，并将参数数组 args 传递给构造函数
  const result = Constructor.apply(newInstance, args);

  // 步骤 4: 判断构造函数的返回值类型
  // 如果构造函数显式返回了一个对象或函数，则返回该对象或函数
  // 否则，返回新创建的对象 newInstance
  if ((typeof result === 'object' && result !== null) || typeof result === 'function') {
    return result;
  } else {
    return newInstance;
  }
}
```

## new.target

一个函数可以通过检查  `new.target`  来判断它是否以  `new`  被调用。 `new.target`  只有在函数没有被  `new`  调用时才是  `undefined` 。例如，你可以有一个在调用和构造时行为不同的函数：

```JavaScript
function Car(color) {
  if (!new.target) {
    // Called as function.
    return `${color} car`;
  }
  // Called with new.
  this.color = color;
}

const a = Car("red"); // a is "red car"
const b = new Car("red"); // b is `Car { color: "red" }`
```

在 ES6 引入类之前，大多数 JavaScript 内置对象都是可调用的，同时也是可构造的，尽管其中许多表现出不同的行为。举几个例子：

-   `Array()` 、 `Error()`  和  `Function()`  在作为函数或构造函数调用时行为相同。
-   `Boolean()` 、 `Number()`  和  `String()`  在被调用时将其参数强制转换为相应的原始类型，并在构建时返回包装对象。
-   `Date()`  调用时返回一个表示当前日期的字符串，相当于  `new Date().toString()` 。

在 ES6 之后，语言对哪些是构造函数、哪些是函数更加严格。例如：

-   `Symbol()`  和  `BigInt()`  只能在没有  `new`  的情况下调用。尝试构造它们将抛出  `TypeError` 。
-   `Proxy`  和  `Map`  只能使用  `new`  来构建。尝试调用它们将抛出  `TypeError` 。
