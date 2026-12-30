---
author: Marshall
pubDatetime: 2026-04-12T13:26:06Z
title: "ahooks 源码分析"
slug: ahooks-source-analysis
featured: false
draft: false
tags:
  - React
description: "ahooks，发音 [eɪ hʊks]，是一套高质量可靠的 React Hooks 库。"
---

ahooks，发音 [eɪ hʊks]，是一套高质量可靠的 React Hooks 库。

## `useRequest`

`useRequest` 是一个强大的异步数据管理的 Hooks，React 项目中的网络请求场景使用 `useRequest` 就够了。

`useRequest` 通过插件式组织代码，核心代码极其简单，并且可以很方便的扩展出更高级的功能。目前已有能力包括：

-   自动请求/手动请求
-   轮询
-   防抖
-   节流
-   屏幕聚焦重新请求
-   错误重试
-   loading delay
-   SWR(stale-while-revalidate)
-   缓存

### 函数签名

```TypeScript
const {
  loading: boolean,
  data?: TData,
  error?: Error,
  // 当次执行的 service 的参数数组。比如你触发了 run(1, 2, 3)，则 params 等于 [1, 2, 3]
  params: TParams || [],
  // 手动触发 service 执行，参数会传递给 service
  // 异常自动处理，通过 onError 反馈
  run: (…params: TParams) => void,
  // 与 run 用法一致，但返回的是 Promise，需要自行处理异常。
  runAsync: (…params: TParams) => Promise<TData>,
  // 使用上一次的 params，重新调用 run
  refresh: () => void,
  refreshAsync: () => Promise<TData>,
  // 直接修改 data
  mutate: (data?: TData | ((oldData?: TData) => (TData | undefined))) => void,
  // 忽略当前 Promise 的响应
  cancel: () => void,
} = useRequest<TData, TParams>(
  service: (…args: TParams) => Promise<TData>,
  options?: Options<TData, TParams>,
);
```

### Options

```TypeScript

interface Options<TData, TParams extends any[]> {
  // 默认 false。 即在初始化时自动执行 service。
  // 如果设置为 true，则需要手动调用 run 或 runAsync 触发执行。
  manual?: boolean;

  onBefore?: (params: TParams) => void;
  onSuccess?: (data: TData, params: TParams) => void;
  onError?: (e: Error, params: TParams) => void;
  onFinally?: (params: TParams, data?: TData, e?: Error) => void;
  // 首次默认执行时，传递给 service 的参数
  defaultParams?: TParams;

  // 依赖数组，当数组内容变化后，发起请求。同 useEffect 的第二个参数。
  refreshDeps?: DependencyList;
  refreshDepsAction?: () => void;

  // 设置 loading 变成 true 的延迟时间
  loadingDelay?: number;

  // 轮询间隔，单位为毫秒。如果值大于 0，则启动轮询模式。
  pollingInterval?: number;
  // 在页面隐藏时，是否继续轮询。如果设置为 false，在页面隐藏时会暂时停止轮询，页面重新显示时继续上次轮询。
  pollingWhenHidden?: boolean;
  // 轮询错误重试次数。如果设置为 -1，则无限次
  pollingErrorRetryCount?: number;

  // 在屏幕重新获取焦点或重新显示时，重新发起请求
  refreshOnWindowFocus?: boolean;
  // 时间间隔
  focusTimespan?: number;

  // 防抖等待时间, 单位为毫秒，设置后，进入防抖模式
  debounceWait?: number;
  // 在延迟开始前执行调用
  debounceLeading?: boolean;
  // 在延迟结束后执行调用
  debounceTrailing?: boolean;
  // 允许被延迟的最大值
  debounceMaxWait?: number;

  // throttle
  throttleWait?: number;
  throttleLeading?: boolean;
  throttleTrailing?: boolean;

  // 请求唯一标识。如果设置了 cacheKey，我们会启用缓存机制。同一个 cacheKey 的数据全局同步。
  cacheKey?: string;
  // 设置缓存数据回收时间。默认缓存数据 5 分钟后回收
  // 如果设置为 -1, 则表示缓存数据永不过期
  cacheTime?: number;
  // 缓存数据保持新鲜时间。在该时间间隔内，认为数据是新鲜的，不会重新发请求
  // 如果设置为 -1，则表示数据永远新鲜
  staleTime?: number;
  // 自定义设置缓存
  // setCache 和 getCache 需要配套使用
  // 在自定义缓存模式下，cacheTime 和 clearCache 不会生效，请根据实际情况自行实现。
  setCache?: (data: CachedData<TData, TParams>) => void;
  // 自定义读取缓存
  getCache?: (params: TParams) => CachedData<TData, TParams> | undefined;

  // 错误重试次数。如果设置为 -1，则无限次重试。
  retryCount?: number;
  // 重试时间间隔，单位为毫秒。
  // 如果不设置，默认采用简易的指数退避算法，取 1000 * 2 ** retryCount，也就是第一次重试等待 2s，第二次重试等待 4s，以此类推，如果大于 30s，则取 30s
  retryInterval?: number;

  // 当前请求是否准备好了,当其值为 false 时，请求永远都不会发出。
  ready?: boolean;
}
```

### 和 swr 的差异

1.设计目标

-   ahooks 的 `useRequest`: 该库更倾向于提供一个完整的解决方案，包括错误处理、加载状态、缓存、轮询、请求取消等。
-   SWR 的 `useSWR`: SWR 更关注数据的实时性，通过轮询、焦点重新获取、网络恢复重新获取等机制来保持数据的新鲜度。

2.API

-   ahooks 的 `useRequest`: 提供了丰富的 API，包括 `run`、`cancel` 等方法和 `data`、`error`、`loading` 等状态。
-   SWR 的 `useSWR`: API 更精简，主要关注数据的获取和重新验证。

3.配置项

-   ahooks 的 `useRequest`: 有更多的配置项，如 `pollingInterval`、`debounceInterval`、`cacheKey` 等。
-   SWR 的 `useSWR`: 配置项相对较少，主要集中在重新验证的策略上。

## LifeCycle

### useMount

只在组件初始化执行的 hook

```JavaScript
const useMount = (fn: () => void) => {
  if (isDev) {
    if (!isFunction(fn)) {
      console.error(
        `useMount: parameter \`fn\` expected to be a function, but got "${typeof fn}".`,
      );
    }
  }

  useEffect(() => {
    fn?.();
  }, []);
};
```

### useUnmount

在组件卸载（unmount）时执行的 Hook。

```JavaScript
const useUnmount = (fn: () => void) => {
  if (isDev) {
    if (!isFunction(fn)) {
      console.error(`useUnmount expected parameter is a function, got ${typeof fn}`);
    }
  }
  // 这里使用了另一个自定义 Hook useLatest，它返回一个包含最新 fn 引用的 ref 对象。
  // 这样可以确保即使 fn 在组件的不同渲染之间变化，fnRef.current 也总是引用最新的 fn。
  const fnRef = useLatest(fn);

  // 该函数在组件挂载时执行，并返回一个在组件卸载时执行的清理函数
  useEffect(
    () => () => {
      fnRef.current();
    },
    [],
  );
};
```

### useUnmountedRef

获取当前组件是否已经卸载的 Hook。

```JavaScript
import { useEffect, useRef } from 'react';

const useUnmountedRef = () => {
  const unmountedRef = useRef(false);
  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);
  return unmountedRef;
};

export default useUnmountedRef;
```

## Effect

### useTimeout

```JavaScript
const useTimeout = (fn: () => void, delay?: number) => {
  // 使用了自定义 Hook useMemoizedFn 来记忆回调函数 fn。
  // 这样可以确保 timerCallback 在组件的整个生命周期内保持不变，除非 fn 发生变化。
  const timerCallback = useMemoizedFn(fn);
  // 保存定时器的引用
  const timerRef = useRef<NodeJS.Timer | null>(null);
  // 依赖数组为空 []，所以 clear 在组件的整个生命周期内保持不变
  const clear = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
  }, []);

  useEffect(() => {
    if (!isNumber(delay) || delay < 0) {
      return;
    }
    timerRef.current = setTimeout(timerCallback, delay);
    return clear;
  }, [delay]);

  return clear;
};
```

### useAsyncEffect

useEffect 支持异步函数。

```JavaScript
import type { DependencyList } from 'react';
import { useEffect } from 'react';
import { isFunction } from '../utils';

function isAsyncGenerator(
  val: AsyncGenerator<void, void, void> | Promise<void>,
): val is AsyncGenerator<void, void, void> {
  // 该函数检查 val 是否具有异步迭代器方法 (asyncIterator)
  // 如果有，说明 val 是一个异步生成器。
  return isFunction(val[Symbol.asyncIterator]);
}

function useAsyncEffect(
  effect: () => AsyncGenerator<void, void, void> | Promise<void>,
  deps?: DependencyList,
) {
  useEffect(() => {
    const e = effect();
    let cancelled = false;

    async function execute() {
      // 如果 e 是一个异步生成器，将通过调用 e.next() 来连续获取值，直到生成器完成或副作用被取消。
      if (isAsyncGenerator(e)) {
        while (true) {
          const result = await e.next();
          if (result.done || cancelled) {
            break;
          }
        }
      }
      // 如果 e 是一个 Promise，则直接等待其解析。
      else {
        await e;
      }
    }
    execute();
    return () => {
      cancelled = true;
    };
  }, deps);
}

export default useAsyncEffect;
```

### useUpdate

useUpdate 会返回一个函数，调用该函数会强制组件重新渲染。

```JavaScript
const useUpdate = () => {
  const [, setState] = useState({});
  // 当你在组件中调用这个返回的函数时，它会使用 setState 来设置一个新的状态值。
  // 由于每次调用都会传递一个新的对象 {}，因此 React 会认为状态已更改，并重新渲染组件。
  return useCallback(() => setState({}), []);
};
```

## useMemorizedFn

持久化 function 的 Hook，理论上，可以使用 useMemoizedFn 完全代替 useCallback。

在某些场景中，我们需要使用 useCallback 来记住一个函数，但是在第二个参数 deps 变化时，会重新生成函数，导致函数地址变化。

```TypeScript
const [state, setState] = useState('');

// 在 state 变化时，func 地址会变化
const func = useCallback(() => {
  console.log(state);
}, [state]);
```

使用 useMemoizedFn，可以省略第二个参数 deps，同时保证函数地址永远不会变化。

```TypeScript
const [state, setState] = useState('');

// func 地址永远不会变化
const func = useMemoizedFn(() => {
  console.log(state);
});
```

### 源码分析

```TypeScript
import { useMemo, useRef } from 'react';
import { isFunction } from '../utils';
import isDev from '../utils/isDev';

// 泛型类型，用于获取函数的 this 类型、参数类型和返回类型。
type noop = (this: any, …args: any[]) => any;

type PickFunction<T extends noop> = (
  this: ThisParameterType<T>,
  …args: Parameters<T>
) => ReturnType<T>;

function useMemoizedFn<T extends noop>(fn: T) {
  if (isDev) {
    if (!isFunction(fn)) {
      console.error(`useMemoizedFn expected parameter is a function, got ${typeof fn}`);
    }
  }

  const fnRef = useRef<T>(fn);

  // 使用 useRef 创建了一个引用来保存传入的函数。
  // 这里之所以再用 useMemo 是为了确保 fn 的引用在其依赖项不变的情况下保持不变。
  fnRef.current = useMemo(() => fn, [fn]);

  //使用 useRef 来创建一个持久的函数引用。
  //如果当前这个引用不存在，则会定义一个新函数，这个新函数会调用 fnRef.current 并传递相同的 this 上下文和参数。
  const memoizedFn = useRef<PickFunction<T>>();
  if (!memoizedFn.current) {
    memoizedFn.current = function (this, …args) {
      return fnRef.current.apply(this, args);
    };
  }

  return memoizedFn.current as T;
}

export default useMemoizedFn;
```

## useLatest

```TypeScript
import { useRef } from 'react';

// 在每次组件的渲染时，useLatest Hook 会被重新调用，并将当前的 count 值传入。
function useLatest<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;

  return ref;
}

export default useLatest;
```
