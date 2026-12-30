---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "Symbol 的静态属性"
slug: symbol-static-properties
featured: false
draft: false
tags:
  - JavaScript
description: "Symbol.hasInstance 用于判断某对象是否为某构造器的实例。因此你可以用它自定义 instanceOf 操作符在某个类上的行为。"
---

## Symbol.hasInstance

**`Symbol.hasInstance`** 用于判断某对象是否为某构造器的实例。因此你可以用它自定义 instanceOf 操作符在某个类上的行为。

```javascript
class Array1 {
  static [Symbol.hasInstance](instance) {
    return Array.isArray(instance);
  }
}

console.log([] instanceof Array1);
// Expected output: true
```
