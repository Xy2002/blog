---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "lazy"
slug: react-lazy
featured: false
draft: false
tags:
  - React
description: "lazy 能够让你在组件第一次被渲染之前延迟加载组件的代码。 在组件外部调用 lazy，以声明一个懒加载的 React 组件:"
---

`lazy` 能够让你在组件第一次被渲染之前延迟加载组件的代码。

## Reference

**`lazy(load)`**

在组件外部调用 `lazy`，以声明一个懒加载的 React 组件:

```JavaScript
import { lazy } from 'react';

const MarkdownPreview = lazy(() => import('./MarkdownPreview.js'));
```

**参数**

-   `load`: 一个返回 Promise 或另一个 **thenable**（具有 `then` 方法的类 Promise 对象）的函数。React 不会在你尝试首次渲染返回的组件之前调用 `load` 函数。在 React 首次调用 `load` 后，它将等待其解析，然后将解析值的 `.default` 渲染为 React 组件。返回的 Promise 和 Promise 的解析值都将被缓存，因此 React 不会多次调用 `load` 函数。如果 Promise 被拒绝，则 React 将抛出拒绝原因给最近的错误边界处理。

**返回值**

`lazy` 返回一个 React 组件，你可以在 fiber 树中渲染。当懒加载组件的代码仍在加载时，尝试渲染它将会处于 *暂停* 状态。使用 `<Suspense>` 可以在其加载时显示一个正在加载的提示。

## 使用

### **使用 Suspense 实现懒加载组件**

可以使用静态 `import` 声明来导入组件：

```JavaScript
import MarkdownPreview from './MarkdownPreview.js';
```

如果想在组件第一次渲染前延迟加载这个组件的代码，替换成使用`[动态import](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import)` 导入：

```JavaScript
import { lazy } from 'react';

// ✅ Good: 将 lazy 组件声明在组件外部
const MarkdownPreview = lazy(() => import('./MarkdownPreview.js'));

function Editor() {
  // 🔴 Bad: 这将导致在重新渲染时重置所有状态
  const MarkdownPreview = lazy(() => import('./MarkdownPreview.js'));
  // …
}
```
