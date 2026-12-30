---
author: Marshall
pubDatetime: 2026-04-12T13:25:41Z
title: "不可变数据"
slug: immutable-data
featured: false
draft: false
tags:
  - React
description: "直接改 state，React 不知道变了。不可变数据就是每次改都生成新对象，immer 和 Immutable.js 两种做法的区别在哪。"
---

在 React 里直接改 state 会发生什么？

```js
const [todos, setTodos] = useState([{ title: "Learn React", done: false }]);
todos[0].done = true;
setTodos(todos);
```

页面不会更新。React 判断 state 变没变，看的是引用，`todos` 还是原来那个数组，引用没变，它就认为什么都没发生。useEffect 的依赖项也是这么比的。

不可变数据的规矩就是：数据变了，不改旧对象，生成一个新对象。引用变了，变化检测就只需要比引用，一次 `===` 搞定。没改的部分在新旧两棵树之间共享，不用整棵复制，所以生成新对象其实没想象中贵。

为什么要这么麻烦？因为对象会在程序各个地方传来传去，传出去的数据后来被别处改了，排查起来非常痛苦。不可变之后，拿到一份数据就知道它不会变，状态变化也都有迹可循。

## 手写不可变更新

不用库的话，下面的代码是手写的做法：

```js
const baseState = [
  { title: "Learn TypeScript", done: true },
  { title: "Try Immer", done: false },
];
const nextState = baseState.slice();
nextState[1] = { ...nextState[1], done: true };
nextState.push({ title: "Tweet about it" });
```

改一层就要复制一层。数据嵌套深了之后，这种写法可读性很差，所以一般会用库。主流两个：immer 和 Immutable.js，思路完全不同。

## immer 和 Immutable.js

如果用 immer 的话，写起来跟直接改没区别：

```js
import { produce } from "immer";

const nextState = produce(baseState, (draft) => {
  draft[1].done = true;
  draft.push({ title: "Tweet about it" });
});
```

可以看出 immer 的流程是 baseState → draft → nextState。在 draft 上随便改，produce 内部用 Proxy 记录改了哪里，最后生成新对象，baseState 不动。数据还是普通的 JS 对象和数组，跟现有代码不用做任何转换。

再来看看 Immutable.js：

```js
import { List, Map } from "immutable";

const baseState = List([
  Map({ title: "Learn TypeScript", done: true }),
  Map({ title: "Try Immer", done: false }),
]);

const nextState = baseState
  .setIn([1, "done"], true)
  .push(Map({ title: "Tweet about it" }));
const nextStateJS = nextState.toJS();
```

区别很明显。Immutable.js 用自己的一套数据结构 List、Map、Set，所有修改都是调方法返回新状态，读数据也要用 `get`、`getIn`，跟普通 JS 对象互操作得来回 `toJS()`、`fromJS()`。好处是它内部做结构共享，大数据量下性能好。

性能上举个具体的例子：循环 N 次往数组里 push 构建一个大数组。Immutable.js 的 push 是 O(1)，整体 O(N)；immer 每次 produce 都要复制一份新数组，单次 O(N)，循环 N 次就是 O(N²)。数据量小的时候这个差距无所谓，数据量大了就很明显。

怎么选？大多数业务场景选 immer，接入成本低，代码就是平常的写法。只有在数据量大、频繁做深层更新的时候，Immutable.js 的结构共享才值得那套专有 API 的代价。

## immer 配 React

回到开头的问题，用 immer 改 setState 就顺了：

```js
import { useCallback, useState } from "react";
import { produce } from "immer";

const [todos, setTodos] = useState([
  { id: "React", title: "Learn React", done: true },
  { id: "Immer", title: "Try Immer", done: false },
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

或者用 use-immer，连 produce 都省了：

```js
import { useImmer } from "use-immer";

const [todos, setTodos] = useImmer([...]);
const handleToggle = useCallback((id) => {
  setTodos((draft) => {
    const todo = draft.find((todo) => todo.id === id);
    todo.done = !todo.done;
  });
}, []);
```

两个效果一样，use-immer 就是把 produce 包进了 hook 里，写起来短一点。

## 语言层的做法

JavaScript 本身也有让数据不可变的 API：Object.freeze 和 Object.seal。讲这两个之前要先知道 Object.defineProperty，它给属性下定义，描述符里两个字段最重要：writable 控制能不能改值，configurable 控制能不能删属性、改描述符。

seal 封闭一个对象后，现有属性的值还能改，但是不能加新属性、删属性，也不能改配置：

```js
const sealedObj = Object.seal({ name: "Alice", age: 30 });
sealedObj.name = "Bob"; // 成功
delete sealedObj.age; // 失败，严格模式下报错
sealedObj.gender = "female"; // 失败，严格模式下报错
```

freeze 更彻底，属性不可写也不可配置：

```js
const frozenObj = Object.freeze({ name: "Alice", age: 30 });
frozenObj.name = "Bob"; // 失败
delete frozenObj.age; // 失败
frozenObj.gender = "female"; // 失败
```

但是要注意，这两个都是浅冻结。属性值是对象或数组的话，里面那层不会被冻住，想彻底冻要自己递归。所以它们适合用在配置对象这种防手滑的场景，拿来做状态管理还是得靠 immer 那一套。
