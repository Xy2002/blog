---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "作用域"
slug: scope
featured: false
draft: false
tags:
  - JavaScript
description: "变量在哪能用、在哪报错，由写代码时它声明的位置决定。var、let、const 的差别，TDZ 和闭包，都是作用域规则的推论。"
---

```js
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 100);
}
// 输出 3 3 3，不是 0 1 2
```

这个经典结果，原因只有一个：var 没有块级作用域，循环里三个回调共享同一个 i，定时器跑的时候 i 已经是 3 了。换成 let 就输出 0 1 2，因为每轮循环 let 都建一个新的绑定。

作用域决定变量在哪能访问。JavaScript 是词法作用域：变量的可见范围在写代码时就定好了，看它声明在哪个位置，不看函数在哪被调用。

```js
const x = "outer";
function read() {
  console.log(x);
}
function run() {
  const x = "inner";
  read(); // 输出 "outer"，read 看的是自己声明位置的外层
}
run();
```

查找变量时从当前作用域往外一层层找，这条路径叫作用域链。找到就停，找不到一路到全局，全局也没有就抛 ReferenceError。内层同名变量会挡住外层的，上面 run 里的 x 就是这样，但 read 不在 run 里面，所以挡不住它。

## 四种作用域

全局作用域是最外层。浏览器里 var 声明的全局变量会挂到 window 上，let 和 const 不会。全局变量谁都能改，名字还容易撞，模块化之后应该尽量没有裸露的全局。

函数作用域：var 和函数声明被关在函数里，函数外拿不到。老代码靠 IIFE（立即执行函数）造隔离，就是用函数作用域包一层。

块级作用域：let、const 被关在最近的一对花括号里，if、for、单独的 `{}` 都算。上面循环的例子靠的就是这个。

模块作用域：ES module 里每个文件一个作用域，顶层变量默认不外泄，要共享就 export。现代项目基本都是模块作用域，全局污染问题小了很多，但是把变量挂到 window 上手动共享的做法还是要避免，来源查不出来。

## var、let、const 怎么选

三者的差别就三条：var 是函数作用域、可以重复声明、声明提升且初始化为 undefined；let 和 const 是块级作用域、不能重复声明、提升但不初始化；const 还要求声明时赋值，之后不能重新赋值。

```js
console.log(a); // undefined，var 提升了，值还没赋
var a = 1;

console.log(b); // ReferenceError
let b = 2;
```

let 和 const 在声明语句执行之前的那段区域叫暂时性死区（TDZ），访问就报错。这个设计其实是好事：var 那种先用后声明还能跑的代码，值是 undefined，bug 藏得深；TDZ 直接报错，位置一目了然。

函数声明整个提升，声明之前就能调用。函数表达式和箭头函数不行，它们是变量赋值，提升的只是变量名：

```js
hello(); // 正常
function hello() {}

hi(); // TypeError: hi is not a function（var 提升后是 undefined）
var hi = function () {};
```

选哪个的判断很简单：默认 const，需要重新赋值用 let，var 不再写。const 锁的是绑定不是内容，`const arr = []; arr.push(1)` 完全合法，锁不住数组内部。想真冻结用 `Object.freeze`，而且它只冻第一层。

## 闭包是作用域的自然结果

函数记住了它声明位置的作用域链，函数被带到别处执行，外层变量还活着，这就是闭包。不需要特殊语法，词法作用域加函数是一等公民，闭包自动出现。

```js
function makeCounter() {
  let count = 0;
  return function () {
    count += 1;
    return count;
  };
}
const inc = makeCounter();
inc(); // 1
inc(); // 2
// count 在外面摸不到，只能通过 inc 改
```

这个计数器就是私有变量的标准做法，模块模式、React 的 useState 内部、事件回调里拿到当时的变量，靠的都是同一件事。

闭包的代价是内存：外层变量被内层函数引用着，GC 就不能回收。计数器这种小变量无所谓，但是闭包里挂着大数组或者 DOM 节点、又长期不释放（比如绑在全局事件上忘了 removeEventListener），内存就一直占着。排查内存涨的时候，闭包引用的东西是重点怀疑对象。

再来看看循环加闭包的现代写法。let 已经解决了每轮独立绑定的问题，老代码里用 IIFE 传参固定 i 的写法现在不用写了。读到 `(function (j) { ... })(i)` 这种代码，知道它在手动给每轮循环造一个作用域就行。

## 几个容易踩的点

没声明就赋值，非严格模式下会造出一个全局变量：

```js
function f() {
  total = 100; // 忘了 let，total 变成了全局
}
```

严格模式和模块里这行直接报错。模块默认严格模式，所以现代项目里这个坑基本被堵住了，老脚本里还得防。

catch 的参数、函数参数都有自己的作用域，和外层同名不冲突。`eval` 能访问和修改当前作用域的变量（非严格模式），这也是它被禁用的原因之一，引擎没法对用了 eval 的函数做优化，安全性也差。`with` 同理，作用域变得不可预测，严格模式直接禁用。

参数默认值有自己的作用域，规则和函数体不完全一样：

```js
function f(a = 1, b = a + 1) {
  return [a, b];
}
f(); // [1, 2]，后面的默认值能用前面的参数

function g(a = b, b = 2) {
  return a;
}
g(); // ReferenceError，b 还在 TDZ 里
```

默认值从左往右求值，用到还没初始化的参数就报错，原理和 let 的 TDZ 一样。函数体里声明的变量，默认值表达式也看不到，两边是隔开的。解构参数同理，`function h({ x = 1, y = x }) {}` 里 y 能拿到 x 的默认值。

块级函数声明也要留意：严格模式下 `{ function inner() {} }` 里的 inner 只在块内可见，出了块就没了；非严格模式下行为在各引擎之间曾经不一致，老代码里在 if 块里声明函数再在外面调用，是个著名的兼容坑。现在写条件分支里的函数，用 const 加箭头函数赋值，作用域规则明确，不用赌引擎实现。

最后留个边界：作用域管的是变量可见性，不管生命周期长短。变量在作用域外访问不到，不代表它被回收了，闭包引用着它就还活着。把这两件事分开想，内存问题和 ReferenceError 就不会混在一起查。
