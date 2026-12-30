---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "heo 状态管理"
slug: heo-source-analysis
featured: false
draft: false
tags:
  - React
description: "heo 把一个普通 hook 变成跨组件共享的 store：Provider 用稳定引用加 listeners 广播变化，usePicker 靠 Proxy 记录读过哪些字段，只在这些字段变时重渲染。"
---

状态只在一个组件里用，useState 就够了。麻烦的是状态要跨组件共享，还不想让所有用到它的组件跟着一起重渲染。Context 能共享，但是 Provider 的 value 一变，所有 consumer 都重渲染，哪怕只读了其中一个字段。

heo 是处理这个问题的状态管理库，思路是把一个普通 hook 变成 store。用法先看例子：

```jsx
import { useState, useCallback, memo } from "react";
import { createStore } from "heo";

const CounterStore = createStore(() => {
  const [count, setCount] = useState(0);
  const increment = useCallback(() => setCount((prev) => prev + 1), []);
  const decrement = useCallback(() => setCount((prev) => prev - 1), []);
  return { count, increment, decrement };
});

const Counter = memo(() => {
  const { count, increment } = CounterStore.usePicker();
  return (
    <div>
      {count}
      <button type="button" onClick={increment}>ADD</button>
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

三步：`createStore` 传入一个 hook 定义状态，`Provider` 包住组件树，子组件用 `usePicker` 或 `useSelector` 读状态。`usePicker` 的特别之处是自动追踪读了哪些字段，只读 `count` 的组件不会因为别的字段变化而重渲染。下面拆开看它怎么做到的。

## createStore 的骨架

`createStore` 接收一个 hook 函数，内部定义 Context、Provider 和几个读取 hook，最后打包返回：

```ts
function createStore<Value extends object, State = void>(
  useHook: (initialState?: State) => Value
) {
  const Context = createContext<StoreBridge<Value> | null>(null);
  const Provider = memo(({ initialState, children }) => { /* ... */ });
  function useContextValue() { /* ... */ }
  function useStoreUpdate(bridge, equalityFn) { /* ... */ }
  function useSelector(selector) { /* ... */ }
  function usePicker() { /* ... */ }
  function withProvider(Children, initialState) { /* ... */ }
  return { Context, Provider, useSelector, usePicker, withProvider };
}
```

可以看出每个 store 有自己独立的 Context，多个 store 互不干扰。真正干活的是 Provider、`useStoreUpdate` 和 `usePicker` 三个，其余是包装。

## Provider：value 不进 Context，广播靠 listeners

普通 Context 写法把状态直接放进 Provider 的 value，状态一变 value 引用就变，所有 consumer 重渲染。heo 绕开了这一点：

```tsx
const Provider = memo(({ initialState, children }) => {
  const value = useHook(initialState);
  const bridge = useRef({ value, listeners: new Set() }).current;
  bridge.value = value;

  useIsomorphicLayoutEffect(() =>
    batchedUpdates(() => bridge.listeners.forEach((listener) => listener(value)))
  );

  return (
    <Context.Provider value={bridge}>
      {typeof children === "function" ? children(value) : children}
    </Context.Provider>
  );
});
```

关键在 `bridge`。它用 useRef 创建，引用永远不变，Context 里传的是 bridge 本身而不是状态值，所以状态变化不会触发 consumer 重渲染。状态存在 `bridge.value` 里，每次 Provider 渲染时更新为最新值；变化通知则靠 `bridge.listeners` 这个 Set 手动广播。

广播时机放在 layout effect 里：Provider 渲染完、DOM 更新后，遍历 listeners 把新 value 发给每个订阅者，由订阅者自己判断要不要重渲染。`useIsomorphicLayoutEffect` 是服务端用 useEffect、客户端用 useLayoutEffect 的兼容写法，避免 SSR 时 useLayoutEffect 的警告。`batchedUpdates` 把多个订阅者的更新合并成一次批量更新，React 18 之后自动批处理已经覆盖大部分场景，这个兜底主要是照顾旧版本。

`initialState` 是传给 hook 的初始参数。比如 hook 签名是 `(initialState = "") => { const [value, setValue] = useState(initialState); ... }`，用的时候 `<Store.Provider initialState="value">` 就能给不同实例不同的起点。同一个 store 定义可以挂多个 Provider，各自一份状态，这点和 Redux 的全局单 store 不一样，更接近 Context 的作用域模型。

children 写成函数时直接把 value 传进去渲染，相当于 render props，适合只在 Provider 这一层读一次状态的场景。但是这种写法没有细粒度订阅，value 每次变都会重新执行这个函数，读的字段越多浪费越大，常规情况还是用 usePicker。

## useStoreUpdate：订阅的核心

所有读取 hook 最后都汇到 `useStoreUpdate`。它接收 bridge 和一个 `equalityFn`，`equalityFn(nextValue)` 返回 true 表示没变化、不用重渲染，返回 false 才触发更新：

```ts
function useStoreUpdate(bridge, equalityFn) {
  const fnRef = useRef(equalityFn);
  fnRef.current = equalityFn;

  const subscribe = useCallback((update) => {
    const { listeners } = bridge;
    function listener(nextValue) {
      if (!fnRef.current(nextValue)) {
        update();
      }
    }
    listeners.add(listener);
    return () => listeners.delete(listener);
  }, []);

  // subscribe 和 getSnapshot 一起传给 useSyncExternalStore
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
```

这里用了 React 18 的 `useSyncExternalStore`，它本来就是为订阅外部 store 设计的：`subscribe` 注册变化回调，`getSnapshot` 读当前值。heo 把自己的 listeners 机制接到这个接口上，广播时逐个 listener 判断，判断结果决定调不调 React 给的 `update`。

`equalityFn` 用 ref 保存最新版本，是因为 subscribe 只注册一次，闭包里捕获的 equalityFn 会过期。每次渲染把 `fnRef.current` 更新成最新函数，广播时读到的就是当前版本的判断逻辑。这个模式在写订阅类 hook 时很常见，漏掉它就会出现判断条件一直是第一次渲染时的旧值。

## usePicker：Proxy 记录读过哪些字段

`usePicker` 是 heo 最有意思的部分。不用写 selector，解构了什么就订阅什么，靠 Proxy 实现：

```ts
function usePicker() {
  const bridge = useContextValue();
  const proxy = useRef();
  const canUpdate = useRef(false);
  const updated = useRef(false);

  useMemo(() => {
    const handler = {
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
    proxy.current = new Proxy({}, handler);
  }, []);

  useStoreUpdate(bridge, (nextValue) => {
    if (!canUpdate.current) return true;
    Object.assign(proxy.current, nextValue);
    const result = !updated.current;
    updated.current = false;
    return result;
  });

  return proxy.current;
}
```

拆开看这套配合。组件渲染时解构 `const { count } = usePicker()`，触发 Proxy 的 get，把 `count` 的当前值记进 target，同时把 `canUpdate` 置为 true，表示这个组件读过东西。没读过的字段不会进 target。

状态变化广播时，equalityFn 把新 value 用 `Object.assign` 灌进 proxy。Object.assign 会对每个 key 触发 set，而 set 里有个关键判断：`key in target`，只有读过的字段才比较新旧值，变了才把 `updated` 置为 true。没读过的字段直接忽略。最后返回 `!updated.current`：读过的字段都没变，返回 true，不重渲染；变了返回 false，触发 update。

举个具体例子。store 里有 `count` 和 `name` 两个字段，组件 A 只解构了 `count`，组件 B 只解构了 `name`。`setName` 触发广播，A 的 target 里只有 count，Object.assign 灌入新值时 count 没变，updated 保持 false，A 不重渲染；B 的 name 变了，B 重渲染。细粒度订阅就这么来的，不需要手写 selector，也不需要 memo 包裹来挡。

但是有个前提：解构必须发生在渲染期间，get 才会被触发。如果把整个 proxy 存下来、到事件处理函数里才读字段，追踪记录和渲染就对不上了，重渲染判断会失真。还有嵌套对象的问题，Proxy 只代理第一层，`state.user.name` 里 user 是对象引用，user 内部字段变了但引用没变，set 比较的是引用相等，判断不出变化。状态结构保持扁平，或者嵌套更新时换新引用，才能让这套追踪成立。

例子里 `increment` 用 useCallback 包住也是同理：函数每次渲染都是新引用，set 比较时永远不相等，读了 increment 的组件每次广播都重渲染。导出函数记得记忆化，这是用 heo 的硬性要求，忘了不会报错，只是性能悄悄退化成全量重渲染。

## useSelector：显式选，浅比较

再来看看 `useSelector`，实现短得多：

```ts
function useSelector(selector) {
  const bridge = useContextValue();
  const selected = selector(bridge.value);
  useStoreUpdate(bridge, (nextValue) => shallow(selected, selector(nextValue)));
  return selected;
}
```

传入 selector 选出需要的部分，广播时对新旧选中值做浅比较，相等就不重渲染。和 usePicker 比，useSelector 显式、好理解，适合选派生值，比如 `useSelector((s) => s.count * 2)`；usePicker 省掉 selector，适合直接读原始字段。代价是 useSelector 的 selector 每次广播都要对每个订阅者执行一遍，订阅者多了、selector 又重时开销可观；usePicker 的判断只是遍历读过的字段做引用比较。

和 Redux 比，heo 没有 action、reducer、中间件这一套，状态逻辑就是普通 hook，写起来和组件内状态没区别，上手成本低很多。代价是没有 DevTools 时间旅行、没有统一的变更记录，状态改动散落在各个 set 函数里，大型项目追问题不如 Redux 的 action 日志清楚。和 zustand 比，两者都走细粒度订阅，zustand 是全局 store 不用 Provider，heo 是 Context 作用域，同一个 store 能多实例共存；不需要多实例时 zustand 更省事，需要按子树隔离状态时 heo 的 Provider 模型更贴合。

## 适用边界

heo 适合中小型应用里跨组件共享、又在意重渲染范围的状态：主题、用户信息、购物车这类字段不多、读的人不少的数据。状态结构要保持扁平，导出函数要记忆化，解构要在渲染期完成，这三条守不住，细粒度订阅就会退化。

不适合的场景也明确：需要审计每一次变更、需要中间件处理异步流程的，用 Redux；状态只在两三个相邻组件间传递的，直接 props 或普通 Context 就够了，引入 heo 反而多一层概念。另外它依赖 useSyncExternalStore，React 版本低于 18 的项目用不了，这点在选型时先确认。
