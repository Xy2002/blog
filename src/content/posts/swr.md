---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "SWR"
slug: swr
featured: false
draft: false
tags:
  - React
description: "useEffect 里手写请求，loading、缓存、重复请求、切回来刷新全要自己管。SWR 用 key 做缓存标识，先给旧数据再后台重新验证。讲清条件请求、mutate 和乐观更新的用法与坑。"
---

在 useEffect 里手写数据请求，写多了会发现问题一堆：两个组件请求同一个接口发了两次，切到别的页面再回来数据是旧的，请求回来之前页面只能转圈，改完数据还得手动通知其他组件刷新。SWR 把这些收进一个 hook：给请求一个 key 做缓存标识，组件先拿到缓存里的旧数据渲染，同时后台发请求重新验证，新数据回来再更新界面。这就是它名字 stale-while-revalidate 的意思，先用过期的，再验证。

## useSWR 基本用法

下面的代码是最基本的用法，fetcher 是一个返回 Promise 的函数，接受 key 并返回数据：

```js
import useSWR from "swr";

const fetcher = (url) => fetch(url).then((r) => r.json());

function App() {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    "/api/data",
    fetcher
  );
  // ...
}
```

返回值里 data 是请求结果，没加载完是 undefined；error 是 fetcher 抛出的错误；isLoading 表示正在请求且还没有任何已加载数据，首次加载时为 true；isValidating 表示有请求或重新验证在进行，包括后台刷新。两者的区别在体验上很关键：isLoading 时显示骨架屏，isValidating 时数据已经在页面上了，只需要一个小小的刷新指示，别把整个列表闪成 loading。

相同 key 的请求会自动去重，十个组件同时用 `/api/data` 也只发一次。窗口重新聚焦、网络恢复时默认会重新验证，所以切回来数据自动是新的。需要轮询的话加 refreshInterval，比如每秒刷一次：

```js
useSWR("/api/todos", fetcher, { refreshInterval: 1000 });
```

但是轮询间隔别乱设，1000ms 对大多数接口太密，服务端压力和电量都吃不消。真需要实时性先想清楚是秒级还是分钟级，能用聚焦刷新解决的就别轮询。

## 条件请求和依赖请求

参数还没准备好就发请求，轻则 400，重则拿错数据。SWR 的做法是 key 传 null 就不发请求：

```js
// shouldFetch 为 false 时不请求
const { data } = useSWR(shouldFetch ? "/api/data" : null, fetcher);

// key 也可以是函数，返回 falsy 或抛错都不请求
const { data } = useSWR(() => (shouldFetch ? "/api/data" : null), fetcher);
```

依赖请求是这个机制的延伸：先请求 user，拿到 id 再请求 projects。下面的代码里 user 没回来时 `user.id` 抛错，SWR 就知道依赖还没准备好，先不发第二个请求：

```js
function MyProjects() {
  const { data: user } = useSWR("/api/user");
  const { data: projects } = useSWR(() => "/api/projects?uid=" + user.id);

  if (!projects) return "loading...";
  return "You have " + projects.length + " projects";
}
```

可以看出串行请求不用手写状态机，key 函数抛错就是暂停信号。要注意的是这个抛错是被 SWR 内部捕获的，别在 key 函数里写有副作用的代码，抛错之前执行的东西照样会执行。

## key 要包含所有参数

key 不只是请求地址，它是缓存的唯一标识。下面的写法是错的：

```js
// 错误：token 变了，key 还是 '/api/user'，缓存返回旧 token 的数据
useSWR("/api/user", (url) => fetchWithToken(url, token));
```

token 变了但 key 没变，SWR 认为还是同一份数据，直接给缓存。正确做法是把参数放进数组 key，fetcher 按原样收到整个数组：

```js
const { data: user } = useSWR(["/api/user", token], ([url, token]) =>
  fetchWithToken(url, token)
);
```

判断标准其实就一条：影响返回结果的输入，全都要进 key。分页参数、筛选条件、语言、token，漏一个就是串数据，而且这种 bug 只在参数变化时出现，特别难查。

## mutate：改缓存

数据改完之后缓存怎么更新，有两个入口。bound mutate 是 useSWR 返回的，只改当前 key，不用传 key；global mutate 从 useSWRConfig 拿或者直接 import，能改任意 key，适合在别的组件里更新数据。

下面的代码是 bound mutate 的典型用法：先请求服务端更新，再把本地缓存改成新值并触发重新验证：

```jsx
import useSWR from "swr";

function Profile() {
  const { data, mutate } = useSWR("/api/user", fetcher);

  const handleClick = async () => {
    const newName = data.name.toUpperCase();
    await requestUpdateUsername(newName);
    mutate({ ...data, name: newName });
  };

  return (
    <div>
      <h1>My name is {data.name}.</h1>
      <button onClick={handleClick}>Uppercase my name!</button>
    </div>
  );
}
```

mutate 不带数据调用时只做重新验证。注销场景就是这样：cookie 清掉之后 `mutate("/api/user")`，所有用这个 key 的组件重新请求，拿到未登录状态。

有个坑要注意：如果没有任何已挂载的组件在用这个 key，global mutate 只传 key 调用不会有任何效果，因为没人订阅这份数据，更新缓存没有意义。想预热缓存得传数据进去，或者确认组件已经挂载。

## useSWRMutation：手动触发的写操作

useSWR 是自动触发的读请求，POST、PUT 这类写操作不该自动发，这个时候用 useSWRMutation，它只在调用 trigger 时才执行：

```jsx
import useSWRMutation from "swr/mutation";

async function sendRequest(url, { arg }) {
  return fetch(url, {
    method: "POST",
    body: JSON.stringify(arg),
  }).then((res) => res.json());
}

function App() {
  const { trigger, isMutating } = useSWRMutation("/api/user", sendRequest);

  return (
    <button
      disabled={isMutating}
      onClick={async () => {
        try {
          const result = await trigger({ username: "johndoe" });
        } catch (e) {
          // 错误处理
        }
      }}
    >
      Create User
    </button>
  );
}
```

mutate 和 useSWRMutation 的分工：mutate 管缓存，重新验证或者直接改本地值；useSWRMutation 管远程写操作，手动触发、带参数、有 isMutating 状态。两者经常配合，trigger 成功后 mutate 相关 key 刷新列表。isMutating 记得绑到按钮 disabled 上，不然用户连点两次发两个 POST。

## 乐观更新和错误回滚

等请求回来再更新界面，点赞、改名这种操作会感觉慢半拍。乐观更新是先把本地数据改成预期结果，请求在后台发，失败了再回滚。下面的代码用 mutate 的 optimisticData 选项：

```js
const clickHandle = async () => {
  const newName = data.name.toUpperCase();
  const user = { ...data, name: newName };
  const options = {
    optimisticData: user,
    rollbackOnError(error) {
      // 超时中止不算失败，不回滚
      return error.name !== "AbortError";
    },
  };
  mutate("/api/user", updateFn(user), options);
};
```

rollbackOnError 可以传布尔值，也可以传函数按错误类型决定。超时这类情况请求可能已经到服务端了，回滚反而把正确状态盖掉，所以上面把 AbortError 排除。useSWRMutation 的 trigger 也支持同样的选项，optimisticData 还能传函数拿到当前数据再算新值。

边界在于乐观更新只适合结果可预测的操作：改名、点赞、切换开关。结果依赖服务端计算的，比如提交订单拿到订单号，乐观地编一个假数据只会闪一下再变，反而更怪，这种就老实等响应加 loading 状态。

## 错误重试

请求失败 SWR 默认用指数退避重试，间隔越来越长，不会把服务端打爆。但是 404 这种错误重试多少次都是 404，这个时候用 onErrorRetry 自定义：

```js
useSWR("/api/user", fetcher, {
  onErrorRetry: (error, key, config, revalidate, { retryCount }) => {
    if (error.status === 404) return; // 404 不重试
    if (retryCount >= 10) return; // 最多重试 10 次
    setTimeout(() => revalidate({ retryCount }), 5000); // 5 秒后重试
  },
});
```

重试上限一定要设，无限重试在服务端挂掉时就是自己给自己做压力测试，移动端还费电。

## 和 ahooks useRequest 比

SWR 和 ahooks 的 useRequest 都能管请求，取向不同。SWR 围绕 key 缓存和重新验证，API 精简，多个组件共享同一份数据、切页面回来自动刷新是它的强项。useRequest 是更完整的请求管理，手动触发、防抖节流、轮询、loading delay 都内置，配置项多得多。数据以读为主、跨组件共享多的选 SWR；请求以表单提交、搜索防抖这类交互为主的选 useRequest。其实两者可以共存，读用 SWR，写和复杂交互用 useRequest，别在同一个接口上混用两套缓存就行。

最后说适用边界：SWR 管的是服务端状态的缓存和同步，它不是状态管理库。弹窗开关、选中项、表单草稿这类纯客户端状态放 useState 或 store，塞进 SWR 的 key 里只会把缓存搅乱。反过来，把接口数据手动塞进 Redux 再自己同步失效，也是绕远路，这正是 SWR 替掉的那部分工作。
