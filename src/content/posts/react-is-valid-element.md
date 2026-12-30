---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "isValidElement"
slug: react-is-valid-element
featured: false
draft: false
tags:
  - React
description: "<Profiler> 允许你编程式测量 React 树的渲染性能。 isValidElement 检测参数值是否为 React 元素。"
---

`isValidElement` 检测参数值是否为 React 元素。

## Reference

### **参数**

-   `value`：你想要检测的 `value` 值。它可以是任何类型的值。

### **返回值**

如果 `value` 是一个 React 元素，`isValidElement` 返回 `true`；否则返回 `false`。

```JavaScript
import { isValidElement, createElement } from 'react';

console.log(isValidElement(<p />)); // true
console.log(isValidElement(<MyComponent />)); // true
console.log(isValidElement(createElement('p'))); // true
console.log(isValidElement(createElement(MyComponent))); // true

console.log(isValidElement(null)); // false
console.log(isValidElement(25)); // false
console.log(isValidElement('Hello')); // false
console.log(isValidElement({ age: 42 })); // false
console.log(isValidElement([<div />, <div />])); // false
console.log(isValidElement(MyComponent)); // false
```

React 元素指的是：

-   通过 JSX 标签 产生的值
-   通过调用 `createElement` 产生的值
