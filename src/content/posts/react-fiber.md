---
author: Marshall
pubDatetime: 2026-04-12T13:26:51Z
title: "React Fiber"
slug: react-fiber
featured: false
draft: false
tags:
  - React
description: "Fiber 把组件树变成可暂停的链表工作单元：render 阶段可中断地算变更，commit 阶段同步落 DOM，优先级靠 lanes 和 Scheduler 决定先算谁。"
---

页面上有一棵很大的组件树，用户敲一个字触发更新，输入框却卡了半秒才显示字符。React 15 的 Stack Reconciler 就是这样：更新一旦开始，递归遍历整棵树直到算完，中间不能停，主线程被占满，输入、动画、滚动全排在后面等。树越大卡得越明显，而且所有更新不分轻重，后台数据刷新和用户输入同等对待。

React 16 引入 Fiber 重写了协调算法，目标就四条：工作能暂停、中止、恢复；更新能分优先级；算过的工作能复用；不需要的任务能取消。并发渲染和 Suspense 都建在这套机制上。

## Fiber 节点：虚拟栈帧

Fiber 既是数据结构也是架构。组件树里每个元素对应一个 Fiber 节点，但节点不像 React element 那样每次渲染重新创建，而是复用和更新。可以把 Fiber 理解成虚拟栈帧：原生调用栈一旦开始执行就停不下来，Fiber 把栈帧搬进内存变成普通对象，执行到哪、暂停在哪都由 React 自己控制。

节点上关键字段分几组。身份组：`tag` 标类型（FunctionComponent、ClassComponent、HostComponent、HostRoot），`type` 是组件函数、类或 DOM 标签名，`key` 用于列表 diff 时匹配复用，`stateNode` 指向类组件实例或 DOM 节点。

结构组是三个指针：`child` 指向第一个子节点，`sibling` 指向下一个兄弟，`return` 指回父节点。子节点不用数组存，用链表串。原因和可中断直接相关：处理完一个节点，下一步去子节点、兄弟还是父节点，顺着指针走就行；暂停时记住当前节点，恢复时接着走，不用维护数组下标和递归栈。

数据组：`pendingProps` 是新传入待处理的 props，`memoizedProps` 是上次渲染用的，两者比较决定要不要更新；`memoizedState` 存上次的 state，函数组件里它就是 hooks 链表的头；`updateQueue` 排着 setState 产生的更新。

调度组：`flags` 是位掩码，标记 commit 阶段要对这个节点做什么（Placement 插入、Update 更新、Deletion 删除）；`lanes` 标记这个节点上有待处理工作的优先级，`childLanes` 标记子树里最高优先级的待处理工作，调度时扫一眼就知道这棵子树值不值得进。

最后一个是 `alternate`，指向这个节点在另一棵树里的对应副本，下面单独说。

## 双缓冲：current 和 workInProgress

React 同时维护两棵 Fiber 树。`current` 是屏幕上正在显示的，`workInProgress` 是内存里正在构建的下一次结果。更新发生时，基于 current 和新数据构建 workInProgress，所有计算都在草稿树上做，current 不受影响。算完进入 commit，workInProgress 一次性切换成新的 current，界面原子更新，用户不会看到算一半的中间状态。

`alternate` 把两棵树里对应的节点互相连起来。节点没变化时直接复用 alternate，减少对象创建和 GC 压力；高优先级更新插进来时，正在算的低优先级 workInProgress 可以整棵丢弃，current 毫发无损，之后再基于 current 重新算。这就是「取消不再需要的任务」能成立的原因：草稿扔掉没有副作用。

## 两个阶段：render 可中断，commit 不可中断

一次更新分两个阶段，性质完全相反。

render 阶段（也叫协调阶段）负责遍历 Fiber 树、调用组件函数、算出变更并标记到 `flags` 上。这个阶段不碰 DOM，所以可以暂停、恢复、甚至中止重来。工作循环大致是：

```js
while (nextUnitOfWork && !shouldYield()) {
  nextUnitOfWork = performUnitOfWork(nextUnitOfWork);
}
```

每处理一个 Fiber 检查一次时间片用完没有，用完就把控制权还给浏览器，等下一个空闲时段再继续。遍历分两个方向：`beginWork` 自上而下处理节点、diff 子节点；子节点都处理完后 `completeWork` 自下而上收尾，对宿主组件创建 DOM 实例但不挂载，把子树的 flags 汇总上来。

因为 render 阶段可能被打断重跑，组件函数和 render 方法可能执行多次，中间结果还可能被丢弃。这正是 `componentWillMount`、`componentWillReceiveProps`、`componentWillUpdate` 被标上 UNSAFE 前缀的原因：在这些方法里写副作用，副作用可能执行多次或者执行了却对应不上最终界面。render 里保持纯计算，副作用放 commit 之后，这条纪律就是从 Fiber 的可中断性来的。开发模式 StrictMode 双重调用组件函数，也是为了提前暴露不纯的 render。

commit 阶段把算好的变更落到 DOM：插入、更新、删除节点，更新 ref，调用 `componentDidMount`、`componentDidUpdate`、`componentWillUnmount`，`getSnapshotBeforeUpdate` 在 DOM 修改前调用。这个阶段同步执行、不可中断，因为 DOM 改到一半停下来，界面就是损坏的。commit 结束，workInProgress 成为 current。

再来看看两个阶段的时间占比。假设一棵树 render 要算 50ms，commit 落 DOM 要 5ms。旧架构 50ms 一口气占满主线程，约等于掉 3 帧；Fiber 把 50ms 切成小片塞进帧间空隙，输入响应优先，代价是结果出来得晚一点。commit 的 5ms 躲不掉，DOM 操作本身重时照样卡，这也是长列表该上虚拟滚动而不是指望 Fiber 的原因。

## 调度：lanes 和 Scheduler

优先级用 lanes 表示，一个位掩码，每一位是一条「车道」。用户输入这类离散事件优先级最高，连续事件如滚动次之，`startTransition` 包裹的更新是低优先级，空闲任务最低。更新产生时被分配 lane，沿 `return` 指针向上标记到根，React 就知道根上有哪几条 lane 的工作待处理，每次挑最高优先级的先算。

低优先级工作算到一半，高优先级更新进来，当前 workInProgress 被丢弃，先算高优先级的，算完再重算低优先级的。但是低优先级任务不能永远被饿死，React 有过期机制，任务等太久会被提升为同步执行，防止界面一直不更新。

时间片管理靠 Scheduler 包。早期方案用过 `requestIdleCallback`，但是它触发时机不稳定、兼容性也差，后来换成用 MessageChannel 模拟宏任务调度，自己算时间片：默认一帧里留约 5ms 给 React 工作，`shouldYield()` 检查是否超时，超时就让出。任务队列按过期时间排序，过期时间由优先级决定，优先级越高过期越早。

对业务代码来说，调度机制暴露出来的 API 主要就是 `startTransition` 和 `useDeferredValue`：把不紧急的更新标成低优先级，输入框打字保持跟手，列表过滤这种重计算在后面慢慢算。反过来，所有更新都当紧急处理，Fiber 的调度能力就用不上，卡顿还是卡顿。

## 坑和边界

Fiber 不是性能银弹。render 阶段可中断解决的是「算得久导致无响应」，解决不了「算得太多」。组件每次更新都全树重算，该用 memo、拆分状态、虚拟列表还是得用，Fiber 只是让卡顿从冻住变成延迟。

commit 阶段不可中断，DOM 节点成千上万时这一步本身就长。一次插入 5000 个节点，commit 占主线程的时间躲不掉，分批插入或者虚拟滚动才是解法。

还有一个认知坑：并发模式下 render 可能执行多次、也可能被丢弃，依赖「render 只跑一次」的代码都会出问题，比如在组件函数里直接发请求、写外部变量、读当前时间生成 key。这类写法在旧架构下没事，迁到并发模式就变成偶发 bug，而且很难复现。

适用边界收一下：理解 Fiber 的价值在于解释现象，输入为什么不卡了、transition 为什么能让界面先响应、render 为什么必须纯。日常写业务不需要碰 lanes 和 alternate，碰到性能问题先量是 render 算得久还是 commit 落得重，两个阶段的解法完全不同。
