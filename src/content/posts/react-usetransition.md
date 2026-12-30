---
author: Marshall
pubDatetime: 2026-04-12T13:27:38Z
title: "useTransition"
slug: react-usetransition
featured: false
draft: false
tags:
  - React
description: "useTransition 是一个 React Hook，可以在不阻塞用户界面的情况下更新状态。"
---

## useTransition()

useTransition 是一个 React Hook，可以在不阻塞用户界面的情况下更新状态。

在 React 中，当组件的状态或属性发生变化时，组件将重新渲染。然而，在某些情况下，您可能想要在两个不同状态之间创建平滑的过渡效果。这就是 `useTransition` 发挥作用的地方。

在组件的顶层调用 useTransition，将某些状态更新标记为转换。

```TypeScript
// useTransition 不接受任何参数。
// 返回一个数组
// isPending 布尔值：表示是否有过渡状态正在进行中。
// startTransition 函数：可以用来封装可能导致过渡状态的函数。
const [isPending, startTransition] = useTransition();
```

## startTransition()

以用来封装可能导致过渡状态的函数。

接受一个回调函数作为参数，并没有返回值。这个回调函数通常会执行引起组件重新渲染的状态更新。

```TypeScript
function TabContainer() {
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState('about');

  function selectTab(nextTab) {
    startTransition(() => {
      setTab(nextTab);
    });
  }
  // …
}
```

-   `useTransition` 是一个 Hook，因此它只能在组件或自定义 Hook 内部被调用。如果你需要在其他地方启动过渡（例如，从数据库中），请改为调用独立的 `startTransition`。
-   只有当你可以访问该状态的 `set` 函数时，才能将更新包装为过渡。如果你想根据某个 prop 或自定义 Hook 值启动过渡，请尝试使用 `useDeferredValue`。
-   你传递给 `startTransition` 的函数必须是同步的。React 会立即执行此函数，并将在执行过程中发生的所有状态更新标记为过渡。如果你稍后尝试执行更多的状态更新（例如，在超时中），它们将不会被标记为过渡。
-   被标记为过渡的状态更新会被其他状态更新中断。例如，如果你在过渡中更新图表组件，但在图表重新渲染过程中开始输入文本，React 将在处理输入更新后重新开始图表组件的渲染工作。
-   过渡更新不能用于控制文本输入。
-   如果有多个进行中的过渡，React 目前会将它们一起批处理。这是一个局限性，未来的版本可能会移除。

## 示例

暂时无法在飞书文档外展示此内容

## 原理

要使用 useTransition，需要在 concurentMode 下才能使用，因此需要从 concurentMode 开始理解。

先看一个例子 [concurrent](https://codesandbox.io/s/koyz664q35)

### Concurrent

#### 什么是 Concurrent React?

并发本身并不是一个功能。它是一种新的幕后机制，使 React 能够同时准备多个版本的用户界面。您可以将并发视为一种实现细节 —— 它有价值是因为它解锁了某些功能。React 在其内部实现中使用了复杂的技术，如优先级队列和多重缓冲。但是您不会在我们的公共 API 中看到这些概念。

Concurrent React 的一个关键特性是渲染可中断。当你首次升级到 React 18 之前，没有添加任何并发特性时，更新的渲染方式与 React 先前版本中的一样 —— 在单一、不中断的同步事务中渲染。使用同步渲染，一旦更新开始渲染，直到用户可以在屏幕上看到结果之前，什么都不能中断它。

在并发渲染中，情况并不总是如此。React 可能会开始渲染一个更新，然后在中途暂停，然后稍后继续。它甚至可能完全放弃正在进行中的渲染。React 保证即使渲染被中断，UI 也会保持一致。为此，它等待直到整个树都已评估后才执行 DOM 变更。借助这个能力，React 可以在后台准备新的屏幕而不会阻塞主线程。这意味着即使在执行大规模渲染任务的中途，UI 也可以立即响应用户输入，从而创建出流畅的用户体验。

另一个例子是可重用状态。并发 React 可以将 UI 的部分从屏幕上移除，然后在稍后添加回来，同时重用先前的状态。例如，当用户切换离开一个屏幕然后又返回时，React 应该能够以与之前相同的状态恢复先前的屏幕。在即将发布的小版本中，我们计划添加一个名为 `<Offscreen>` 的新组件，它实现了这种模式。同样地，你将能够使用 Offscreen 在后台准备新的 UI，以便在用户显示它之前就已经准备好。

从技术上讲，并发渲染是一个破坏性的变化。因为并发渲染是可中断的，当启用它时，组件的行为会稍微有所不同。

所以 React 总体的升级策略是使你的应用程序在 React 18 上运行，同时不破坏现有的代码。然后，可以逐渐按自己的节奏开始添加并发特性。你可以使用 `<StrictMode>` 来帮助在开发过程中发现与并发相关的错误。Strict Mode 不会影响生产行为，但在开发过程中，它会记录额外的警告，并对预期是幂等的函数进行双重调用。它不会捕获所有问题，但在防止最常见的错误类型方面非常有效。

升级到 React 18 后，你将能够立即开始使用并发特性。例如，你可以使用 startTransition 在不阻塞用户输入的情况下在屏幕之间进行导航。或者使用 useDeferredValue 来限制昂贵的重新渲染。

### 源码分析 (后续补上）

```TypeScript
function mountTransition(): [
  boolean,
  (callback: () => void, options?: StartTransitionOptions) => void,
] {
  const stateHook = mountStateImpl((false: Thenable<boolean> | boolean));
  // The `start` method never changes.
  const start = startTransition.bind(
    null,
    currentlyRenderingFiber,
    stateHook.queue,
    true,
    false,
  );
  const hook = mountWorkInProgressHook();
  hook.memoizedState = start;
  return [false, start];
}

function startTransition<S>(
  fiber: Fiber,
  queue: UpdateQueue<S | Thenable<S>, BasicStateAction<S | Thenable<S>>>,
  pendingState: S,
  finishedState: S,
  callback: () => mixed,
  options?: StartTransitionOptions,
): void {

  // 获取并保存了当前的更新优先级，并将其设置为更高的优先级。
  const previousPriority = getCurrentUpdatePriority();
  setCurrentUpdatePriority(
    higherEventPriority(previousPriority, ContinuousEventPriority),
  );

  // 保存了当前的转换状态
  const prevTransition = ReactCurrentBatchConfig.transition;

  // 判断是否启用异步操作（通过 enableAsyncActions 变量）。
  // 如果启用了，则使用一个乐观的更新。否则，它会直接设置状态。
  if (enableAsyncActions) {
    dispatchOptimisticSetState(fiber, false, queue, pendingState);
  } else {
    ReactCurrentBatchConfig.transition = null;
    dispatchSetState(fiber, queue, pendingState);
  }
  // 设置一个新的Transition
  const currentTransition = (ReactCurrentBatchConfig.transition =
    ({}: BatchConfigTransition));

  //如果启用了Transition追踪（通过 enableTransitionTracing），它会从 options 中提取转换的名称和开始时间。
  if (enableTransitionTracing) {
    if (options !== undefined && options.name !== undefined) {
      ReactCurrentBatchConfig.transition.name = options.name;
      ReactCurrentBatchConfig.transition.startTime = now();
    }
  }

  try {
    if (enableAsyncActions) {
      const returnValue = callback();

      // 如果启用异步操作，它会执行回调并检查返回值是否是一个 thenable。
      if (
        returnValue !== null &&
        typeof returnValue === 'object' &&
        typeof returnValue.then === 'function'
      ) {
        // 如果是 thenable，它会请求一个异步操作上下文。
        const thenable = ((returnValue: any): Thenable<mixed>);
        const entangledResult = requestAsyncActionContext(
          thenable,
          finishedState,
        );
        dispatchSetState(fiber, queue, entangledResult);
      } else {
        // 否则，它会请求一个同步操作上下文
        const entangledResult = requestSyncActionContext(
          returnValue,
          finishedState,
        );
        dispatchSetState(fiber, queue, entangledResult);
      }
    } else {
      // 如果没有启用异步操作，它会直接设置状态并执行回调。
      dispatchSetState(fiber, queue, finishedState);
      callback();
    }
  } catch (error) {
    if (enableAsyncActions) {
      // This is a trick to get the `useTransition` hook to rethrow the error.
      // When it unwraps the thenable with the `use` algorithm, the error
      // will be thrown.
      const rejectedThenable: RejectedThenable<S> = {
        then() {},
        status: 'rejected',
        reason: error,
      };
      dispatchSetState(fiber, queue, rejectedThenable);
    } else {
      // The error rethrowing behavior is only enabled when the async actions
      // feature is on, even for sync actions.
      throw error;
    }
  } finally {
    setCurrentUpdatePriority(previousPriority);

    ReactCurrentBatchConfig.transition = prevTransition;
  }
}
```
