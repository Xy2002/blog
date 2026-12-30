---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "heo 源码分析"
slug: heo-source-analysis
featured: false
draft: false
tags:
  - React
description: "为了对 useSyncExternalStore 这个 hook 能有更深入的了解，选择了 heo 这个状态管理库来进行分析及学习。"
---

为了对 useSyncExternalStore 这个 hook 能有更深入的了解，选择了 [heo](https://github.com/MinJieLiu/heo) 这个状态管理库来进行分析及学习。

首先从例子去观察这个库的用法：

```JavaScript
import { useState, useCallback, memo } from 'react';
import { createStore } from 'heo';

const CounterStore = createStore(() => {
  const [count, setCount] = useState(0);

  // 函数需要记忆化后导出
  const increment = useCallback(() => setCount(prev => prev + 1), []);
  const decrement = useCallback(() => setCount(prev => prev - 1), []);

  return {
    count,
    increment,
    decrement,
  };
});

const Counter = memo(() => {
  // 只有在 count 变化后才会触发 rerender
  const { count, increment } = CounterStore.usePicker();

  return (
    <div>
      {count}
      <button type="button" onClick={increment}>
        ADD
      </button>
    </div>
  );
});

function App() {
  return (
    <CounterStore.Provider>
      <Counter />
    </CounterStore.Provider>
  );
}
```

可以看出，使用这个库仅需三步：

1. 使用`createStore` 创建状态存储
2. 使用`Provider`包裹组件
3. 在子组件中用`useSelector`或`usePicker`访问状态

接下来逐步分析这些函数，了解其原理

## createStore

```TypeScript
function createStore<Value extends object, State = void>(
  useHook: (initialState?: State) => Value,
) {
  const Context = createContext<StoreBridge<Value> | null>(null);

  const Provider = memo(({ initialState, children }: StoreProviderProps<State, Value>) => {});

  function useContextValue() {}

  function useStoreUpdate(bridge: StoreBridge<Value>, equalityFn: (nextValue: Value) => boolean) {}

  function useSelector<Selected>(selector: SelectorFn<Value, Selected>): Selected {}

  function usePicker(): Value {}

  function withProvider<T extends object>(
    Children: React.FC<T>,
    initialState?: State,
  ): React.FC<T> {}

  return {
    Context,
    Provider,
    useSelector,
    usePicker,
    withProvider,
  };
}
```

可以看到，在 `createStore`内部定义并实现了`Provider`, `useSelector`, `usePicker`, `withProvider`这几个主要功能。

在使用 createStore 创建完状态库后，就要用 Provider 包裹住组件，因此下一步要从 Provider 进行分析。

### Provider

```TypeScript
  const Context = createContext<StoreBridge<Value> | null>(null);

  const Provider = memo(({ initialState, children }: StoreProviderProps<State, Value>) => {
    const value = useHook(initialState);
    const bridge = useRef<StoreBridge<Value>>({ value, listeners: new Set() }).current;
    bridge.value = value;

    useIsomorphicLayoutEffect(() =>
      batchedUpdates(() => bridge.listeners.forEach((listener) => listener(value))),
    );

    return (
      <Context.Provider value={bridge}>
        {typeof children === 'function' ? children(value) : children}
      </Context.Provider>
    );
  });
```

> **Context.Provider 的 value 的值**
> 这里传递给 Provider 是一个稳定的值，不会导致使用这个 context 的组件额外的 rerender

`Provider`接受两个参数：`initialState`和`children` ，分别代表传给`useHook`的初始状态和要被`Provider`包裹的子组件。

`useHook`即是在调用`createStore` 时需要传入的 callback 函数，因此这个 callback 函数还可以接受一个参数 `initialState` ，例如：

```TypeScript
function useCustomHook(initialState = '') {
  const [value, setValue] = useState(initialState);
  // …
}

const Store = createStore(useCustomHook)

function ParentComponent() {
  return (
    <Store.Provider initialState="value">
      <ChildComponent />
    </Store.Provider>
  );
}
```

Provider 首先会调用 `useHook` ，将`useHook`返回的值保存给临时变量`value`。

然后通过 `useRef` 创建一个`bridge` ，`bridge`的类型为: `{ value: object, listeners: Set<(value) => void>}`，它包含状态值 `value` 和一个用于保存监听器的 `Set` 对象。

然后更新`bridge`的`value`值，使`bridge`对象的值保持最新。

```TypeScript
const value = useHook(initialState);
const bridge = useRef<StoreBridge<Value>>({ value, listeners: new Set() }).current;
bridge.value = value;
```

接下来定义并使用了`useIsomorphicLayoutEffect` ，这个 Hook 是用来保持在 SSR 和 CSR 时行为一致。

```TypeScript
  const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
  const batchedUpdates = ReactDOM.unstable_batchedUpdates || ((fn: () => void) => fn());
  useIsomorphicLayoutEffect(() =>
      batchedUpdates(() => bridge.listeners.forEach((listener) => listener(value))),
 );
```

这里定义了一个 batchedUpdates 函数，它在`ReactDOM.unstable_batchedUpdates` 不存在时，会回退成一个仅执行传入参数 fn 的函数。

这里介绍一下`ReactDOM.unstable_batchedUpdates` ，它在 React 文档中未列出，这个函数的作用是：将多个状态更新批量处理成一个单个的更新，它可以提高性能。

因为`createStore`本质上是使用`Context`的，因此最后就是将`children`包裹在`Context.Provider`里。

```TypeScript
    return (
      <Context.Provider value={bridge}>
        {typeof children === 'function' ? children(value) : children}
      </Context.Provider>
    );
```

### usePicker

先回忆一下这个函数的用法：

```TypeScript
const Counter = memo(() => {
  // 只有在 count 变化后才会触发 rerender
  const { count, increment } = CounterStore.usePicker();

  return (
    <div>
      {count}
      <button type="button" onClick={increment}>
        ADD
      </button>
    </div>
  );
});
```

可以看到，使用`usePicker`的状态，在变化时会自动触发 rerender。

现在来看看`usePicker`的源码：

```TypeScript
  function usePicker(): Value {
    // useContextValue => return useContext(Context);
    const bridge = useContextValue();

    const proxy = useRef<Value>();
    const canUpdate = useRef(false);
    const updated = useRef(false);

    useMemo(() => {
      const handler: ProxyHandler<Value> = {
        get(target, key) {
          canUpdate.current = true;
          target[key] = bridge.value[key];
          return target[key];
        },
        set(target, key, val) {
          if (key in target && val !== target[key]) {
            updated.current = true;
            target[key] = val;
          }
          return true;
        },
      };

      proxy.current = new Proxy({} as Value, handler);
    }, []);

    useStoreUpdate(bridge, (nextValue) => {
      if (!canUpdate.current) return true;
      // Trigger update
      Object.assign(proxy.current as Value, nextValue);
      const result = !updated.current;
      updated.current = false;

      return result;
    });
    return proxy.current as Value;
  }
```

首先使用 useRef 定义了`proxy`,`canUpdate`,`updated`变量，紧接着在`useMemo`中，用`handler`定义了代理行为：

```TypeScript
const handler: ProxyHandler<Value> = {
  get(target, key) {
    canUpdate.current = true;
    target[key] = bridge.value[key];
    return target[key];
  },
  set(target, key, val) {
    if (key in target && val !== target[key]) {
      updated.current = true;
      target[key] = val;
    }
    return true;
  },
};
proxy.current = new Proxy({} as Value, handler);
```

在`get`中，将`canUpdate` 设置为 true 并且从`bridge`中获取最新值。

在`set`中，会检查新值和当前的值是否一样，如果发生了变化，就更新`target`对象，然后将`updated`设置为 true。

然后用到了`useStoreUpdate`，这是一个用来订阅状态变更的 Hook，这是该库内最核心的函数，接下来对这个函数进行分析。

这个函数接受`bridge`和一个函数`equalityFn`，`bridge`就是上面用`useRef`定义的一个包含状态和监听器 Set 的对象，`equalityFn`是一个用来比较新旧状态是否变化的函数，因此 `equalityFn` 返回的值决定了是否要重新渲染。

```TypeScript
function useStoreUpdate(bridge: StoreBridge<Value>, equalityFn: (nextValue: Value) => boolean) {}
```

在函数调用`useStoreUpdate`时，使用`useRef`保存`equalityFn`的引用，确保后续操作（例如异步）使用的是这个版本的`equalityFn`。

然后使用`useCallback`定义了为`useSyncExternalStore`提供参数的`subscribe`函数和`getSnapshot`函数。

同时分析一下`subscibe`函数，它定义了订阅逻辑。

-   它接受一个 [useSyncExternalStore](https://fe-traning.feishu.cn/wiki/HlvFwoajwiEyvYkcnCGcU6gCnXg)提供的`update` 函数，这个函数会被调用以触发组件重新渲染。
-   在 `listener` 函数内部，使用 `fnRef.current(nextValue)` 判断新的状态值 `nextValue` 是否需要触发重新渲染。

```TypeScript
const fnRef = useRef(equalityFn);
fnRef.current = equalityFn;
const subscribe = useCallback((update: () => void) => {
  const { listeners } = bridge;
  function listener(nextValue: Value) {
    if (!fnRef.current(nextValue)) {
      update();
    }
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}, []);
```

总结一下`useStoreUpdate`，在调用`usePicker`时，`usePicker`会将`bridge`提供给`useStoreUpdate` ，`useStoreUpdate`的内部利用了`useSyncExternalStore` 来订阅`bridge`的变化，并通过`usePicker`传递给 `useStoreUpdate` 的`equalityFn`来比较决定是否要重新渲染。

回到`usePicker`函数的分析：

```TypeScript
  useStoreUpdate(bridge, (nextValue) => {
      if (!canUpdate.current) return true;
      // Trigger update
      Object.assign(proxy.current as Value, nextValue);
      const result = !updated.current;
      updated.current = false;

      return result;
    });
```

当 `canUpdate` 为`false`时，不进行任何操作。接着使用 `Object.assign` 更新 `proxy` 对象，将`proxy`更新为`nextValue`。最后返回一个`result`表示是否需要重新渲染，这个`result`通过对`updated`取反得到，并且将`update`设为`false`。

最后，返回一个`proxy`对象。

```TypeScript
return proxy.current as Value;
```

这里总结一下从组件开始渲染到因状态变化导致组件重新渲染的整个过程：

1. 初始化阶段：
    1. 首先会使用 `createStore` 函数创建一个新的状态管理容器。这个函数接收一个 use ook（用于生成初始状态）作为参数，并返回一个含有 `Provider`、`useSelector` 和 `usePicker` 的对象。
    2. 使用返回的 `Provider` 组件包裹 React 组件树，这样状态就能在组件树中传递。
2. 组件渲染：
    1. 在 React 组件中，使用 `useSelector` 或 `usePicker` 来订阅状态。这两个 Hook 内部会调用 `useContextValue` 来获取当前的状态（通过 Context）。
    2. `usePicker` 返回一个代理对象，这个对象会同步于全局状态。
3. 状态订阅：
    1. `useStoreUpdate` 是一个内部 Hook，它用于管理组件订阅状态的逻辑。`useSelector` 和 `usePicker` 内部都会调用这个 Hook。
    2. `useStoreUpdate` 使用 `useSyncExternalStore` 来同步外部状态（全局状态）和组件状态。这样，当全局状态变化时，它能触发组件的重新渲染。
4. 状态更新：
    1. 当状态发生变化（例如，通过某个事件触发），`Provider` 组件内的 `useIsomorphicLayoutEffect` 会执行，进而触发所有订阅了这个状态的组件的更新函数。
    2. `batchedUpdates` 用于合并多个更新，减少不必要的组件渲染。
5. 组件重新渲染：
    1. 所有订阅了状态变更的组件现在会重新渲染，`usePicker` 会返回新的状态或状态代理对象。
    2. 当使用了 `usePicker`，代理对象现在会同步新的全局状态，任何对这个对象的进一步操作都会触发新一轮的组件更新。

这里用一张图来总结一下执行顺序：

暂时无法在飞书文档外展示此内容

### useSelector

相比于`usePicker`，`useSelector`的实现更加简洁。

```TypeScript
function useSelector(selector) {
    const bridge = useContextValue();
    const selected = selector(bridge.value);
    useStoreUpdate(bridge, (nextValue) => shallow(selected, selector(nextValue)));
    return selected;
}
```

在获取到`context`的值后，使用`selector`获取到相应的部分，然后通过`useStoreUpdate`去订阅状态变化，这里`equalityFn`传递了一个浅比较函数，最后再返回这个值，就实现了这个函数。
