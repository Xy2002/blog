---
author: Marshall
pubDatetime: 2026-04-12T13:27:19Z
title: "useDebugValue"
slug: react-usedebugvalue
featured: false
draft: false
tags:
  - React
description: "useDebugValue是一个 React Hook，可以在 React DevTools 中向自定义 Hook 添加标签"
---

`useDebugValue`是一个 React Hook，可以在 React DevTools 中向自定义 Hook 添加标签

## 用法

`useDebugValue(value, format?)`

-   `value`：要在 React DevTools 中显示的值。它可以有任何类型。
-   **可选** `format`：格式化函数。当检查组件时，React DevTools 将以 为参数调用格式化函数`value`，然后显示返回的格式化值（可以是任何类型）。如果不指定格式化功能，`value`则将显示原本的值。

在自定义`useDebugValue`的顶层调用以显示可读的调试值：

```JavaScript
import { useDebugValue } from 'react';

function useOnlineStatus() {
  // …
  useDebugValue(isOnline ? 'Online' : 'Offline');
  // …
}
```

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=ODliMzVhZmUyNzU3ZWY0M2Q5ZDM0MTI0MTMzNjhhOWVfMFhmOG1PQVNtUUxWRTRmeWpHcEx6MExBaXR0NHBWRUtfVG9rZW46TEhrdWJJNmx1b1FzZjB4Z21iUmNZNlpobjdnXzE3NDY2OTg5NzA6MTc0NjcwMjU3MF9WNA)
