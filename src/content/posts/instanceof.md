---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "instanceOf"
slug: instanceof
featured: false
draft: false
tags:
  - JavaScript
description: "MDN 中对 instanceOf 的定义 instanceof 运算符用于检测构造函数的 prototype 属性是否出现在某个实例对象的原型链上。其返回值是一个布尔值。可以通过 Symbol 的静"
---

> **MDN 中对 instanceOf 的定义**
> **`instanceof`**  运算符用于检测构造函数的  `prototype`  属性是否出现在某个实例对象的原型链上。其返回值是一个布尔值。可以通过  Symbol 的静态属性 来自定义该运算符的行为。

## 参数

`instanceof` 运算符有两个参数：

1. **对象(object)**：要检测的实例对象。
2. **构造函数(constructor)**：用来对实例进行类型检查的构造函数。

## 返回值

`instanceof` 运算符返回一个布尔值：

-   如果构造函数的 `prototype` 属性出现在对象的原型链上，返回 `true`。
-   否则，返回 `false`。

## 示例

```javascript
function Animal() {}
function Dog() {}

Dog.prototype = Object.create(Animal.prototype);

const myDog = new Dog();

console.log(myDog instanceof Dog); // 输出: true
console.log(myDog instanceof Animal); // 输出: true
console.log(myDog instanceof Object); // 输出: true
console.log(myDog instanceof Array); // 输出: false
```

在这个示例中，`myDog` 是 `Dog` 的实例，因此它也是 `Animal` 和 `Object` 的实例。使用 `instanceof` 可以很方便地检查对象的类型。

## 手撕 instanceOf

### 实现思路

我们的实现主要包括以下几个步骤：

1. **处理边界情况**：
    - 对于 `null` 和 `undefined`，直接返回 `false`
    - 对于基本数据类型（如 `string`、`number`、`boolean`），也返回 `false`
2. **遍历原型链**：
    - 获取对象的原型
    - 循环检查原型是否等于构造函数的 `prototype` 属性
    - 如果找到匹配项，返回 `true`
    - 否则，继续沿着原型链向上查找
    - 如果到达原型链顶端（即 `null`）仍未找到匹配项，返回 `false`

### 代码

```javascript
function myInstanceOf(object, constructor) {

	if (object === null || object === undefined) {
		return false
	}

	if (typeof obj !== 'object' && typeof obj !== 'function') {
		return false;
	}

	let proto = Object.getPrototypeOf(obj)

	while (proto !== null) {
		if (proto === constructor.prototype) {
			return true
		}
		proto = Object.getPrototypeOf(proto)
	}

	return false
}
```
