---
author: Marshall
pubDatetime: 2026-04-12T13:25:39Z
title: "原型与原型链"
slug: prototype-and-prototype-chain
featured: false
draft: false
tags:
  - JavaScript
description: "arr.push 不是数组自己的属性，是沿着原型链找到的。prototype 和内部原型是两个东西，class 只是这套机制的语法糖，instanceof 判断的也是链上有没有。"
---

数组能调 `push`、`map`，对象能调 `toString`，但这些方法并不在实例自己身上。打印一个数组，上面只有元素和 length。方法是从哪来的？

JavaScript 的对象之间靠原型连接：每个对象内部有一个原型链接（规范里叫 `[[Prototype]]`），访问一个自己没有的属性时，引擎顺着链接去原型对象上找，原型上没有就继续往上，直到链的尽头 null。`arr.push` 就是这样找到 `Array.prototype.push` 的。这条链就是原型链，JavaScript 的继承全靠它，没有类的概念参与运行时。

## prototype 和内部原型不是一回事

两个名字很像，指的是两个东西：

- 函数的 `prototype` 属性：普通函数自带的一个对象，`new` 的时候新实例的内部原型指向它
- 对象的内部原型：每个对象都有，决定属性查找往哪走，读它用 `Object.getPrototypeOf(obj)`

```js
function User(name) {
  this.name = name;
}
User.prototype.sayHi = function () {
  return `hi, ${this.name}`;
};

const u = new User("tom");
u.sayHi(); // "hi, tom"，u 自己没有 sayHi，去 User.prototype 上找
Object.getPrototypeOf(u) === User.prototype; // true
u.hasOwnProperty("name"); // true，自己身上
u.hasOwnProperty("sayHi"); // false，在原型上
```

可以看出方法放在 `prototype` 上，所有实例共享一份，1000 个实例也只有一份 sayHi。属性放在构造函数里用 `this` 挂，每个实例一份。数据放实例、方法放原型，这个分工就是原型模式的全部。

查找时还有个规则叫属性遮蔽：实例自己有同名属性，就用自己的，原型上那个被挡住。`u.sayHi = () => "yo"` 之后再调 sayHi 走的是实例版，删掉 `delete u.sayHi` 又恢复原型版。赋值永远写在实例自己身上，不会改到原型，所以改一个实例不会污染其他实例；但是原型上的引用类型属性例外，`User.prototype.tags = []` 之后 `u.tags.push("x")` 改的是共享的那份数组，所有实例都看得见。

## 链的尽头和几个判断方法

链的顶端是 `Object.prototype`，`toString`、`hasOwnProperty` 都在它上面，它的原型是 null，查找走到 null 还没找到就返回 undefined，不报错。

判断属性在哪，三个写法结果不同：

```js
"name" in u; // true，自己和原型都算
"sayHi" in u; // true
Object.hasOwn(u, "sayHi"); // false，只看自己
u.hasOwnProperty("sayHi"); // false，同上
```

`Object.hasOwn` 是新写法，比 `hasOwnProperty` 稳，因为对象自己可能有个叫 hasOwnProperty 的属性把原型上的盖掉，或者对象是 `Object.create(null)` 建的、根本不在链上。老代码里 `Object.prototype.hasOwnProperty.call(obj, key)` 绕的就是这个坑。

`instanceof` 判断的也是链：`u instanceof User` 检查 `User.prototype` 在不在 u 的原型链上。链断了它就 false，比如手动 `Object.setPrototypeOf(u, null)` 之后。跨 iframe 的数组 `instanceof Array` 为 false，也是因为两个窗口的 `Array.prototype` 不是同一个对象，这个时候用 `Array.isArray` 才靠谱。

## 建对象：new、Object.create、class

三种写法，底层是同一条链：

```js
const a = new User("tom"); // 原型是 User.prototype，构造函数跑一遍

const b = Object.create(User.prototype); // 只接原型，不跑构造函数
b.name = "tom";

class Admin extends User {
  constructor(name, level) {
    super(name);
    this.level = level;
  }
}
const c = new Admin("tom", 3);
Object.getPrototypeOf(Admin.prototype) === User.prototype; // true
```

`Object.create` 适合只要原型不要构造逻辑的场景，或者建一个纯字典对象：`Object.create(null)` 没有原型，`toString`、`constructor` 这些键不会和继承来的属性撞名，拿来做映射表比普通对象干净。

class 是语法糖，但不完全等价于老式构造函数：class 必须用 `new` 调用，不用直接抛错；class 内部是严格模式；class 里定义的方法不可枚举，老式 `User.prototype.sayHi = ...` 是可枚举的，`for...in` 会遍历出来；class 有 TDZ，声明之前不能用。日常写代码用 class 就行，读老代码和排查 `for...in` 多出属性的问题时，才需要知道底下是原型。

继承在 ES6 之前要手写寄生组合式那一套：子构造函数里 `User.call(this, name)` 借构造逻辑，再把子类的 `prototype` 接到父类 `prototype` 上，还要修 `constructor` 指向。现在没人手写这个了，但是面试和读老库还会碰到，认得出它在接链就够了。

再来看看混入（mixin）：想让一个类同时有两组方法，单继承的链装不下，做法是把方法对象合并到 prototype 上，`Object.assign(User.prototype, canFly, canSwim)`。Vue 的 mixins、很多工具库的插件机制本质都是这个。代价是来源不透明，两个 mixin 有同名方法时后写的覆盖先写的，查问题要翻合并顺序。

## 原型污染

原型链有个真实的安全问题：往 `Object.prototype` 上写属性，所有对象都多出这个属性。深合并用户传进来的 JSON 时，如果键是 `__proto__`，合并逻辑没防住，就会把污染写进原型：

```js
const payload = JSON.parse('{"__proto__": {"isAdmin": true}}');
Object.assign({}, payload);
({}).isAdmin; // true，所有对象都中招
```

防法有几条：合并前过滤 `__proto__`、`constructor`、`prototype` 这几个键；字典用 `Object.create(null)` 或者 Map；Node 里可以开 `--disable-proto`。自己写深合并、处理不可信 JSON 的时候，这条要记得。

性能上，链越长查找越慢，但引擎有内联缓存，正常三四层的链不用操心。真正要避免的是运行时频繁 `Object.setPrototypeOf` 改链，它会让引擎的优化失效，这个操作在热路径上出现就是隐患。

最后留个边界：原型适合共享方法和表达“是一种”的关系。只是想复用几个函数，直接 import 函数或者组合对象更直白，硬套继承链只会让属性来源越来越难查。
