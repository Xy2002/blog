---
author: Marshall
pubDatetime: 2026-04-12T13:27:39Z
title: "useReducer"
slug: react-usereducer
featured: false
draft: false
tags:
  - React
description: "useReducer 是 React 中一个用于状态管理的 Hook。相比于 useState，它在处理复杂的状态逻辑和多个子值的状态对象时更加得心应手。"
---

`useReducer` 是 React 中一个用于状态管理的 Hook。相比于 `useState`，它在处理复杂的状态逻辑和多个子值的状态对象时更加得心应手。

## 什么是 `useReducer`？

`useReducer` 接受一个 `reducer` 函数和一个初始状态 `initialState` 作为参数，并返回当前状态和一个 `dispatch` 方法。

```JSX
const [state, dispatch] = useReducer(reducer, initialState);
```

-   **`state`**: 当前的状态值。
-   **`dispatch`**: 一个函数，用于触发状态更新。你通过 `dispatch` 一个 "action" 对象来告诉 `reducer` 如何更新状态。
-   **`reducer`**: 一个纯函数，它接收当前状态 `state` 和一个 `action` 对象作为参数，并返回新的状态。`reducer` 函数的签名通常是 `(state, action) => newState`。
-   **`initialState`**: 状态的初始值。

## `reducer` 函数

`reducer` 函数是 `useReducer` 的核心。它根据接收到的 `action` 类型来决定如何更新状态。`action` 通常是一个包含 `type` 属性的对象，`type` 用来描述操作的类型，还可以携带其他数据（通常称为 `payload`）。

```JS
function reducer(state, action) {
  switch (action.type) {
    case 'increment':
      return { count: state.count + 1 };
    case 'decrement':
      return { count: state.count - 1 };
    case 'reset':
      return { count: action.payload }; // 可以从 action 中获取数据
    default:
      throw new Error('Unexpected action'); // 或者返回原 state
  }
}
```

## `dispatch` 函数

`dispatch` 函数用于发送 `action` 给 `reducer`。当你调用 `dispatch` 并传入一个 `action` 对象时，React 会调用你的 `reducer` 函数，并将当前状态和这个 `action` 传递给它。`reducer` 函数计算出新的状态后，React 会重新渲染组件。

```JS
// 在组件中调用 dispatch
dispatch({ type: 'increment' });
dispatch({ type: 'decrement' });
dispatch({ type: 'reset', payload: 0 }); // 传递 payload
```

## `useReducer` 的优点

1. **中心化的状态逻辑**: 对于复杂的状态，可以将更新逻辑聚合到 `reducer` 函数中，使得组件代码更清晰，状态管理更有条理。
2. **可预测性**: 由于 `reducer` 是纯函数，给定相同的输入（`state` 和 `action`），总是会得到相同的输出（`newState`）。这使得状态变化更易于理解和调试。
3. **易于测试**: `reducer` 函数是独立的纯函数，可以脱离 React 组件进行单元测试。
4. **优化性能**: 在某些情况下，将 `dispatch` 函数向下传递给子组件可以避免不必要的 props 传递和重新渲染，因为 `dispatch` 函数的引用是稳定的。
5. **处理依赖于前一个状态的更新**: 当新的状态依赖于前一个状态时，`useReducer` 比 `useState` 的函数式更新更清晰。

## 什么时候使用 `useReducer`？

-   **状态逻辑复杂**: 当你有多个状态值，或者下一个状态依赖于前一个状态，并且状态更新逻辑比较复杂时。
-   **状态对象包含多个子值**: 例如，一个包含多个字段的表单状态。
-   **希望将状态逻辑与组件分离**: 提高代码的可维护性和可测试性。
-   **在深层嵌套的组件中更新状态**: 可以通过 Context API 结合 `useReducer` 将 `dispatch` 函数传递下去，避免 props drilling。

## `useReducer` vs `useState`

-   **`useState`**: 适用于简单的、独立的状态值。代码更简洁。
-   **`useReducer`**: 适用于复杂的状态逻辑、多个关联的状态值。代码结构更清晰，逻辑更集中。

你可以认为 `useState` 是 `useReducer` 的一个简化版。实际上，`useState` 在底层可能就是用 `useReducer` 实现的。

## 简单示例：计数器

下面是一个使用 `useReducer` 实现的简单计数器：

```JS
import React, { useReducer } from 'react';

// 1. 定义初始状态
const initialState = { count: 0 };

// 2. 定义 reducer 函数
function reducer(state, action) {
  switch (action.type) {
    case 'increment':
      return { count: state.count + 1 };
    case 'decrement':
      return { count: state.count - 1 };
    case 'reset':
      return { count: 0 };
    default:
      return state; // 或者抛出错误
  }
}

function Counter() {
  // 3. 使用 useReducer
  const [state, dispatch] = useReducer(reducer, initialState);

  return (
    <div>
      <h2>计数器 (useReducer)</h2>
      <p>当前计数值: {state.count}</p>
      {/* 4. 通过 dispatch 触发 action */}
      <button onClick={() => dispatch({ type: 'increment' })}>增加</button>
      <button onClick={() => dispatch({ type: 'decrement' })}>减少</button>
      <button onClick={() => dispatch({ type: 'reset' })}>重置</button>
    </div>
  );
}

export default Counter;
```

在这个例子中：

1. 我们定义了初始状态 `initialState`。
2. 我们创建了 `reducer` 函数，它根据不同的 `action.type` 来更新 `count`。
3. 在 `Counter` 组件中，我们调用 `useReducer(reducer, initialState)` 得到了当前的 `state` 和 `dispatch` 函数。
4. 按钮的 `onClick` 事件处理器调用 `dispatch` 并传入相应的 `action` 对象来更新状态。

## 惰性初始化 (Lazy Initialization)

`useReducer` 还可以接受一个可选的第三个参数 `init` 函数，用于惰性创建初始状态。这在初始状态计算开销较大时非常有用。

```JS
function init(initialCount) {
  return { count: initialCount };
}

function reducer(state, action) {
  // … reducer 逻辑
}

function Counter({ initialCount }) {
  // 第三个参数是 init 函数
  const [state, dispatch] = useReducer(reducer, initialCount, init);
  // …
}
```

当使用 `init` 函数时，`useReducer` 的第二个参数会作为 `init` 函数的参数。

## 总结

`useReducer` 是 React 中一个非常实用的 Hook，特别适合管理那些具有复杂更新逻辑或多个子值的状态。通过将状态更新逻辑集中到 `reducer` 函数中，它可以使你的组件更易于理解、维护和测试。虽然对于简单状态 `useState` 仍然是首选，但理解并掌握 `useReducer` 会让你的 React 开发能力更上一层楼。
