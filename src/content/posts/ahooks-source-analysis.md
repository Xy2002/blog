---
author: Marshall
pubDatetime: 2026-04-12T13:26:06Z
title: "ahooks 源码分析"
slug: ahooks-source-analysis
featured: false
draft: false
tags:
  - React
description: "ahooks 是 React Hooks 工具库，useRequest 管异步请求，useLatest、useMemoizedFn 这类小 hook 解决闭包拿旧值的问题。挑常用的几个看实现，重点是它们为什么这么写。"
---

ahooks，发音 [eɪ hʊks]，是一套 React Hooks 库。日常用得最多的是 useRequest 管网络请求，其余是一批小 hook：生命周期、定时器、持久化函数。下面的内容挑几个看源码，重点不是背 API，是看它们怎么绕开 React 的闭包和依赖数组问题。

## useRequest

手写请求要管的东西很多：loading、error、手动触发、轮询、防抖、错误重试、缓存、竞态。useRequest 用插件式组织代码，核心很简单，这些能力都是插件叠上去的。React 项目里的网络请求场景，用它基本够了。

下面的代码是函数签名，返回值里几个方法容易混，先分清：

```ts
const {
  loading,
  data,
  error,
  params, // 当次执行的 service 参数数组，run(1, 2, 3) 后 params 就是 [1, 2, 3]
  run, // 手动触发，异常自动处理，走 onError
  runAsync, // 和 run 一样，但返回 Promise，异常要自己 catch
  refresh, // 用上一次的 params 重新 run
  refreshAsync,
  mutate, // 直接改 data
  cancel, // 忽略当前 Promise 的响应
} = useRequest(service, options);
```

run 和 runAsync 的区别在错误处理：run 吞掉异常走 onError 回调，适合按钮点击这种不需要 await 结果的场景；runAsync 把 Promise 还回来，需要拿到结果再往下走、或者自己决定怎么报错的时候用它。用 runAsync 忘了 catch，控制台就会多一条 unhandled rejection，这个坑很常见。

options 很多，按用途分几组看。触发方式：manual 为 true 时不自动执行，要手动 run；defaultParams 是首次自动执行传给 service 的参数；refreshDeps 是依赖数组，变了就重新请求，和 useEffect 第二个参数一个道理；ready 为 false 时请求永远不发，依赖参数没准备好时用它挡住。

轮询和刷新：pollingInterval 大于 0 开启轮询，pollingWhenHidden 控制页面隐藏时还轮不轮，pollingErrorRetryCount 是轮询出错重试次数，-1 是无限次。refreshOnWindowFocus 是切回窗口重新请求，focusTimespan 限制触发间隔，避免频繁切换时狂发请求。

防抖节流：debounceWait、throttleWait 设置后进入对应模式，leading、trailing 控制首尾执行，搜索框输入联想就是 debounceWait 典型场景，输完停 300ms 再发请求。

缓存：cacheKey 是请求唯一标识，设了就启用缓存，同一个 cacheKey 的数据全局同步；cacheTime 是缓存回收时间，默认 5 分钟，-1 永不过期；staleTime 是新鲜时间，在这个时间内认为数据新鲜、不重新发请求。setCache 和 getCache 是自定义缓存，必须配套用，用了之后 cacheTime 和 clearCache 不生效，要自己实现回收。

错误重试：retryCount 是重试次数，-1 无限次；retryInterval 不设的话走指数退避，1000 × 2 的 retryCount 次方，第一次等 2 秒，第二次 4 秒，上限 30 秒。loadingDelay 是 loading 变 true 的延迟，请求 200ms 就回来了还闪一下 loading 很难看，设个 300ms 延迟能避开闪烁。

还有生命周期回调 onBefore、onSuccess、onError、onFinally，参数都是当次的 params 和结果，埋点和统一报错提示放这里。

### 和 SWR 的差异

useRequest 和 SWR 都管请求，取向不一样。useRequest 是完整解决方案：手动触发、防抖节流、轮询、取消、loading delay 全内置，配置项多。SWR 围绕 key 缓存和重新验证，API 精简，强项是多组件共享同一份数据、切回来自动刷新。

判断看场景：搜索联想、表单提交、带防抖的筛选请求，useRequest 顺手；列表详情这类读多写少、多个组件共用一份数据的，SWR 更省事。其实两者能共存，同一个接口别混用两套缓存就行，数据不一致时查都查不出来。

## 生命周期三个 hook

useMount 只在组件初始化时执行一次，实现就是空依赖的 useEffect 加个开发环境类型检查：

```ts
const useMount = (fn) => {
  useEffect(() => {
    fn?.();
  }, []);
};
```

看着简单，坑在 StrictMode：开发环境下 effect 会执行两次、清理一次，useMount 里的 fn 也会跑两次。fn 里如果发请求或者打埋点，开发时看到两次是正常的，生产环境只跑一次，别对着这个现象改半天代码。另外 fn 里读到的 state 是首次渲染的值，之后 state 变了 fn 不会重跑，拿的是旧闭包。

useUnmount 在卸载时执行，关键在它用了 useLatest 保存最新 fn：

```ts
const useUnmount = (fn) => {
  const fnRef = useLatest(fn);
  useEffect(
    () => () => {
      fnRef.current();
    },
    []
  );
};
```

为什么不直接 `useEffect(() => () => fn(), [])`？因为空依赖的清理函数捕获的是首次渲染的 fn，fn 里读的 state 全是初始值，卸载时上报的数据就是错的。useLatest 把 fn 存进 ref 每次渲染更新，清理时调 fnRef.current 拿到的就是最新版本。这个模式在 ahooks 里反复出现，凡是「回调要稳定、但里面要读最新值」都是它。

useUnmountedRef 返回一个 ref，组件卸载后 current 变 true，异步回调回来时先检查它，避免对已卸载组件 setState：

```ts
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
```

注意 effect 里先把 current 重置为 false，这一步是为 StrictMode 的挂载、卸载、再挂载准备的，不重置的话第二次挂载后 ref 还是 true，判断就全错了。

## useTimeout 和 useAsyncEffect

useTimeout 的实现把前面几个模式凑齐了：

```ts
const useTimeout = (fn, delay) => {
  const timerCallback = useMemoizedFn(fn);
  const timerRef = useRef(null);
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

fn 用 useMemoizedFn 包过，地址永远不变，所以 effect 依赖里只需要 delay，fn 变了不会重置定时器，执行时调的还是最新 fn。delay 传 undefined 或负数就不设定时器，这是暂停的写法。返回 clear 可以手动取消。自己手写 setTimeout 时最容易漏的就是卸载清理，组件没了定时器还在跑，回调里 setState 就报错。

useAsyncEffect 让 useEffect 能传 async 函数。原生 useEffect 不支持 async 的原因是它要求返回清理函数，async 函数返回的是 Promise，React 没法当清理函数用。useAsyncEffect 的做法是在 effect 里执行异步函数、自己维护 cancelled 标志：

```ts
function useAsyncEffect(effect, deps) {
  useEffect(() => {
    const e = effect();
    let cancelled = false;

    async function execute() {
      if (isAsyncGenerator(e)) {
        while (true) {
          const result = await e.next();
          if (result.done || cancelled) break;
        }
      } else {
        await e;
      }
    }
    execute();
    return () => {
      cancelled = true;
    };
  }, deps);
}
```

它还支持 async generator，yield 之间能检查 cancelled，卸载后停在下一步。但是普通 async 函数的版本，cancelled 只在 generator 分支里被检查，Promise 一旦开始执行就停不下来，卸载后回调照样跑。所以 useAsyncEffect 解决的是写法问题，不是取消问题，请求取消还是要靠 AbortController 或者 useRequest 的 cancel，别指望它。

useUpdate 就一行思路：setState 一个新对象强制重渲染。能用但别滥用，需要强制刷新通常说明状态放错了地方，先想想是不是该把数据提成 state。

```ts
const useUpdate = () => {
  const [, setState] = useState({});
  return useCallback(() => setState({}), []);
};
```

## useMemoizedFn 和 useLatest

这两个是 ahooks 的地基。问题是这样的：useCallback 要写依赖数组，依赖变了函数地址就变，传给 memo 子组件或者写进 effect 依赖都会连带重渲染、重执行；不写依赖又拿到旧闭包。useMemoizedFn 省掉依赖数组，函数地址永远不变，调用时执行的还是最新逻辑，理论上可以完全代替 useCallback。

再来看看源码，核心就两个 ref：

```ts
function useMemoizedFn(fn) {
  const fnRef = useRef(fn);
  fnRef.current = useMemo(() => fn, [fn]);

  const memoizedFn = useRef();
  if (!memoizedFn.current) {
    memoizedFn.current = function (...args) {
      return fnRef.current.apply(this, args);
    };
  }

  return memoizedFn.current;
}
```

fnRef 存最新 fn，每次渲染更新；memoizedFn 只创建一次，是个转发壳，调用时转到 fnRef.current 上执行，this 和参数原样透传。可以看出地址稳定和读最新值是分开解决的：壳保证地址，ref 保证新鲜。

useLatest 更简单，就是把值塞进 ref 每次渲染覆盖：

```ts
function useLatest(value) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}
```

定时器回调、事件监听、卸载清理里要读最新 state，又不想把 state 写进依赖导致反复订阅，用 useLatest 存一份，回调里读 ref.current。代价是渲染期间写 ref，严格来说这不是 React 推荐的写法，并发渲染下可能读到未提交的值，ahooks 这么写是取了实用。普通业务里用没问题，写库的话要知道这个取舍。

最后说适用边界：ahooks 适合快速搭业务，useRequest 加一批小 hook 能省很多样板代码。但是库里 hook 数量很多，别为了用而用，一个 useEffect 能写清的就别套三层。useRequest 的配置项也别全开，缓存、轮询、聚焦刷新叠在一起，请求到底什么时候发的就说不清了，出问题时先关掉一半再排查。
