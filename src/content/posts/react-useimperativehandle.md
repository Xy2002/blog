---
author: Marshall
pubDatetime: 2026-04-12T13:27:18Z
title: "useImperativeHandle"
slug: react-useimperativehandle
featured: false
draft: false
tags:
  - React
description: "useImperativeHandle 相关笔记。"
---

## 用法

-   向父组件公开自定义引用句柄
-   暴露命令式方法

**`useImperativeHandle(ref, createHandle, dependencies?)`**

-   `forwardRef` 函数的 `ref` 对象。
-   `createHandle`这是一个函数，返回一个对象，这个对象包含你想暴露给父组件的属性和方法。
-   `dependencies?`这是一个可选的依赖项数组。它的工作原理与其他 React 钩子中的依赖数组类似（例如 `useEffect`, `useMemo`, `useCallback` 等）。只有当数组中的值发生更改时，`useImperativeHandle` 才会重新运行 `createHandle` 函数。如果你省略了这个参数，那么每次组件重新渲染时，`createHandle` 函数都会被重新运行。但通常，为了优化，你应该提供一个依赖项数组，尤其是当 `createHandle` 函数中使用到外部变量时。

```JavaScript
import React, { useImperativeHandle, forwardRef, useRef } from 'react';

interface CustomInputProps {
  initialCount: number;
}

type CustomInputRef = {
  increment: () => void;
  count: number;
}

const CustomInput = forwardRef<CustomInputRef, CustomInputProps>((props, ref) => {
  let count = props.initialCount;

  useImperativeHandle(ref, () => ({
    increment: () => {
      count += 1;
    },
    get count() {
      return count;
    }
  }), [count]);

  return <div>{count}</div>;
});
```
