---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "基础数据类型与引用数据类型"
slug: primitive-and-reference-types
featured: false
draft: false
tags:
  - JavaScript
description: "改了 b，a 也跟着变——这是引用类型在共享同一份数据。赋值、比较、传参、拷贝四种场景下，原始类型和引用类型的行为分别是什么样。"
---

```js
let a = { count: 1 };
let b = a;
b.count = 2;
console.log(a.count); // 2
```

改的是 b，a 也变了。换成数字就没这事：`let x = 1; let y = x; y = 2;` 之后 x 还是 1。差别就在数据类型上。JavaScript 的值分两类：原始类型（primitive）有 7 种，number、string、boolean、undefined、null、symbol、bigint；剩下的 object、array、function 都是引用类型。

## 赋值的时候复制的是什么

原始类型赋值，复制的是值本身，两个变量从此互不相干。引用类型赋值，复制的是引用，两个变量指向同一份数据，通过任何一个改，另一个都看得见。开头那段代码就是这么回事。

传参是同一种机制，没有特殊规则：

```js
function addOne(obj) {
  obj.count += 1;
}
const state = { count: 1 };
addOne(state);
state.count; // 2，函数里改的就是外面这份

function reset(obj) {
  obj = { count: 0 }; // 只是把形参指向新对象
}
reset(state);
state.count; // 还是 2
```

可以看出，函数里改属性会影响外面，函数里给形参重新赋值不会。搞混这两件事，是“明明传进去了怎么没生效”和“怎么把外面的数据改了”两类 bug 的共同来源。

比较也一样。原始类型比值，`1 === 1` 是 true。引用类型比引用，`{ count: 1 } === { count: 1 }` 是 false，两个对象长得再像也不是同一份。React 里 props 和 state 的变化检测就是浅比较，父组件每次渲染都传一个新对象字面量进来，子组件就每次都觉得 props 变了。这也是 useMemo、useCallback 存在的理由之一。

## 原始类型不可变，引用类型可变

字符串调 `toUpperCase()` 返回新字符串，原字符串不动。原始值一旦创建就改不了，看起来像修改的操作全是生成新值。数字、布尔同理。

引用类型正相反，属性随便增删改。这带来一个实际问题：数据被多处引用时，任何一处修改都会影响其他地方，而且很难追是谁改的。Redux 要求 reducer 返回新 state 而不是改旧 state，防的就是这个。

再来看看几个具体的坑：

- `typeof null` 是 `"object"`，历史遗留，判断 null 只能用 `=== null`
- `NaN === NaN` 是 false，判断 NaN 用 `Number.isNaN`
- number 是 IEEE 754 双精度，`0.1 + 0.2 !== 0.3`，整数安全范围到 `Number.MAX_SAFE_INTEGER`（9007199254740991），超过就用 bigint，比如订单号、雪花 ID 这类 64 位整数
- symbol 每次创建都唯一，`Symbol("id") === Symbol("id")` 是 false，适合做不会撞名的属性键
- undefined 是“声明了没赋值”，null 是“有意设为空”，接口返回里区分这两者时别混着用

原始类型明明没有方法，`"hello".toUpperCase()` 却能跑。其实是访问属性的瞬间引擎临时建了个包装对象，调用完就扔掉。所以给字符串挂属性没用：`let s = "hi"; s.x = 1; s.x` 是 undefined，挂在临时对象上，下一行就没了。null 和 undefined 没有包装对象，对它们取属性直接抛错。

## 拷贝：浅拷贝够不够

不想共享引用，就得拷贝。浅拷贝只复制第一层：

```js
const user = { name: "tom", address: { city: "深圳" } };
const copy = { ...user };
copy.name = "jerry"; // 不影响 user
copy.address.city = "广州"; // user.address.city 也变了
```

展开语法、`Object.assign`、`slice`、`concat` 都是浅拷贝。嵌套对象还是共享的，上面第二行就是证据。

深拷贝把每一层都复制一份。现在首选 `structuredClone`，浏览器和 Node 17+ 都支持，能处理循环引用、Date、Map、Set：

```js
const deep = structuredClone(user);
deep.address.city = "广州"; // user 不受影响
```

老办法 `JSON.parse(JSON.stringify(obj))` 坑很多：函数和 undefined 直接丢，Date 变字符串，循环引用抛错，Map 和 Set 变空对象。能用 structuredClone 就别用 JSON 那套；structuredClone 的边界是不能克隆函数和 DOM 节点，碰到就抛错，这种情况只能手动挑字段拷贝，或者用 lodash 的 cloneDeep。

选哪个看数据结构：只有一层、或者嵌套部分本来就打算共享，浅拷贝够了，还快。嵌套深、又要完全隔离，用 structuredClone。无脑深拷贝大对象是浪费，拷贝一份几 MB 的数据本身就不便宜。

## 栈和堆这个说法

很多资料说原始类型存栈、引用类型存堆。这个说法只能当粗略模型，规范里根本没规定存哪，引擎可以优化，比如把小对象做逃逸分析、把字符串驻留。真正能依赖的只有行为：赋值复制什么、比较比什么、能不能改。拿栈堆去推导性能结论容易翻车。

内存回收也是类似道理：对象没人引用了，GC 才会回收。闭包、事件监听、定时器里还挂着引用，对象就一直活着。缓存用 Map 存又不设上限，是前端内存慢慢涨上去的常见原因，这个时候 WeakMap 或者手动删 key 就派上用场了，WeakMap 的键没其他引用时条目自动消失。

最后留一个判断标准：数据要不要被多处共享、改动要不要被感知。状态管理里故意用引用变化来通知更新，靠的就是引用比较；反过来，怕被别处改坏的数据，进函数先拷贝一份再操作。两种用法都对，选错场景才出事。
