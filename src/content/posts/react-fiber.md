---
author: Marshall
pubDatetime: 2026-04-12T13:26:51Z
title: "Fiber"
slug: react-fiber
featured: false
draft: false
tags:
  - React
description: "1. 暂停、中止和恢复工作 2. 为不同类型的更新分配优先级 3. 重用之前已完成的工作 4. 取消不再需要的任务"
---

## React Fiber 简介

### 什么是 Fiber？

Fiber 既是一种数据结构，也是一种架构，它允许 React 能够：

1. 暂停、中止和恢复工作
2. 为不同类型的更新分配优先级
3. 重用之前已完成的工作
4. 取消不再需要的任务

Fiber 的核心设计原则是使渲染可中断，使 React 能够同时处理多个任务，并提供更好的用户体验，特别是对于复杂的应用程序。

### 定义 React Fiber

React Fiber 是对 React 核心协调算法的彻底重写和重新实现，于 React 16 版本中引入 。它不仅仅是一次更新，更是一次根本性的架构转变。其主要目标是提升应用的渲染性能，提供更流畅的用户体验，并增强其在动画、布局和手势等领域的适用性 。

Fiber 是实现并发渲染 (Concurrent Rendering) 和 Suspense 等高级功能的底层引擎 。本次深入探讨 React Fiber 将涵盖其架构、 reconciliation（调和）过程以及它如何提升渲染性能。

### 变革的必要性

在 Fiber 出现之前，React 使用的是被称为 Stack Reconciler (栈协调器) 的协调算法，应用于 React 15 及更早版本 。该算法存在固有的局限性，促使了 Fiber 的诞生。

-   **主线程阻塞 (Main Thread Blocking)**：Stack Reconciler 以同步方式运作，一旦更新开始，它会阻塞主线程，直到整个组件树处理完毕。这在复杂更新期间可能导致用户界面 (UI) 无响应、动画卡顿以及糟糕的用户体验 。
-   **缺乏可中断渲染 (Lack of Interruptible Rendering)**：Stack Reconciler 一旦开始工作，便无法暂停或中断。所有更新都必须一次性完成 。这使得优先处理紧急更新（如用户输入）而非次要更新（如后台数据获取）成为不可能。
-   **无优先级机制 (No Prioritization)**：所有更新都被同等对待，没有重要性区分 。
-   **复杂 UI 效率低下 (Inefficient for Complex UIs)**：在处理大型组件树和复杂状态变更时性能不佳 。

表：Stack Reconciler 与 Fiber Reconciler - 关键差异与优势

| 特性 (Feature)                                  | Stack Reconciler (栈协调器)         | Fiber Reconciler (Fiber 协调器)            |
| :---------------------------------------------- | :---------------------------------- | :----------------------------------------- |
| 渲染模式 (Rendering Mode)                       | 同步 (Synchronous)                  | 异步/增量 (Asynchronous/Incremental)       |
| 可中断性 (Interruptibility)                     | 不可中断 (Non-interruptible)        | 可中断 (Interruptible)                     |
| 优先级 (Prioritization)                         | 无 (None)                           | 支持优先级 (Supports prioritization)       |
| 调度 (Scheduling)                               | 无显式调度 (No explicit scheduling) | 协作式调度 (Cooperative scheduling)        |
| 错误处理 (Error Handling)                       | 有限 (Limited)                      | 增强的错误边界 (Enhanced Error Boundaries) |
| 动画/手势适应性 (Animation/Gesture Suitability) | 较差 (Poor)                         | 更佳 (Better)                              |
| 主线程影响 (Main Thread Impact)                 | 阻塞 (Blocking)                     | 非阻塞/可让步 (Non-blocking/Can yield)     |

Fiber 的引入不仅仅是一次优化，更是 React 处理 UI 渲染方式的一次范式转变，从同步、阻塞模型转向异步、协作和可优先级的模型。这种理念上的改变对于满足现代复杂 Web 应用对高度交互性和响应性的需求是必要的。Stack Reconciler 的同步和阻塞特性是流畅 UI 的根本限制 。而 Fiber 引入的异步性、可中断性和优先级机制 ，并非简单的增量改进，而是对渲染管线的彻底反思。Fiber 所解决的问题（如 UI 卡顿、交互无响应）对于复杂应用的用户体验至关重要 。因此，Fiber 代表了 React 执行模型的根本性变革，使其能够应对先前栈架构难以克服的挑战。这一转变也呼应了 UI 开发领域向更并发、更响应式系统发展的广泛趋势。

### Fiber 的核心目标与特性

Fiber 架构旨在通过一系列核心特性来达成其提升性能和用户体验的目标。

-   **增量渲染 (Incremental Rendering / Time Slicing)**：能够将渲染工作拆分成小块，并将其分散到多个帧中执行 。这可以防止阻塞主线程，并允许浏览器保持响应。
-   **协作式调度与可中断性 (Cooperative Scheduling & Interruptibility)**：React 可以在新更新到来时暂停、恢复、中止或重用工作 。它会周期性地将控制权交还给浏览器。
-   **更新优先级 (Prioritization of Updates)**：为不同类型的更新分配不同的优先级（例如，用户交互为高优先级，后台任务为低优先级）。
-   **并发性 (Concurrency)**：使 React 能够同时处理多个任务（更新），或者至少通过交错工作来营造这种效果 。这是可中断性和优先级机制的直接成果。
-   **改进的错误处理 (Improved Error Handling)**：引入了错误边界 (Error Boundaries)，使应用更加健壮 。
-   **提升性能与用户体验 (Enhanced Performance & User Experience)**：总的目标是实现更平滑的动画、更好的响应性以及整体改善的用户体验 。

Fiber 的核心特性——增量渲染、调度和优先级——是紧密相连、相辅相成的。增量渲染是工作如何被分解的"方式"，调度是工作何时完成的"时机"，而优先级则是工作以何种"顺序"完成的决定因素。并发性则是这些能力共同作用下产生的一种突现特性。具体来说，Fiber 将工作分解成小块（增量渲染），然后对这些小块进行调度 。调度决策基于优先级 。而能够暂停一个工作块，转而处理另一个（更高优先级的）工作块，然后再恢复之前的工作，这正是并发的本质 。因此，这些特性并非孤立存在，而是构成了一个内聚的系统，每个特性都为其他特性提供支持，最终共同实现了现代 React 强大的并发能力。

## Fiber 架构解构

### Fiber 节点

Fiber 是 React 中代表工作单元的 JavaScript 对象 。组件树中的每个 React 元素都对应一个 Fiber 节点 。与 React 元素不同，Fiber 节点不会在每次渲染时重新创建；它们会被重用和更新 ，这对于性能和内存管理至关重要。

从概念上讲，一个 Fiber 可以被视为一个"虚拟栈帧" (virtual stack frame) 。这种对调用栈的重新实现允许 React 将栈帧保留在内存中，并灵活地执行它们，从而实现了暂停、恢复和优先级调度等功能。

**关键属性及其作用 (参考)**:

```TS
type Fiber = {
  // Type information
  // 标识 fiber 的类型（例如，FunctionComponent、ClassComponent、HostComponent）
  tag: WorkTag,

  // 用于 reconciliation 以识别哪些子元素已更改
  key: null | string,

  // The value of element.type which is used to preserve the identity during
  // reconciliation of this child.
  elementType: any,

  // 与此 fiber 关联的函数或类
  type: any,

  // The local state associated with this fiber.
  stateNode: any,

  // Conceptual aliases
  // parent : Instance -> return The parent happens to be the same as the
  // return fiber since we've merged the fiber and instance.

  // Remaining fields belong to Fiber

  // The Fiber to return to after finishing processing this one.
  // This is effectively the parent, but there can be multiple parents (two)
  // so this is only the parent of the thing we're currently processing.
  // It is conceptually the same as the return address of a stack frame.
  return: Fiber | null,

  // Singly Linked List Tree Structure.
  child: Fiber | null,
  sibling: Fiber | null,
  index: number,

  // The ref last used to attach this node.
  // I'll avoid adding an owner field for prod and model that as functions.
  ref:
    | null
    | (((handle: mixed) => void) & {_stringRef: ?string, …})
    | RefObject,

  refCleanup: null | (() => void),

  // Input is the data coming into process this fiber. Arguments. Props.
  pendingProps: any, // This type will be more specific once we overload the tag.
  memoizedProps: any, // The props used to create the output.

  // A queue of state updates and callbacks.
  updateQueue: mixed,

  // The state used to create the output
  memoizedState: any,

  // Dependencies (contexts, events) for this fiber, if it has any
  dependencies: Dependencies | null,

  // Bitfield that describes properties about the fiber and its subtree. E.g.
  // the ConcurrentMode flag indicates whether the subtree should be async-by-
  // default. When a fiber is created, it inherits the mode of its
  // parent. Additional flags can be set at creation time, but after that the
  // value should remain unchanged throughout the fiber's lifetime, particularly
  // before its child fibers are created.
  mode: TypeOfMode,

  // Effect
  flags: Flags,
  subtreeFlags: Flags,
  deletions: Array<Fiber> | null,

  lanes: Lanes,
  childLanes: Lanes,

  // This is a pooled version of a Fiber. Every fiber that gets updated will
  // eventually have a pair. There are cases when we can clean up pairs to save
  // memory if we need to.
  alternate: Fiber | null,
};
```

-   `tag`: 定义 Fiber 的类型（例如，`FunctionComponent`, `ClassComponent`, `HostComponent` (DOM 元素), `HostRoot` (应用根节点)）。这告诉 React 如何处理该 Fiber。
-   `key`: 用于列表的协调，与 React 元素上的 `key` 类似，用于判断 Fiber 是否可以被重用 。
-   `type`: 对于复合组件，它是函数或类本身。对于宿主组件，它是 DOM 标签字符串（例如，'div'）。
-   `stateNode`: 持有类组件的本地状态、宿主组件的 DOM 元素实例，或其他相关的平台特定实例 。
-   `return` (parent): 指向父 Fiber。对于向上遍历树以及工作的"完成"阶段至关重要 。类似于栈帧中的返回地址。
-   `child`: 指向当前 Fiber 的第一个子 Fiber 。
-   `sibling`: 指向当前 Fiber 的下一个兄弟 Fiber，形成一个子 Fiber 的链表 。
-   `pendingProps`: 已传递给组件并等待处理的新 props 。
-   `memoizedProps`: 上一次渲染中使用的 props，通过与 `pendingProps` 比较来确定是否需要重新渲染 。
-   `memoizedState`: 上一次渲染中使用的 state。对于带有 Hooks 的函数组件，这是一个 Hooks 的链表。
-   `updateQueue`: 一个更新队列（来自 `setState`, `forceUpdate` 等），包含需要为此 Fiber 处理的更新 。
-   `alternate`: 一个至关重要的指针，指向该 Fiber 在另一棵树（当前树 vs. 工作中的树）中的对应副本。这是双缓冲和重用 Fiber 节点的关键 。
-   `flags` (或旧称 `effectTag`): 一个位掩码，指示在提交阶段需要为此 Fiber 执行的副作用（例如，Placement (插入), Update (更新), Deletion (删除)）。
-   `lanes`: 一个位掩码，表示此 Fiber 具有待处理工作的优先级集合 (lanes) 。
-   `childLanes`: 一个位掩码，表示此 Fiber 子节点中待处理工作的优先级 。

表：核心 Fiber 节点属性及其重要性

| 属性名称 (Property Name) | 描述/目的 (Description/Purpose)                                           | 在 Fiber 中的示例角色 (Example Role in Fiber)                                       |
| :----------------------- | :------------------------------------------------------------------------ | :---------------------------------------------------------------------------------- |
| `tag`                    | 定义 Fiber 的类型 (例如，函数组件、类组件、DOM 元素)                      | 决定 React 如何处理该 Fiber 节点，例如调用 `render` 方法或直接操作 DOM。            |
| `key`                    | 用于列表协调，帮助识别可重用的 Fiber 节点                                 | 在子节点列表 diffing 时，通过 `key` 匹配来最小化 DOM 操作。                         |
| `type`                   | 组件的构造函数 (类/函数) 或 DOM 元素的标签名 (字符串)                     | 标识 Fiber 对应的具体组件或元素类型。                                               |
| `stateNode`              | 指向组件实例、DOM 节点或 null                                             | 对于类组件，是其实例；对于 DOM 组件，是对应的 DOM 元素。                            |
| `return`                 | 指向父 Fiber 节点                                                         | 用于在完成子节点工作后返回到父节点，形成树的向上路径。                              |
| `child`                  | 指向第一个子 Fiber 节点                                                   | 用于从父节点开始向下遍历子树。                                                      |
| `sibling`                | 指向下一个兄弟 Fiber 节点                                                 | 将子节点组织成一个链表，允许遍历所有同级子节点。                                    |
| `pendingProps`           | 组件接收到的、尚未处理的新 props                                          | 在 `beginWork` 阶段用于与 `memoizedProps` 比较，以确定是否需要更新。                |
| `memoizedProps`          | 上一次渲染完成时使用的 props                                              | 作为 props 是否变化的基准。                                                         |
| `updateQueue`            | 存储待处理的状态更新和回调                                                | 管理由 `setState` 或 Hooks 产生的更新。                                             |
| `alternate`              | 指向 Fiber 在另一棵树中的副本 (`current` 指向 `workInProgress`，反之亦然) | 实现双缓冲机制，允许在不影响当前显示 UI 的情况下构建新树，并促进 Fiber 节点的重用。 |
| `flags` (`effectTag`)    | 位掩码，标记需要对该 Fiber 执行的副作用类型 (如插入、更新、删除)          | 在提交阶段，React 根据这些标记执行相应的 DOM 操作或调用生命周期方法。               |
| `lanes`                  | 位掩码，表示此 Fiber 节点上待处理工作的优先级集合                         | 用于调度器决定哪些工作应该被优先处理。                                              |
| `childLanes`             | 位掩码，表示此 Fiber 的子树中待处理工作的优先级集合                       | 帮助调度器快速判断子树中是否存在待处理工作，以及其最高优先级，用于优化遍历。        |

### Fiber 树

Fiber 节点通过 `child`、`sibling` 和 `return` 指针相互连接，形成一个 Fiber 树，该树镜像了组件树的结构 。这棵树是 React 用来保存组件信息和管理更新的数据结构 。与可以将虚拟 DOM (Virtual DOM) 视为 UI 的对象表示不同，Fiber 树是一个内部数据结构，代表了工作单元及其关系 。这种树结构（父、子、兄弟指针）支持了高效的工作处理和协调遍历 。

有资料指出："组件树中的每个元素都对应一个 Fiber 节点。这些节点连接在一起形成一个 Fiber 树，镜像了组件树的结构。" 。另一处将其描述为"React 用来跟踪 UI 组件的内部数据结构" 。通过这些指针，React 可以有效地遍历组件树。

### 工作中的 (`alternate`) 树

React Fiber 采用双缓冲策略，使用两棵树：`current` 树（当前屏幕上渲染的内容）和 `workInProgress` 树（在内存中构建的、反映即将发生的更新的新树）。当更新发生时，React 会基于 `current` 树和新的数据/元素来构建 `workInProgress` 树 。所有的工作（协调、计算变更）都在 `workInProgress` 树的 Fiber 上执行 。

```mermaid
graph LR;

subgraph After Commit
    direction LR;
    AC_PT[Previous Tree] --> AC_BWIP[Becomes WIP for next update];
    AC_CT[Current Tree] --> AC_UST[User sees this];
end

subgraph Before Commit
    direction LR;
    BC_CT[Current Tree] --> BC_UST[User sees this];
    BC_WIPT[Work in Progress Tree] --> BC_BB[Being built];
end
```

每个 Fiber 节点上的 `alternate` 属性将 `current` 树中的 Fiber 连接到其在 `workInProgress` 树中对应的 Fiber，反之亦然 。这使得 React 可以在组件未发生变化时重用 `current` 树中的节点，从而优化内存和性能。一旦 `workInProgress` 树完成并且所有变更都计算完毕，它将在提交阶段被"刷新"到屏幕上，此时它将成为新的 `current` 树 。

```mermaid
graph TD;
    A[currentFiber] -->|alternate| B[workInProgressFiber];
    B -->|alternate| A;
```

这种双缓冲机制确保了原子更新：只有当所有变更都准备就绪时，UI 才会一次性更新，从而防止用户看到部分更新的 UI 状态，并保证了一致性 。

Fiber 节点的 `alternate` 属性是 Fiber 几个核心优势的支点：通过允许在草稿树上工作实现增量渲染，通过重用节点提高内存效率，以及通过交换树实现原子更新。它不仅仅是差异比较的辅助工具，更是 Fiber 整个操作模型的结构性促成因素。具体来说，`alternate` 属性连接 `current` Fiber 和 `workInProgress` Fiber 。工作在 `workInProgress` 树上进行，而 `current` 树则显示给用户 ，这是增量/可中断渲染的基础。React 尽可能重用 `alternate` Fiber，减少对象创建和垃圾回收 (GC) 压力 ，这是一种直接的内存优化。从 `workInProgress` 到 `current` 的切换在提交阶段原子性地发生 ，确保了 UI 的一致性。因此，`alternate` 指针并非细节，而是支撑 Fiber 实现增量渲染、高效内存管理和原子性 DOM 更新能力的关键基础设施。

从 React 元素（每次渲染时重新创建）到持久化的 Fiber 节点（重用和更新）的转变，代表了在减少对象流失和垃圾回收开销方面的一项重大优化，尤其是在复杂且频繁更新的应用中。React 元素是普通对象，通常在每次 `render` 调用时重新创建 。相比之下，Fiber 节点不会在每次渲染时重新创建，而是通过 `alternate` 机制重用 。频繁创建和销毁对象（如旧系统中用于内部表示的元素）会导致垃圾回收活动增加，从而可能暂停 JavaScript 执行并影响性能。通过重用 Fiber 节点，React 减少了这种流失，带来了更稳定的性能和更少的 GC 开销。这是 Fiber 的一个关键但不太引人注目的性能优势。

Fiber 节点中显式的 `child`、`sibling` 和 `return` 指针形成的链表结构，是相对于例如基于数组的子节点而言的刻意设计选择。这种结构有助于更高效地增量遍历和修改树，因为 React 可以处理一个节点，然后决定接下来去哪里（子节点、兄弟节点或返回父节点），而无需在工作需要暂停或重新确定优先级时迭代整个子节点数组。Fiber 节点拥有 `child`、`sibling` 和 `return` 指针 ，这为子节点创建了一个链表结构 。Fiber 的工作循环一次处理一个工作单元（一个 Fiber），并且可以被中断 。链表结构使得暂停（记住当前节点）和恢复变得容易。遍历涉及遵循这些指针。如果子节点位于数组中，并且工作在数组中间暂停，管理"下一个"项目可能会稍微复杂一些，尤其是在重新确定优先级或进行插入/删除操作时。基于指针的系统直接支持"一次一个单元"的处理模型。因此，链表结构针对 Fiber 的增量和可中断遍历算法进行了优化。

## Fiber 协调生命周期

### 概述：增量与可中断处理

协调 (Reconciliation) 是比较两棵树以确定 DOM 中哪些部分需要更改的过程 。Fiber 重新实现了这个过程 。与 Stack Reconciler 的同步方法不同，Fiber 的协调被设计为增量和可中断的 。工作被分解为更小的单元 (Fiber)，允许 React 暂停、恢复和优先处理任务 。

生命周期大致分为两个主要阶段：渲染/协调阶段 (Render/Reconciliation Phase) 和提交阶段 (Commit Phase) 。一份资料介绍了"阶段：渲染阶段……提交阶段。" 。另一处则指出 Fiber 的目标是"增量渲染：能够将渲染工作分解成小块。" 。这种两阶段过程以及 Fiber 协调的关键特性，使其区别于以往。

### 阶段一：渲染/协调阶段 (异步且可中断)

此阶段负责创建/更新 Fiber 树（即 `workInProgress` 树），并计算需要对 DOM 进行的更改（称为"effects"或副作用）。它涉及调用 `render` 方法（或函数组件）以获取 React 元素，将它们与先前的 Fiber 进行比较，并确定发生了什么变化 。

至关重要的是，此阶段不涉及任何对 DOM 的直接操作。所有更改都被计算出来，并作为"effects"在 Fiber 节点上排队 。由于没有实际的 DOM 更改发生，因此如果出现更高优先级的更新，此阶段可以安全地暂停、恢复甚至中止 。React 可以将控制权交还给浏览器以处理其他任务（如用户输入或动画）。

某些"遗留"的生命周期方法（现在通常带有 `UNSAFE_` 前缀），如 `componentWillMount`、`componentWillReceiveProps`、`shouldComponentUpdate`、`componentWillUpdate`，以及 `getDerivedStateFromProps` 和 `render` 本身，都在此阶段调用 。此阶段的异步性和可中断性是其中一些方法如果包含副作用则变得"不安全"的原因。

React 在一个"工作循环" (work loop) 中遍历 Fiber 树（从根节点或更新的组件开始）。

```mermaid
graph TD
    A[Start Work Loop] --> B{Time Remaining?};
    B -- Yes --> C[Perform Unit of Work];
    B -- No --> E[Yield to Browser];
    C --> D{More Work?};
    D -- Yes --> B;
    D -- No --> G[Complete Work];
    E --> F[Request Callback];
    F --> A;
```

-   `beginWork`: 处理一个 Fiber，确定其子节点，并对它们进行 diff 。这是遍历的"自上而下"部分。
-   `completeWork`: 在处理完一个节点及其所有子节点后，此函数"完成"该 Fiber 的工作，创建 DOM 实例（但对于宿主组件尚不附加它们），并从其子节点向上收集 effects 。这是遍历的"向上返回"部分。

```mermaid
graph TD;
    A[Root] --> B[beginWork];
    B --> C{Has Child?};
    C -- Yes --> D[Process Child];
    D --> B;
    C -- No --> E[completeWork];
    E --> F{Has Sibling?};
    F -- Yes --> G[Process Sibling];
    G --> B;
    F -- No --> H{At Root?};
    H -- Yes --> I[Finish];
    H -- No --> J[Return to Parent];
    J --> E;
```

总结，在这个阶段：

-   遍历 Fiber 树
-   调用组件函数和类渲染方法
-   计算变更
-   此阶段可以被中断、暂停和恢复

### 阶段二：提交阶段 (同步且不可中断)

一旦渲染阶段完成，并且 `workInProgress` 树已标记了所有必要的 effects，React 便进入提交阶段 。此阶段将计算出的更改（effects）应用于实际的 DOM。这包括插入、更新和删除 DOM 节点，更新 refs 等 。

此阶段始终是同步执行的，并且不能被中断 。这对于确保 DOM 的一致性以及防止出现部分更新的、损坏的 UI 至关重要。用户可见的生命周期方法，如 `componentDidMount`、`componentDidUpdate` 和 `componentWillUnmount`，在此阶段被调用 。`getSnapshotBeforeUpdate` 也在进行 DOM 修改之前被调用。此阶段之后，`workInProgress` 树成为 `current` 树 。

将协调分为可中断的渲染阶段和同步的提交阶段，是使 React 能够在不牺牲 UI 一致性的情况下实现并发的架构基石。这种两阶段设计是解决 Stack Reconciler 主线程阻塞问题的直接方案。Stack Reconciler 是同步的，会导致阻塞 。Fiber 的渲染阶段计算更改但不触及 DOM，使其可中断 ，这允许为高优先级任务让步。Fiber 的提交阶段一次性、同步地应用所有 DOM 更改 ，确保用户永远不会看到部分更新或不一致的 UI。这种划分直接解决了核心问题：如何在不阻塞的情况下执行可能长时间运行的 UI 计算，同时仍能原子性地应用更新。渲染阶段处理前者，提交阶段处理后者。因此，这种两阶段提交不仅仅是一个实现细节，而是实现 Fiber 响应性和并发性主要目标的基础机制。

某些遗留生命周期方法（例如 `componentWillMount`、`componentWillUpdate`）的"不安全性"直接源于渲染阶段的可中断性。如果这些方法包含副作用（如 DOM 操作或没有清理的异步调用），那么如果渲染阶段被暂停并恢复，或被中止，这些副作用可能会被多次触发或不一致地触发。渲染阶段（其中调用诸如 `UNSAFE_componentWillUpdate` 之类的方法）是可中断的 。如果 `componentWillUpdate` 执行了直接的 DOM 操作，并且渲染被暂停然后中止（例如，由于更高优先级的更新），那么该 DOM 操作已经发生，但可能与最终提交的状态不对应，从而导致不一致。类似地，如果它启动了一个异步调用，该调用可能会在渲染被中止后解析，从而导致尝试在未挂载或不正确的组件实例上调用 `setState`。这就是为什么 Fiber 鼓励副作用主要放在 `componentDidMount` 和 `componentDidUpdate`（提交阶段）中，或者在 `useEffect` 中通过清理来仔细管理。因此，"unsafe"前缀是 Fiber 异步、可中断渲染阶段的直接后果和标志。

渲染阶段中的 `beginWork` 和 `completeWork` 函数实现了对 Fiber 树的深度优先遍历。`beginWork` 向下进行，处理一个节点及其子节点。`completeWork` 则向上返回，在子节点完成后完成对一个节点的工作。这种系统性的遍历是构建 `workInProgress` 树和收集 effects 的方式。渲染阶段涉及遍历 Fiber 树 。`beginWork` 处理一个节点然后移动到其子节点 ，这类似于先序遍历中的"访问"步骤。`completeWork` 在一个节点及其所有后代被处理后调用 ，这类似于后序遍历中"访问子节点后的操作"。这种向下 (`beginWork`) 然后向上 (`completeWork`) 的模式有效地执行了深度优先遍历，允许 React 系统地构建 `workInProgress` 树并向上冒泡 effects。这种结构化遍历对于增量处理树并确保在提交阶段之前完成所有必要的计算至关重要。

总结就是，在这个阶段：

-   同步且不可中断
-   将所有更改应用到 DOM
-   运行生命周期方法和副作用

## Fiber 中的高级调度与优先级

### 协作式调度：响应性的基础

Fiber 的调度器与浏览器的主线程协作运行 。React 将工作分解为小单元，在处理一个或几个单元后，可以将控制权交还给浏览器 。这允许浏览器处理其他高优先级的任务，如用户输入、动画或绘制，从而防止 UI 冻结。

让步的启发式方法通常是基于时间的（例如，如果工作正在进行，则每 5ms 让步一次），以确保主线程不会被长时间阻塞 。`shouldYield` 函数检查 React 是否应该暂停 。这不是抢占式调度（操作系统强制中断）；JavaScript 是单线程的，React 是自愿让步的 。一份资料提及"协作式调度方式" 。另一处解释道："React 在完成一个工作单元后自愿将控制权交还给浏览器。" 。还有资料详细说明了 5ms 的启发式方法："我们当前的启发式方法是每 5ms 将执行权交还给主线程。" 。这解释了使 Fiber 能够非阻塞的基本调度策略。

### 调度机制的演进：从 `requestIdleCallback` 到 Scheduler 包

最初，React Fiber 探索使用 `requestIdleCallback` 在浏览器空闲时期调度低优先级工作 。

**`requestIdleCallback` 的局限性**:

-   不可预测：如果浏览器持续繁忙，它可能永远不会触发 。
-   浏览器支持不一致且可能被降级（例如 Safari）。
-   `timeRemaining()` 可能太短或对复杂工作不可靠，上限为 50ms，但通常更少 。

**转向 `MessageChannel`**: 为了克服这些问题，React 的内部调度器（通常称为 "scheduler" 包）采用了 `MessageChannel` 来实现更可靠的任务调度 。`postMessage`（由 `MessageChannel` 使用）调度一个宏任务 (macrotask)，确保回调在事件循环的未来某个轮次中运行，提供了比 `requestIdleCallback` 更可预测的执行。Scheduler 包提供了不同的优先级（Immediate, UserBlocking, Normal, Low, Idle）并管理一个任务队列 。

一份资料详细说明了这一转变："React 最初尝试使用 requestIdleCallback()… 但它有一个大问题：不可预测……MessageChannelAPI() 则像是：'嘿，浏览器，在下一个周期尽快调度我。'（可靠）" 。其他资料也强调了这一过渡以及 `MessageChannel` 的使用 。此小节追溯了 React 调度机制的演变，解释了从 `requestIdleCallback` 转向更健壮内部解决方案的理由。

表：React Lane 优先级概览 (示意)

| Lane 类别/名称 (Lane Category/Name) | 典型用例/触发器 (Typical Use Cases/Triggers)       | 相对优先级 (Relative Priority) | 可中断性 (Interruptibility)    |
| :---------------------------------- | :------------------------------------------------- | :----------------------------- | :----------------------------- |
| `SyncLane`                          | 同步更新，如受控输入、`ReactDOM.flushSync`         | 最高 (Highest)                 | 不可中断 (Non-interruptible)   |
| `InputContinuousLane`               | 连续的用户输入，如拖拽、鼠标移动 (`mouseEnter` 等) | 高 (High)                      | 可中断 (Interruptible by Sync) |
| `DefaultLane`                       | 大多数 `setState` 更新、数据获取后的更新           | 中 (Medium)                    | 可中断 (Interruptible)         |
| `TransitionLane`(s)                 | `useTransition` 包裹的更新，用于非紧急 UI 切换     | 低 (Low)                       | 可中断 (Interruptible)         |
| `RetryLane`                         | 用于 Suspense 重试的 lane (概念上)                 | 中/低 (Medium/Low)             | 可中断 (Interruptible)         |
| `IdleLane`                          | 非常低优先级的任务，如离屏内容渲染、分析           | 最低 (Lowest)                  | 可中断 (Interruptible)         |

Lanes 模型是一个高度复杂的非线性优先级系统，它允许 React 管理具有不同且可能相互作用的需求（CPU 密集型、IO 密集型、离散事件、过渡）的并发更新。其位掩码特性使得在整个 Fiber 树中能够高效地检查和传播优先级，这对于在没有过多开销的情况下做出细粒度的调度决策至关重要。简单的数字优先级在处理复杂的并发性时存在局限性（例如，如何表示一个 Fiber 上多个不同类型的待处理更新）。Lanes 使用位掩码，允许单个字段（`fiber.lanes`、`root.pendingLanes`）表示一组活动的优先级 。位运算对于检查是否包含某个优先级、合并优先级或查找最高优先级 lane 来说，计算成本很低 。这使得 `childLanes` 可以作为子树中所有优先级的聚合，从而能够快速跳过没有相关工作的子树 。例如，为多个并发过渡分配不同的 lanes，可以使它们在某种程度上独立处理，防止一个长时间的过渡阻塞其他过渡 。因此，Lanes 模型是一项核心创新，为 React 的并发调度器提供了必要的粒度和效率，以有效地处理各种更新。

从 `requestIdleCallback` 到 `MessageChannel` 的演进，用于调度器的主循环，反映了一个关键的认知：对于 UI 渲染而言，可预测性以及在合理时间范围内的保证执行，比等待真正的浏览器"空闲"时期更为重要，后者可能并不可靠。`MessageChannel` 确保 React 的调度器获得一致的事件循环时间片。`requestIdleCallback` 设计用于可以在浏览器真正空闲时运行的低优先级任务 。然而，UI 更新，即使是较低优先级的更新，通常也需要在用户可感知的时间内完成，以避免 UI 陈旧。如果浏览器繁忙，依赖真正的空闲时间可能会导致不可接受的延迟 。`MessageChannel` 调度一个宏任务，这是事件循环处理模型的标准部分 。这保证了调度器的回调将在后续的事件循环迭代中运行。这为 React 的调度器提供了一个更可预测的"心跳"，使其能够定期在渲染工作上取得进展，即使浏览器并非严格"空闲"。这种转变表明了一种权衡：牺牲完美的"仅空闲时间"执行，以换取更可预测和及时的调度渲染工作执行，这对于 UI 响应性至关重要。

React 调度器中的饥饿预防不仅仅是最终运行旧任务，还关乎智能地交错工作。例如，如果一个高优先级任务是 IO 密集型的 (Suspense)，React 可以切换到较低优先级的 CPU 密集型任务，从而在多个方面取得进展，并提高整体吞吐量和感知性能。一个简单的优先级调度器可能会让一个高优先级任务阻塞所有较低优先级的任务，即使该高优先级任务正在等待 IO 。当一个高优先级更新挂起（IO 密集型）时，React 的调度器可以执行来自其他较低优先级 lanes 的工作 。当高优先级任务的 IO 完成时，React 可以中断较低优先级的工作并恢复高优先级任务。这比简单的过期时间更为细致；它是一种在等待外部操作时有效利用 CPU 资源的积极策略，从而防止"阻塞性"饥饿并提高整体系统响应性。

### React Scheduler 内部机制：任务队列、`shouldYield` 及事件循环集成 (例如 `MessageChannel`)

React 使用的外部 `scheduler` 包维护其自身的任务队列，通常是用于待处理任务的优先级队列（最小堆），按优先级和过期时间排序 。React 使用不同的工作循环：`workLoopSync` 同步处理任务（针对 `SyncLane`），而 `workLoopConcurrent` 用于可中断的工作，并周期性调用 `shouldYield` 。`shouldYield()` 函数决定 React 是否应该暂停当前的渲染工作并将控制权交还给主线程，通常检查是否已超过某个时间片（例如 5ms）。

**事件循环与 `MessageChannel` 的集成**： 当调度器有任务要运行时，它会向 `MessageChannel` 发送一条消息。该通道的 `onmessage` 处理程序随后会清空调度器任务队列中的工作 。使用 `MessageChannel`（它会排队一个宏任务）确保调度器的工作在事件循环的后续轮次中得到处理，允许浏览器处理任何中间的微任务或渲染更新。这提供了比 `requestIdleCallback` 更可靠的调度，并更好地与浏览器的事件循环时序集成 。同步任务可能使用微任务队列（例如，通过 `Promise.resolve().then()`）以便在当前事件循环 tick 内更即时地执行，或者直接被刷新 。这些资料讨论了 `workLoopConcurrent`、`workLoopSync` 和 `shouldYield` ，并解释了使用 `MessageChannel` 调度宏任务 。

## 面试

> **请谈谈 Fiber（回答由 Gemini 生成）**
> 好的，面试官您好。关于 React Fiber，我理解它并不仅仅是一个具体的功能或者 API，而是 React 核心算法的一次重写，是 React 并发模式（Concurrent Mode）的基础。
>
> 在我看来，理解 Fiber 需要从以下几个方面来看：
>
> **1. 为什么需要 Fiber？**
>
> 在 Fiber 出现之前，React 的协调（Reconciliation）过程是同步的、递归的。这意味着一旦开始更新，React 会一直占用主线程，直到整棵 Virtual DOM 树比对完成。如果组件树比较庞大，或者更新逻辑比较复杂，这个过程可能会花费较长时间，导致页面卡顿，影响用户体验，尤其是对于动画、手势等对流畅性要求高的场景。
>
> Fiber 的出现就是为了解决这个问题。它的核心目标是实现**可中断和可恢复的更新**，从而让 React 能够更好地控制主线程，将渲染工作拆分成更小的单元，分散到多个帧中执行，避免长时间占用主线程。
>
> **2. Fiber 的核心机制是什么？**
>
> 为了实现可中断和可恢复，Fiber 引入了几个核心概念和机制：
>
> -   **Fiber 节点 (Fiber Node):** 这是 Fiber 架构的核心数据结构。它不再是之前 Virtual DOM 树中的一个简单对象，而是一个包含了更多信息的 JavaScript 对象。每个 Fiber 节点对应一个 React 元素（可以是一个组件实例，也可以是一个 DOM 节点）。它内部维护了诸如 `type` (组件类型)、`key`、`child` (第一个子节点)、`sibling` (下一个兄弟节点)、`return` (父节点) 这样的指针，形成了一个链表树结构。更重要的是，它还保存了该工作单元的状态信息，比如 `pendingProps`、`memoizedProps`、`effectTag` (标记副作用类型) 等。
> -   **链表结构:** Fiber 节点之间通过 `child`、`sibling`、`return` 指针连接，构成了一个基于链表的树形结构。这种结构使得遍历和操作更加灵活，方便了中断和恢复。
> -   **工作单元 (Work Unit):** Fiber 将大的更新任务拆分成一个个小的工作单元。每个 Fiber 节点都可以看作是一个工作单元。React 会按照一定的调度策略，在浏览器的空闲时间内执行这些工作单元。
> -   **两个阶段的协调 (Two-Phase Reconciliation):**
>     -   **渲染阶段 (Render Phase) / 协调阶段 (Reconciliation Phase):** 这个阶段是**可中断的**。React 会遍历 Fiber 树，找出需要进行的更改（比如组件的创建、更新、删除）。这个阶段可以被更高优先级的任务打断，比如用户输入。React 会记住已经完成的工作，并在稍后恢复。这个阶段的主要工作是生成一个"工作进行中"的树（work-in-progress tree），也叫 `alternate` 树。这个阶段会执行组件的 `render` 方法（或者函数组件本身），进行 `diff` 算法，但**不会执行实际的 DOM 操作**，也不会触发生命周期函数中和 DOM 相关的部分（比如 `componentDidMount`）。
>     -   **提交阶段 (Commit Phase):** 这个阶段是**同步的、不可中断的**。一旦进入提交阶段，React 就会将渲染阶段计算出来的所有变更一次性应用到真实的 DOM 上。这个阶段会执行 DOM 操作，触发生命周期函数（如 `componentDidMount`, `componentDidUpdate`, `componentWillUnmount`）和 Hooks（如 `useEffect` 的清理和执行函数，`useLayoutEffect`）。因为是同步且不可中断的，所以能保证 DOM 的一致性。
> 
> **3. Fiber 带来了哪些好处？**
>
> -   **提升了应用的响应速度和流畅性:** 通过将渲染任务拆分成小块，并在浏览器空闲时执行，避免了长时间占用主线程，使得应用能够更快地响应用户输入和动画等高优先级任务。
> -   **支持并发模式 (Concurrent Mode):** Fiber 是并发模式的基础。并发模式允许 React 同时处理多个任务，并根据任务的优先级进行调度。这意味着 React 可以暂停一个低优先级的渲染任务，去处理一个高优先级的用户输入事件，然后再回来继续之前的渲染。
> -   **更好的错误边界处理:** Fiber 改进了错误边界的处理方式，使得错误捕获更加精确和稳定。
> -   **支持新的特性:** 像 Suspense 这样的特性，允许我们在数据加载时声明式地展示 loading 状态，也是基于 Fiber 架构实现的。
> 
> **4. 作为一名前端工程师，我对 Fiber 的理解如何应用到实际工作中？**
>
> 虽然 Fiber 的内部实现对我们日常的组件开发来说是相对透明的，但理解它的原理有助于我们写出更高性能的 React 应用：
>
> -   **合理划分组件:** 将应用拆分成更小的、独立的组件，有助于 Fiber 更有效地进行工作单元的拆分和调度。
> -   **理解 `key` 的重要性:** `key` 在列表渲染中对于 Fiber 的 `diff` 算法至关重要，它能帮助 React 更准确地识别节点的移动、删除和新增，从而减少不必要的渲染。
> -   **关注性能优化:** 虽然 Fiber 致力于提升性能，但我们仍然需要关注组件的 `render` 性能，避免不必要的重复渲染。可以使用 `React.memo`、`shouldComponentUpdate`（类组件）或者 `useMemo`、`useCallback` (函数组件) 等工具进行优化。
> -   **为并发模式做准备:** 随着并发模式逐渐稳定并成为主流，理解 Fiber 的工作方式能帮助我们更好地利用并发模式提供的新特性，比如 `startTransition`，来进一步优化用户体验，区分紧急更新和过渡更新。
> -   **调试性能问题:** 理解 Fiber 的两个阶段，有助于我们在使用 React DevTools 等工具分析性能瓶颈时，能更清楚地知道问题可能出在哪个阶段。
> 
> 总的来说，Fiber 是 React 发展史上的一个重要里程碑。它通过引入新的数据结构和调度策略，从根本上改变了 React 的协调方式，为实现更流畅、更具响应性的用户界面奠定了坚实的基础。虽然它的实现细节非常复杂，但理解其核心思想和带来的好处，对于我们前端工程师来说是非常有价值的。
>
> 以上就是我对 Fiber 的一些理解，希望能解答您的问题。
