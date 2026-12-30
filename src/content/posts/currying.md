---
author: Marshall
pubDatetime: 2026-01-07T07:36:30Z
title: "柯里化"
slug: currying
featured: false
draft: false
tags:
  - JavaScript
description: "柯里化不仅仅是一种编程技巧，更是一种函数式编程思想的体现。"
---

柯里化不仅仅是一种编程技巧，更是一种函数式编程思想的体现。

它的核心定义是：**将一个接收多个参数的函数，转变为一系列只接收单个参数的函数的过程**。每次调用新函数并传入一个参数后，它会返回另一个函数，直到所有参数都被传入，最后返回最终的计算结果。

一个简单的例子，一个加法函数 `add(a, b, c)`，柯里化之后会变成 `curriedAdd(a)(b)(c)` 的形式。

柯里化的技术基石是闭包。当一个函数返回它内部定义的另一个函数时，内部函数会"记住"其外部函数的词法环境（Lexical Environment），包括外部函数接收的参数。

在 `curriedAdd(a)(b)(c)` 的调用过程中：

1. 调用 `curriedAdd(a)` 时，它返回了一个新的函数，这个新函数通过闭包捕获了参数 `a`。
2. 接着调用 `(b)` 时，又返回一个新函数，这个函数同时捕获了 `a` 和 `b`。
3. 最后调用 `(c)` 时，所有必需的参数（`a`, `b`, `c`）都已集齐，此时执行原始的加法逻辑并返回结果。

所以，柯里化本质上是利用闭包来**延迟计算**和**收集参数**。

柯里化主要有三大价值：参数复用与创建特化函数、延迟执行与函数组合、提升代码可读性与声明式风格

实现一个 add(1)(2)(3)

```JavaScript
const curry = (fn,..args) => 
	args.length >= fn.length 
	? fn(...args) 
	:(..._args) => curry(fn,...args,..._args)

function add1(x, y, z) { return x + y + z; }
const add = curry(add1);
console.log(add(1, 2, 3));
console.log(add(1)(2)(3));
console.log(add(1, 2)(3));
console.log(add(1)(2, 3));
```
