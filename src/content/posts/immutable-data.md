---
author: Marshall
pubDatetime: 2026-04-12T13:25:41Z
title: "不可变数据"
slug: immutable-data
featured: false
draft: false
tags:
  - React
description: "在现在的前端开发中，通常将数据视为不可变的，意思是，当数据发生变化时，并不是重写对象，而是创建新的对象。在这个过程中，新的数据进行有副作用的操作都不会影响之前的数据。这样的设计有助于提高程序的可预测性"
---

## 什么是不可变数据？

在现在的前端开发中，通常将数据视为不可变的，意思是，当数据发生变化时，并不是重写对象，而是创建新的对象。在这个过程中，新的数据进行有副作用的操作都不会影响之前的数据。这样的设计有助于提高程序的可预测性，并可以简化复杂系统中的数据管理。

不可变的数据结构的变化检测：如果对对象的引用没有改变，那么对象本身也没有改变。此外，它使克隆对象相对便宜：数据树的未更改部分不需要复制，并且在内存中与相同状态的旧版本共享，在 React 中，例如 useEffect 的依赖项就是通过这种思想去检测依赖项是否有变动的。

## 为什么要用不可变数据？

这主要是因为对象作为数据在程序的各个地方被传递的情况越来越多，如果一旦传递给其他地方的数据后来被更改，将导致混乱和设计困难。

每次数据变更都创建一个新的对象可能会非常麻烦，特别是当数据变得复杂或嵌套时，这会让程序的可读性变差。

在 JavaScript 的语言层中可以用 Object.freeze/Object.seal/Proxy/Object.defineProperty 去让数据不可变，但是也可以借助第三方库来实现，例如 immer.js 和 immutable.js。

immer 的优势在于它可以按原样处理 JavaScript 对象，而不是专有的数据结构，与 Immutable.js 不同，immer 通过冻结或用代理包装它们来提供 JavaScript 提供的正常数据结构，它可以按原样处理 JavaScript 对象，而不是处理自己的数据结构。

但是在 Immutable.js 中，所有对数据结构的修改操作都是以"返回新状态的函数"的形式提供的。下面来看几个例子去看他们的区别。

## immer.js 和 Immutable.js

首先看一个不使用这两个库的情况下，如何用不可变数据的思想去修改数据

```JavaScript
const baseState = [
    {
        title: "Learn TypeScript",
        done: true
    },
    {
        title: "Try Immer",
        done: false
    }
]
const nextState = baseState.slice()
nextState[1] = {
    ...nextState[1],
    done: true
}
nextState.push({title: "Tweet about it"})
```

如果使用 immer 的话

```JavaScript
import {produce} from "immer"
// produce(currentState, recipe: (draftState) => void): nextState
const nextState = produce(baseState, draft => {
    draft[1].done = true
    draft.push({title: "Tweet about it"})
})
```

可以看出，immer 的工作流程就是 baseState -> draft -> nextState。

再来看看使用 immutable 的话：

```JavaScript
import { List, Map } from 'immutable';

const baseState = List([
    Map({ title: 'Learn TypeScript', done: true }),
    Map({ title: 'Try Immer', done: false })
]);

const nextState = baseState
    .setIn([1, 'done'], true)
    .push(Map({ title: 'Tweet about it' }));
const nextStateJS = nextState.toJS();
```

可以看出两个库的区别：

Immer

1. 简单易用：Immer 使用非常简单的 API，通常只需使用 `produce` 函数即可。
2. 基于草稿：Immer 使用"草稿状态"概念，在这个草稿对象上进行的更改会产生新的不可变状态。
3. 与现有数据结构兼容：可以在现有的 JavaScript 对象和数组上使用 Immer。

Immutable：

1. 专用数据结构：使用专用的数据结构，如 `List`、`Map`、`Set` 等。
2. 功能丰富：提供大量的方法和操作符进行复杂的不可变数据操作。
3. 不易与普通 JS 对象互操作：因为它使用自己的数据结构，所以与普通 JS 对象的互操作可能会比较复杂。

然后再举一个例子：

<https://codesandbox.io/s/immutable-immer-wto6p?file=/src/index.ts>

上面的例子展示了 Immutable.js 和 Immer 如何实现创建 N 数组的过程。 例如，如果 N === 5，两者都会生成数据`[[8],[8,1],[8,1,1],[8,1,1],[8,1,4],[8,1,1,4,18]]`。

在这个任务中，`Immutable.js` 显然更快。特别是，实际上 `Immutable.js` 的时间复杂度是 O(N)，而 `Immer` 是 O(N^2)。这种差异出现的原因是，每次使用 `Immer` 的 `produce`，它都会从头开始创建一个新数组，而 `Immutable.js` 在多个 `List` 的内部结构中共享对象。

`Immer` 通过 `produce` 每次都创建一个新的、独立的数组对象，并且在此过程中，数据会从原始数组对象复制到新的数组对象。因此，创建一个数组对象需要 O(N) 的时间。重复这个操作 N 次就变成了 O(N^2)。另一方面，`Immutable.js` 的文档明确指出 `push` 操作是 O(1)。因此，重复 N 次操作是 O(N)。另外，由于不可能以 O(1) 的时间复杂度创建一个长度为 N 的新数组，新的 `List` 会不可避免地在内部与旧的 `List` 共享数据。

## Immer & React

在 React 中，使用 useState Hook 创建的状态其实也是不可变数据，在 setState 时，如果只是对 state 直接修改并调用 setState，React 会视这个 state 没有发生改变。

因此，可以将 immer.js 和 React 结合起来，简化 setState，例如：

```JavaScript
import  { useCallback, useState } from "react";
import {produce} from "immer";

  const [todos, setTodos] = useState([
    {
      id: "React",
      title: "Learn React",
      done: true
    },
    {
      id: "Immer",
      title: "Try Immer",
      done: false
    }
  ]);

  const handleToggle = useCallback((id) => {
    setTodos(
      produce((draft) => {
        const todo = draft.find((todo) => todo.id === id);
        todo.done = !todo.done;
      })
    );
  }, []);
```

或者使用 use-immer：

```JavaScript
import { useCallback } from "react";
import { useImmer } from "use-immer";

const TodoList = () => {
  const [todos, setTodos] = useImmer([
    {
      id: "React",
      title: "Learn React",
      done: true
    },
    {
      id: "Immer",
      title: "Try Immer",
      done: false
    }
  ]);

  const handleToggle = useCallback((id) => {
    setTodos((draft) => {
      const todo = draft.find((todo) => todo.id === id);
      todo.done = !todo.done;
    });
  }, []);
```

## JavaScript 中的不可变数据

### Object.freeze & Object.seal

在讲这两个 api 之前，需要了解一个前置知识，就是`Object.defineProperty()`。

这个 api 的签名为：

`Object.defineProperty(obj, prop, descriptor)`

**Parameters**

`obj` 要定义属性的对象

`prop`指定要定义或修改的属性的键。

`descriptor` 定义或修改属性的描述符。

**Return value**

传递给函数的对象，添加或修改了指定的属性。

前两个参数就不用多说了，重要的是最后一个参数 `descriptor`。

在 `descriptor`中，有两个属性值必须得了解： `writable` 和 `configurable`

**`writable`**：如果与属性关联的值可以通过赋值运算符更改，则为 true。默认为 false。

**`configurable`**：当这个属性值为 false 时，此属性的类型不能在数据属性和访问器属性之间更改，并且该属性不能被删除，以及其描述符的其他属性不能被更改（然而，如果它是一个带有 `writable: true` 的数据描述符，该值可以被更改，且 `writable` 可以被更改为 `false`）。

这段话的含义是：

1. 你不能改变这个属性是"数据属性"还是"访问器属性"。简单来说，如果这个属性是一个简单的键-值对（数据属性），你不能将其转换为一个带有`get`和`set`方法的属性（访问器属性），反之亦然。
2. 你不能删除这个属性。也就是说，`delete object.property`会失败。
3. 你不能更改这个属性描述符的其他字段，像`enumerable`或`writable`。但是有一个例外：如果这个属性是一个"数据属性"，并且它的`writable`字段是`true`（可写的），你仍然可以更改这个属性的值，并且可以将`writable`更改为`false`。

再附上一个例子：

```JavaScript
const obj = {};
Object.defineProperty(obj, "key", {
  value: "value",
  writable: true,
  enumerable: true,
  configurable: false // 设置configurable为false
});

// 以下操作会失败
try {
  Object.defineProperty(obj, "key", { enumerable: false }); // 不能更改描述符
} catch (error) {
  console.log("Can't modify the descriptor:", error);
}

// 以下操作会失败
try {
  delete obj.key; // 不能删除属性
} catch (error) {
  console.log("Can't delete the property:", error);
}

// 以下操作是允许的
obj.key = "newValue"; // 可以更改值
console.log(obj.key); // 输出 "newValue"

// 可以将 writable 改为 false
Object.defineProperty(obj, "key", { writable: false });
```

如果`writable`为 false，在严格模式下修改的话就会直接抛出错误。

这时候回到正题，先从`Object.seal()`开始讲。

使用`Object.seal()` 封闭一个对象后，你仍然可以修改该对象现有属性的值，但你不能添加新属性或删除现有属性，也不能更改现有属性的配置。

```JavaScript
const sealedObj = Object.seal({ name: 'Alice', age: 30 });

// 仍然可以修改现有属性的值
sealedObj.name = 'Bob';  // 成功

// 但不能添加新属性或删除现有属性
delete sealedObj.age;  // 失败，在严格模式下会抛出错误
sealedObj.gender = 'female';  // 失败，在严格模式下会抛出错误
```

使用 `Object.freeze()` 冻结一个对象后，这个对象的所有属性都将变为不可写和不可配置的，而且这个对象也不能再添加新的属性或删除已有的属性。

```JavaScript
const frozenObj = Object.freeze({ name: 'Alice', age: 30 });

// 下面的操作都无法成功，并且在严格模式下会抛出错误
frozenObj.name = 'Bob';
delete frozenObj.age;
frozenObj.gender = 'female';
```

总结：

-   `Object.freeze()` 使对象完全不可变。也就是说，你不能添加、删除或修改其属性。
-   `Object.seal()` 使对象不能添加新属性或删除现有属性，但允许修改现有属性的值。

另外，需要注意的是，这两个方法都只对对象进行"浅"冻结或封闭。也就是说，如果对象属性是引用类型（例如，数组或其他对象），这些内部对象不会被冻结或封闭，除非做递归等操作去明确其行为。
