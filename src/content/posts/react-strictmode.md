---
author: Marshall
pubDatetime: 2026-04-12T13:27:18Z
title: "StrictMode"
slug: react-strictmode
featured: false
draft: false
tags:
  - React
description: "17 和 18 有区别 使用StrictMode来启用组件树内部的额外开发行为和警告："
---

17 和 18 有区别

使用`StrictMode`来启用组件树内部的额外开发行为和警告：

```JavaScript
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

const root=createRoot(document.getElementById('root'));
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

在开发环境中，严格模式会有以下行为：

-   组件将 重新渲染一次，以查找由于非纯渲染而引起的错误。
-   组件将 重新运行 Effect 一次，以查找由于缺少 Effect 清理而引起的错误。
-   组件将被 检查是否使用了已弃用的 API。

并且，在由 `<StrictMode>` 包裹的树中，无法选择退出严格模式。这可以确保在 `<StrictMode>` 内的所有组件都经过检查。
