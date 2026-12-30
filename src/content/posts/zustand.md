---
author: Marshall
pubDatetime: 2026-04-12T13:27:25Z
title: "zustand"
slug: zustand
featured: false
draft: false
tags:
  - React
description: "zustand 是一个轻量级的 React 状态管理库，它具有以下几个显著优势："
---

作为面试者，我将回答关于 zustand 的优势和选择理由的问题。

zustand 是一个轻量级的 React 状态管理库，它具有以下几个显著优势：

1. **简单直观的 API 设计**：zustand 采用了 hook-based 的 API，使用起来非常简洁明了，没有复杂的模板代码和样板文件。创建一个 store 只需几行代码，比 Redux 等传统状态管理库要简单得多。
2. **零外部依赖**：zustand 是完全独立的库，不需要 Provider 组件包裹应用，也不需要 context API，这使得代码更加简洁，避免了不必要的组件嵌套。
3. **高性能优化**：zustand 内置了性能优化机制，包括默认的组件重渲染控制，通过选择性订阅状态，只有当相关状态改变时才会触发组件重渲染。
4. **中间件支持**：zustand 支持多种实用的中间件，如持久化状态(persist)、撤销/重做操作(immer)等，这些中间件可以按需引入，保持了库的轻量性同时提供了强大的功能扩展。
5. **TypeScript 友好**：zustand 对 TypeScript 有很好的支持，类型推导体验优秀，开发时能获得完整的类型提示和检查。
6. **学习成本低**：相比 Redux 等库，zustand 的概念更少，学习曲线平缓，新团队成员能够快速上手。

选择 zustand 的原因：

1. **项目规模适配性**：无论是小型应用还是大型复杂项目，zustand 都能胜任，不会像 Redux 那样在小项目中显得过重，也不会像 useState 在大项目中难以管理。
2. **开发效率提升**：减少了模板代码和概念负担，使团队能够更专注于业务逻辑而非状态管理库本身。
3. **良好的生态兼容性**：虽然轻量，但 zustand 可以与 React Query、React Router 等常用库无缝协作，构建完整的前端解决方案。
4. **社区活跃度高**：背靠 Poimandres（前 Formidable）组织，社区活跃度高，更新迭代频繁，问题响应及时。
5. **按需使用原则**：zustand 支持渐进式采用，可以从应用的一小部分开始使用，逐步扩展，不需要一开始就对整个应用架构做大的改变。

总的来说，zustand 平衡了简单性和功能性，提供了一种"刚刚好"的状态管理解决方案，这正是现代 React 应用开发所需要的。

zustand 的实现原理非常巧妙，下面我将详细解释它是如何工作的，以及为什么它不需要 Provider 和 Context API：

## zustand 的核心实现原理

1. **单一事件发布订阅模式**： zustand 的核心是一个简单的发布订阅(pub-sub)系统。它创建一个全局单例 store 对象，这个对象存储应用状态并管理订阅。当状态更新时，它会通知所有订阅了该状态的组件。
2. **闭包与模块级状态**： zustand 利用 JavaScript 的闭包特性和模块系统，在模块作用域内维护状态。当你调用 create 函数创建 store 时，它会返回一个包含 state 和更新函数的闭包，这个闭包在模块级别被维护。
3. **基于原生 hooks 的状态订阅**： zustand 使用 React 的 useEffect 和 useState 钩子实现了自定义的 useSyncExternalStore（在较新版本中直接使用了 React 18 的 useSyncExternalStore API），允许组件订阅外部 store 变化。

## 为什么不需要 Provider 和 Context

1. **直接导出和导入 store**： 与 Redux 或 React Context 需要 Provider 包裹不同，zustand 创建的 store 可以直接作为模块导出和导入：

    ```javascript
    // store.js
    import create from 'zustand'

    export const useStore = create((set) => ({
      count: 0,
      increment: () => set(state => ({ count: state.count + 1 }))
    }))

    // 在任何组件中
    import { useStore } from './store'

    function Counter() {
      const count = useStore(state => state.count)
      const increment = useStore(state => state.increment)
      // …
    }
    ```

2. **状态存储在模块作用域**： zustand 的状态存储在模块作用域内，而不是 React 组件树中。这意味着状态在整个应用中是全局可访问的，不需要通过 Context API 在组件树中传递。当一个组件导入并使用 useStore hook 时，它实际上是直接访问和订阅这个模块级状态。
3. **选择性订阅机制**： zustand 允许组件只订阅它们关心的部分状态，这通过选择器(selector)函数实现：

    ```javascript
    // 只订阅count，只有count变化才重新渲染
    const count = useStore(state => state.count)
    ```

4. **状态更新与重渲染优化**： zustand 内部使用了对象引用比较（默认使用浅比较）来决定是否触发重渲染。只有当选择器返回的值发生变化时，组件才会重新渲染，这大大减少了不必要的渲染。

## 技术实现细节

1. **store 创建过程**： 当调用 create 函数时，它会创建一个闭包，包含状态对象和一组订阅者列表。返回的 useStore hook 是一个自定义 hook，它允许组件订阅状态变化。
2. **状态更新机制**： 当调用 set 或 setState 函数更新状态时，zustand 会：
    - 更新内部状态
    - 遍历所有订阅者
    - 对每个订阅者执行选择器函数，比较新旧结果
    - 如果结果不同，通知相应的组件更新
3. **平级中间件系统**： zustand 使用函数组合的方式实现中间件，中间件可以拦截和修改状态更新过程，例如 persist 中间件可以自动将状态同步到 localStorage。

总结来说，zustand 通过利用 JavaScript 闭包和模块系统，将状态管理从组件树中分离出来，实现了一种更简洁、更直接的状态管理方式。它不依赖 React 的 Context API，而是建立在原生 React hooks 之上，通过自定义 hook 暴露状态和操作，使状态管理变得更加灵活和高效。
