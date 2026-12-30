---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "call、apply和bind"
slug: call-apply-bind
featured: false
draft: false
tags:
  - JavaScript
description: "call、apply 和 bind 是 Function.prototype 上的方法，它们允许我们显式地为一个函数设置其执行时的 this 值，并且可以传递参数给这个函数。"
---

## 介绍

`call`、`apply` 和 `bind` 是 `Function.prototype` 上的方法，它们允许我们显式地为一个函数设置其执行时的 `this` 值，并且可以传递参数给这个函数。

**它们的共同点：**

1. **改变 `this` 指向**：都可以改变函数内部 `this` 的指向。
2. **第一个参数**：接收的第一个参数都是希望指定的 `this` 值。如果这个参数是 `null` 或 `undefined`，在非严格模式下，`this` 会指向全局对象（浏览器中是 `window`，Node.js 中是 `global`），在严格模式下会是 `undefined`。如果传入的是原始值（如数字、字符串、布尔值），`this` 会指向这些原始值的包装对象。

**它们的不同点：**

1. **参数传递方式**：

    - `call(thisArg, arg1, arg2, …)`：除了第一个 `thisArg` 参数外，后续参数会逐个直接传递给目标函数。
    - `apply(thisArg, [argsArray])`：第二个参数是一个数组（或类数组对象），数组中的元素会作为参数传递给目标函数。
    - `bind(thisArg, arg1, arg2, …)`：除了第一个 `thisArg` 参数外，后续参数会作为预设参数，与未来调用时传入的参数一同传递给目标函数。

2. **执行时机**：

    - `call` 和 `apply`：在改变 `this` 指向后会**立即执行**该函数。
    - `bind`：**不会立即执行**函数，而是返回一个新的函数，这个新函数绑定了指定的 `this` 值和预设参数。原函数和返回的函数是不同的函数对象。

3. **返回值**：

    - `call` 和 `apply`：返回目标函数的执行结果。
    - `bind`：返回一个绑定了 `this` 和预设参数的新函数。

## 手写 call

```JavaScript
Function.prototype.myCall = function(context) {
  // 1. 'this' 在这里指向调用 myCall 的函数本身
  if (typeof this !== 'function') {
    throw new TypeError('Function.prototype.myCall - what is trying to be called is not callable');
  }

  // 2. 处理 context
  // 如果 context 是 null 或 undefined，则指向全局对象
  // 如果是原始值，则转换为其包装对象
  context = (context === null || context === undefined) ? globalThis : Object(context);

  // 3. 将函数 fn 设置为 context 的一个属性
  // 使用 Symbol 确保属性名的唯一性，避免覆盖 context 上已有的属性
  const fnSymbol = Symbol('fn');
  context[fnSymbol] = this; // this 就是调用 myCall 的那个函数

  // 4. 处理参数：从 arguments 中提取传入 myCall 的参数 (除了第一个 context 参数)
  const args = [];
  for (let i = 1; i < arguments.length; i++) {
    args.push(arguments[i]);
  }

  // 5. 执行函数并获取结果
  const result = context[fnSymbol](…args);

  // 6. 删除临时属性，清理现场
  delete context[fnSymbol];

  // 7. 返回函数执行结果
  return result;
};
```

### 手写 apply

```JavaScript
Function.prototype.myApply = function(context, argsArray) {
  // 1. 'this' 指向调用 myApply 的函数
  if (typeof this !== 'function') {
    throw new TypeError('Function.prototype.myApply - what is trying to be called is not callable');
  }

  // 2. 处理 context
  context = (context === null || context === undefined) ? globalThis : Object(context);

  // 3. 将函数 fn 设置为 context 的一个属性
  const fnSymbol = Symbol('fn');
  context[fnSymbol] = this;

  let result;
  // 4. 处理参数数组
  if (argsArray) {
    if (!Array.isArray(argsArray) && typeof argsArray[Symbol.iterator] !== 'function') {
        // 确保 argsArray 是数组或类数组对象
        throw new TypeError('CreateListFromArrayLike called on non-object');
    }
    result = context[fnSymbol](…argsArray); // 使用扩展运算符传递参数
  } else {
    result = context[fnSymbol](); // 没有参数的情况
  }

  // 5. 删除临时属性
  delete context[fnSymbol];

  // 6. 返回结果
  return result;
};
```

### 手写bind

```JavaScript
Function.prototype.myBind = function(context) {
  // 1. 'this' 指向调用 myBind 的函数 (我们称之为 originalFunction)
  if (typeof this !== 'function') {
    throw new TypeError('Function.prototype.bind - what is trying to be bound is not callable');
  }

  const originalFunction = this;
  // 2. 获取预设参数 (arguments 是类数组对象，需要转换成真数组)
  const boundArgs = Array.prototype.slice.call(arguments, 1);

  // 3. 返回一个新的函数 (boundFunction)
  const boundFunction = function() {
    // 获取调用 boundFunction 时传入的参数
    const callTimeArgs = Array.prototype.slice.call(arguments);
    const finalArgs = boundArgs.concat(callTimeArgs); // 合并预设参数和调用时参数

    // 4. 处理作为构造函数调用的情况
    // 如果 boundFunction 是通过 new 调用的, this 指向新创建的实例
    // 此时，原来的 context 参数应该被忽略，originalFunction 的 this 应该指向这个新实例
    if (this instanceof boundFunction) {
      // this 指向 new 创建的实例
      // originalFunction.apply(this, finalArgs) 等价于 new originalFunction(…finalArgs)
      // 但为了更准确地模拟 new 的行为，我们需要让新实例的原型指向 originalFunction.prototype
      // (这一步在下面的 prototype 设置中处理)
      return originalFunction.apply(this, finalArgs);
    } else {
      // 作为普通函数调用，this 指向绑定的 context
      return originalFunction.apply(context, finalArgs);
    }
  };

  // 5. 处理原型链：让 boundFunction 的原型继承自 originalFunction 的原型
  // 这样，通过 new boundFunction() 创建的实例，其原型链才能正确连接到 originalFunction.prototype
  if (originalFunction.prototype) {
    // Object.create 是更推荐的方式，它创建一个新对象，使用现有的对象来提供新创建的对象的__proto__
    boundFunction.prototype = Object.create(originalFunction.prototype);
    // 或者，可以使用一个中间空函数来实现继承，但 Object.create 更简洁标准
    // function Empty() {}
    // Empty.prototype = originalFunction.prototype;
    // boundFunction.prototype = new Empty();
  }
  // 通常也会设置 constructor 指向，但原生 bind 返回的函数的 prototype.constructor 指向原函数
  // boundFunction.prototype.constructor = boundFunction; // 这行可以不加，看具体需求

  return boundFunction;
};
```
