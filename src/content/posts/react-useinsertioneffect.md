---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "useInsertionEffect"
slug: react-useinsertioneffect
featured: false
draft: false
tags:
  - React
description: "useInsertionEffect 是为 CSS-in-JS 库的作者特意打造的。除非你正在使用 CSS-in-JS 库并且需要注入样式，否则你应该使用 useEffect 或者 useLayout"
---

`useInsertionEffect` 是为 CSS-in-JS 库的作者特意打造的。除非你正在使用 CSS-in-JS 库并且需要注入样式，否则你应该使用 `[useEffect](https://zh-hans.react.dev/reference/react/useEffect)` 或者 `[useLayoutEffect](https://zh-hans.react.dev/reference/react/useLayoutEffect)`。

`useInsertionEffect` 可以在布局副作用触发之前将元素插入到 DOM 中。

## Reference

**`useInsertionEffect(setup, dependencies?)`**

调用 `useInsertionEffect` 在任何可能需要读取布局的副作用启动之前插入样式：

参数

-   `setup`:包含 Effect 逻辑的函数。setup 函数也可以选择性地返回一个 cleanup 函数。当你的组件被添加到 DOM 中，但在任何 layout effect 触发之前，React 将运行这个 setup 函数。在每次重新渲染且依赖项发生变化时，React 将首先运行清理函数（如果你提供了它），使用旧值，然后使用新值运行你的设置函数。当你的组件从 DOM 中移除时，React 将运行你的清理函数
-   **可选** `dependencies`：`setup` 代码中引用的所有响应式值的列表。响应式值包括 props、state 以及所有直接在组件内部声明的变量和函数。如果你的代码检查工具 配置了 React，那么它将验证是否每个响应式值都被正确地指定为依赖项。依赖列表必须具有固定数量的项，并且必须像 `[dep1, dep2, dep3]` 这样内联编写。React 将使用 [Object.is](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Object/is) 来比较每个依赖项和它先前的值。如果省略此参数，则将在每次重新渲染组件之后重新运行 Effect。
-   effect 仅在客户端运行。它们在服务器渲染期间不运行。
-   无法从 useInsertionEffect 内部更新状态。
-   在 useInsertionEffect 运行时，引用尚未附加。
-   useInsertionEffect 可能在 DOM 更新之前或之后运行。您不应该依赖于 DOM 在任何特定时间进行更新。
-   与其他类型的 effect 不同，它们会为每个 effect 触发 cleanup，然后为每个 effect 触发 setup，而 useInsertionEffect 将逐个组件触发 cleanup 和 setup。这导致 cleanup 和 setup 函数的"交错"执行。

## 例子

### **从 CSS-in-JS 库中注入动态样式**

有些团队更喜欢直接在 JavaScript 代码中编写样式，而不是编写 CSS 文件。这通常需要使用 CSS-in-JS 库或工具。以下是 CSS-in-JS 三种常见的实现方法：

1. 使用编译器静态提取到 CSS 文件
2. 内联样式，例如 `<div style={{ opacity: 1 }}>`
3. 运行时注入 `<style>` 标签

如果你使用 CSS-in-JS，我们建议结合使用前两种方法（静态样式使用 CSS 文件，动态样式使用内联样式）。**我们不建议运行时注入** **`<style>`** **标签有两个原因**：

1. 运行时注入会使浏览器频繁地重新计算样式。
2. 如果在 React 生命周期中某个错误的时机进行运行时注入，它可能会非常慢。

第一个问题无法解决，但是 `useInsertionEffect` 可以帮助你解决第二个问题。

调用 `useInsertionEffect`在任何 layout effect 触发之前插入样式

```JavaScript
// 在你的 CSS-in-JS 库中
let isInserted = new Set();
function useCSS(rule) {
  useInsertionEffect(() => {
    // 同前所述，我们不建议在运行时注入 <style> 标签。
    // 如果你必须这样做，那么应当在 useInsertionEffect 中进行。
    if (!isInserted.has(rule)) {
      isInserted.add(rule);
      document.head.appendChild(getStyleForRule(rule));
    }
  });
  return rule;
}

function Button() {
  const className = useCSS('…');
  return <div className={className} />;
}
```

这里看到 styled-components 的库里，本来是有使用这个 hook 的，但是被移除了，这里找到了相关 issue [Fix createGlobalStyle not removing styles on unmount](https://github.com/styled-components/styled-components/pull/4101) 我不是很理解这个 issue 的内容，有可能是因为这个 hook 有 bug
