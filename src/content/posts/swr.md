---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "swr"
slug: swr
featured: false
draft: false
tags:
  - React
description: "使用 SWR，组件将会不断地、自动获得最新数据流。 UI 也会一直保持快速响应。"
---

使用 SWR，组件将会**不断地**、**自动**获得最新数据流。 UI 也会一直保持**快速响应**。

"SWR" 这个名字来自于 `stale-while-revalidate`：一种由 [HTTP RFC 5861](https://tools.ietf.org/html/rfc5861) 推广的 HTTP 缓存失效策略。这种策略首先从缓存中返回数据（过期的），同时发送 fetch 请求（重新验证），最后得到最新数据。

## useSWR

这是 SWR 的基本 API。这里的 `fetcher` 是一个异步函数，它 **接受** SWR 的 **`key`** 并返回数据。

```JavaScript
const { data, error, isLoading, isValidating, mutate } = useSWR(key, fetcher, options)
```

### 参数

-   `key`: 请求的唯一 key string（或者是 function / array / null）
-   `fetcher`:（*可选*）一个请求数据的 Promise 返回函数
-   `options`:（*可选*）该 SWR hook 的选项对象

### 返回值

-   `data`: 通过 `fetcher` 用给定的 key 获取的数据（如未完全加载，返回 undefined）
-   `error`: `fetcher` 抛出的错误（或者是 undefined）
-   `isLoading`: 是否有一个正在进行中的请求且当前没有"已加载的数据"。预设数据及之前的数据不会被视为"已加载的数据"
-   `isValidating`: 是否有请求或重新验证加载
-   `mutate(data?, options?)`: 更改缓存数据的函数

## features

### 数据请求

```TypeScript
import fetch from 'unfetch'

const fetcher = url => fetch(url).then(r => r.json())

function App () {
  const { data, error } = useSWR('/api/data', fetcher)
  // …
}
```

### 自动重新请求

你可以通过设置 [refreshInterval](https://swr.vercel.app/zh-CN/docs/api) 值来启用它：

```TypeScript
useSWR('/api/todos', fetcher, { refreshInterval: 1000 })
```

### 有条件的请求

#### 按需请求

使用 `null` 或传一个函数作为 `key` 来有条件地请求数据。如果函数抛出错误或返回 falsy 值，SWR 将不会启动请求。

```TypeScript
// 有条件的请求
const { data } = useSWR(shouldFetch ? '/api/data' : null, fetcher)

// …或返回一个 falsy 值
const { data } = useSWR(() => shouldFetch ? '/api/data' : null, fetcher)

// … 或在 user.id 未定义时抛出错误
const { data } = useSWR(() => '/api/data?uid=' + user.id, fetcher)
```

#### 依赖请求

SWR 还允许请求依赖于其他数据的数据。当需要一段动态数据才能进行下一次数据请求时，它可以确保最大程度的并行性（avoiding waterfalls）以及串行请求。

```TypeScript
function MyProjects () {
  const { data: user } = useSWR('/api/user')
  const { data: projects } = useSWR(() => '/api/projects?uid=' + user.id)
  // 传递函数时，SWR 会用返回值作为 `key`。
  // 如果函数抛出错误或返回 falsy 值，SWR 会知道某些依赖还没准备好。
  // 这种情况下，当 `user`未加载时，`user.id` 抛出错误

  if (!projects) return 'loading…'
  return 'You have ' + projects.length + ' projects'
}
```

### key 传入多个参数

在某些场景中，向 `fetcher` 函数传递多个参数（可以是任何值或对象）非常有用。例如授权请求：

```TypeScript
useSWR('/api/user', url => fetchWithToken(url, token))
```

这是 **错误的**。 因为数据的标识符（也是缓存 key）是 `'/api/user'`，所以即使 `token` 变了，SWR 仍然会使用相同的 key 并返回错误的数据。

相反，你可以使用一个 **数组** 作为参数 `key`，它包含 `fetcher` 的多个参数：

```TypeScript
const { data: user } = useSWR(['/api/user', token], ([url, token]) => fetchWithToken(url, token))
```

`fetcher` 函数会按原样接受 `key` 参数，并且缓存 `key` 也将与整个 `key` 参数相关联。在上面的例子中，`url` 和 `token` 都与缓存 `key` 相关联。

### Mutation & **Revalidation**

#### mutate

在 SWR 中，数据通常通过钩子（如 `useSWR`）与缓存同步，但有时你可能想要在不重新获取数据的情况下，直接修改缓存中的值。这在某些场景下很有用，例如当用户执行某些操作后，你知道数据会以特定方式更改时。使用 `mutate` 可以让你即时更新 UI，然后在后台重新验证数据。

有两种方法可以使用 mutate API 来改变数据：可以改变任何键的全局 mutate API、只能改变相应 SWR 钩子数据的绑定 mutate API。

##### Global mutate

获取全局 mutator 的推荐方法是使用 useSWRConfig 钩子：

```JavaScript
import { useSWRConfig } from "swr"

function App() {
  const { mutate } = useSWRConfig()
  mutate(key, data, options)
}
```

还可以在全局范围内导入它：

```JavaScript
import { mutate } from "swr"

function App() {
  mutate(key, data, options)
}
```

如果没有使用相同键的挂载的 SWR 钩子，调用全局 mutator 仅用键参数不会有任何效果。因为如果没有任何组件使用该键来获取数据，更新缓存和重新验证可能是没有意义的。

##### Bound mutate

Bound mutate 是使用数据对当前 key 进行改变的捷径。该 key 与传递给 useSWR 的 key 绑定，并接收 data 作为第一个参数。在功能上等同于上一节中的全局 mutate 函数，但不需要参数 key：

```JavaScript
import useSWR from 'swr'

function Profile () {
  const { data, mutate } = useSWR('/api/user', fetcher)
  // 为了高亮写成这样
  const handleClick = async () => {
        const newName = data.name.toUpperCase()
        // 向API发送请求以更新数据
        await requestUpdateUsername(newName)
        // 立即更新本地数据并重新验证（重新请求）
        // 注意：使用 useSWR 的 mutate 时不需要键，因为它是预绑定的
        mutate({ …data, name: newName })
  }
  return (
    <div>
      <h1>My name is {data.name}.</h1>
      <button onClick={handleClick}>Uppercase my name!</button>
    </div>
  )
}
```

##### 重新请求

当您调用 `mutate(key)`（或用绑定的 mutate API 调用 `mutate()`）而不带任何数据时，它将触发重新验证（将数据标记为过期并触发重新获取）资源。此示例演示了如何在用户点击"注销"按钮时自动重新获取登录信息（例如，在`<Profile/>`内）：

```JavaScript
import useSWR, { useSWRConfig } from 'swr'

function App () {
  const { mutate } = useSWRConfig()

  return (
    <div>
      <Profile />
      <button onClick={() => {
        // set the cookie as expired
        document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;'

        // tell all SWRs with this key to revalidate
        mutate('/api/user')
      }}>
        Logout
      </button>
    </div>
  )
}
```

##### 参数

-   `key`: 和`useSWR`的`key`相同, 但函数的行为类似于[过滤函数](https://swr.vercel.app/docs/mutation#mutate-multiple-items)
-   `data`: 更新客户端缓存的数据，或用于远程数据更改的异步函数
-   `options`: 可选对象

##### 返回值

`mutate`返回数据参数已解析的结果。传递给 `mutate`的函数将返回更新后的数据，用于更新相应的缓存值。如果在执行函数时出现错误，则会抛出错误，以便进行适当处理。

```JavaScript
try {
  const user = await mutate('/api/user', updateUser(newUser))
} catch (error) {
  // Handle an error while updating the user here
}
```

#### `useSWRMutation`

SWR 还提供了 `useSWRMutation` 作为一个远程数据更改的 hook。远程数据更改只能手动触发，而不像 `useSWR` 那样会自动触发。

此外，该 hook 不会与其他 `useSWRMutation`hook 共享状态。

```JavaScript
import useSWRMutation from 'swr/mutation'

// Fetcher implementation.
// The extra argument will be passed via the `arg` property of the 2nd parameter.
// In the example below, `arg` will be `'my_token'`
async function updateUser(url, { arg }: { arg: string }) {
  await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${arg}`
    }
  })
}

function Profile() {
  // A useSWR + mutate like API, but it will not start the request automatically.
  const { trigger } = useSWRMutation('/api/user', updateUser, options)

  return <button onClick={() => {
    // Trigger `updateUser` with a specific argument.
    trigger('my_token')
  }}>Update User</button>
}
```

##### 参数

-   `key`: 与`[mutate](https://swr.vercel.app/docs/mutation#mutate)`相同`key`
-   `fetcher(key, { arg })`：用于远程数据更改的异步函数
-   `options`：可选对象

##### 返回值

-   `data`: 从 `fetcher`返回的给定键的数据
-   `error`: 由 `fetcher`引发的错误（或未定义的错误）
-   `trigger(arg, options)`: 触发远程数据更改的函数
-   `reset`: 重置状态（`data`, `error`, `isMutating`）的函数
-   `isMutating`: 如果正在发生远程数据更改

##### 例子

```JavaScript
import useSWRMutation from 'swr/mutation'

async function sendRequest(url, { arg }: { arg: { username: string }}) {
  return fetch(url, {
    method: 'POST',
    body: JSON.stringify(arg)
  }).then(res => res.json())
}

function App() {
  const { trigger, isMutating } = useSWRMutation('/api/user', sendRequest, /* options */)

  return (
    <button
      disabled={isMutating}
      onClick={async () => {
        try {
          const result = await trigger({ username: 'johndoe' }, /* options */)
        } catch (e) {
          // error handling
        }
      }}
    >
      Create User
    </button>
  )
}
```

`mutate`和 `useSWRMutation`都是 SWR 库中用于更改远程数据及相关缓存的 API。它们的主要区别在于使用方式和触发时机。`mutate` 是一个全局 API，可以更改任何 key 的数据，而 `useSWRMutation`是一个钩子，只能更改对应 SWR hook 的数据。此外，`mutate`主要用于重新获取资源（例如 GET 请求）或更新其本地值，而不是实际触发对数据库或服务器上的值进行更新。而 `useSWRMutation`的概念与能够更新远程数据（例如 POST 和 PUT 请求）有关。

### 乐观更新

在许多情况下，对数据应用本地改变是使改变感觉更快的好方法，因为无需等待远程数据源。使用 `optimisticData` 选项，你可以手动更新你的本地数据，同时等待远程数据更改的完成。搭配 `rollbackOnError` 使用，你还可以控制何时回滚数据。

```JavaScript
import useSWR, { useSWRConfig } from 'swr'

function Profile () {
  const { mutate } = useSWRConfig()
  const { data } = useSWR('/api/user', fetcher)
  const clickHandle = async () => {
        const newName = data.name.toUpperCase()
        const user = { …data, name: newName }
        const options = {
          optimisticData: user,
          rollbackOnError(error) {
            // 如果是超时中止错误，不要回滚
            return error.name !== 'AbortError'
          },
        }

        // 立即更新本地数据
        // 发送请求以更新数据
        // 触发重新验证（重新获取）以确保我们的本地数据是正确的
        mutate('/api/user', updateFn(user), options);
   }
  return (
    <div>
      <h1>My name is {data.name}.</h1>
      <button onClick={clickHandle}>Uppercase my name!</button>
    </div>
  )
}
```

也可以使用 useSWRMutation 和 trigger 创建相同的功能：

```TypeScript
import useSWRMutation from 'swr/mutation'

function Profile () {
  const { trigger } = useSWRMutation('/api/user', updateUserName)
  const clickHandle = async () => {
        const newName = data.name.toUpperCase()

        trigger(newName, {
          optimisticData: user => ({ …user, name: newName }),
          rollbackOnError: true
        })
      }
  return (
    <div>
      <h1>My name is {data.name}.</h1>
      <button onClick={clickHandle}>Uppercase my name!</button>
    </div>
  )
}
```

### 错误回滚

当设置了 `optimisticData`时，有可能在乐观数据展示给用户后，远程数据更改却失败了。在这种情况下，可以利用 `rollbackOnError`将本地缓存还原到之前的状态，以确保用户看到的是正确的数据。

### 错误重试

在出现错误时 SWR 使用[指数退避算法](https://en.wikipedia.org/wiki/Exponential_backoff)重发请求。该算法允许应用从错误中快速恢复，而不会浪费资源频繁地重试。

还可以通过 onErrorRetry `onErrorRetry(err, key, config, revalidate, revalidateOps)` 选项覆盖该行为：

```TypeScript
useSWR('/api/user', fetcher, {
  onErrorRetry: (error, key, config, revalidate, { retryCount }) => {
    // 404 时不重试。
    if (error.status === 404) return

    // 特定的 key 时不重试。
    if (key === '/api/user') return

    // 最多重试 10 次。
    if (retryCount >= 10) return

    // 5秒后重试。
    setTimeout(() => revalidate({ retryCount: retryCount }), 5000)
  }
})
```
