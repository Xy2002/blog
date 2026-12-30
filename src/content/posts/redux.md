---
author: Marshall
pubDatetime: 2026-04-12T13:27:08Z
title: "Redux"
slug: redux
featured: false
draft: false
tags:
  - React
description: "它以集中式 Store（centralized store）的方式对整个应用中使用的状态进行集中管理，其规则确保状态只能以可预测的方式更新。"
---

## Redux

### Redux 是什么？

**Redux 是一个使用叫做 "action" 的事件来管理和更新应用状态的模式和工具库。**

它以集中式 Store（centralized store）的方式对整个应用中使用的状态进行集中管理，其规则确保状态只能以可预测的方式更新。

### Redux 三大原则

1. 单一确定来源：整个应用的数据存在单个存储的对象中
2. 状态是只读的：改变状态的唯一方式是通过 action，action 描述对象发生了什么
3. 使用纯函数修改：要指定状态树如何通过操作进行转换，通过编写纯 reducer 函数

> 纯函数：1.如果函数的调用参数相同，则永远返回相同的结果。 它不依赖于程序执行期间函数外部任何状态或数据的变化，必须只依赖于其输入参数。 2. 该函数不会产生任何可观察的副作用，例如网络请求，输入和输出设备或 mutation

### Redux 核心：createStore

```JavaScript
//简化的createStore函数
function createStore(reducer) {
    var state;
    var listeners = []

    function getState() {
        return state
    }

    function subscribe(listener) {
        listeners.push(listener)
        return function unsubscribe() {
            var index = listeners.indexOf(listener)
            listeners.splice(index, 1)
        }
    }

    //createStore 内部的dispatch函数只需调用reducer函数，并保存其返回的值。
    function dispatch(action) {
        state = reducer(state, action)
        listeners.forEach(listener => listener())
    }

    dispatch({})

    return { dispatch, subscribe, getState }
}
```

### 基础示例

```JavaScript
import { createStore } from 'redux'

/**
 * 这是一个 reducer 函数：接受当前 state 值和描述“发生了什么”的 action 对象，它返回一个新的 state 值。
 *
 * Redux state 应该只包含普通的 JS 对象、数组和原语。
 * 根状态值通常是一个对象。 重要的是，不应该改变 state 对象，而是在 state 发生变化时返回一个新对象。
 *
 */
function counterReducer(state = { value: 0 }, action) {
  switch (action.type) {
    case 'counter/incremented':
      return { value: state.value + 1 }
    case 'counter/decremented':
      return { value: state.value - 1 }
    default:
      return state
  }
}

// 创建一个包含应用程序 state 的 Redux store。
// 它的 API 有 { subscribe, dispatch, getState }.
let store = createStore(counterReducer)

// 改变内部状态的唯一方法是 dispatch 一个 action。
// 这些 action 可以被序列化、记录或存储，然后再重放。
store.dispatch({ type: 'counter/incremented' })
// {value: 1}
store.dispatch({ type: 'counter/incremented' })
// {value: 2}
store.dispatch({ type: 'counter/decremented' })
// {value: 1}
```

从这个例子可以看出，在更新状态时，需要用 action 去描述发生了什么，而不是直接去修改 state，然后再编写 reducer 函数，去决定如何基于 action 更新状态树

### 术语解释

#### Action

**action** 是一个具有 `type` 字段的普通 JavaScript 对象。**你可以将 action 视为描述应用程序中发生了什么的事件。**

该`type`字段应该是一个字符串，为该操作提供一个描述性名称，例如`"todos/todoAdded"`。我们通常将类型字符串写为`"domain/eventName"`，其中第一部分是该操作所属的功能或类别，第二部分是发生的具体事件。

#### Action Creator

**action creator** 是一个创建并返回一个 action 对象的函数。它的作用是让你不必每次都手动编写 action 对象：

```JavaScript
const addTodo = text => {
  return {
    type: 'todos/todoAdded',
    payload: text
  }
}
```

#### Reducer

**reducer** 是一个函数，接收当前的 `state` 和一个 `action` 对象，必要时决定如何更新状态，并返回新状态。函数签名是：`(state, action) => newState`。 **你可以将 reducer 视为一个事件\*\***监听器\***\*，它根据接收到的 action（事件）类型处理事件。**

> Reducer 的核心理念：
>
> -   仅使用 `state` 和 `action` 参数计算新的状态值
> -   禁止直接修改 `state`。必须通过复制现有的 `state` 并对复制的值进行更改的方式来做 *不可变更新（immutable updates）*。
> -   禁止任何异步逻辑、依赖随机值或导致其他"副作用"的代码
> 
> 总结：也就是说，Reducer 必须是纯函数，并且不能直接修改 State，并且不能有异步，不能产生副作用

#### Dispatch

Redux store 有一个方法叫 `dispatch`。**更新 state 的唯一方法是调用** **`store.dispatch()`** **并传入一个 action 对象**。 例如：`store.dispatch({ type: 'counter/increment' })`

#### Selector

**Selector** 函数可以从 store 状态树中提取指定的片段。随着应用变得越来越大，会遇到应用程序的不同部分需要读取相同的数据，selector 可以避免重复这样的读取逻辑：

```JavaScript
const selectCounterValue = state => state.value

const currentValue = selectCounterValue(store.getState())
console.log(currentValue)
```

### Redux 数据流

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=YTYzNWY0ZDE5YWE1NWRhNmVmZjMwYmU3MzE0OTRkMmNfcklMa2FyeVhRU2paMFBoRjVleThiZThxY1hPRGg0V2lfVG9rZW46T3ZHN2JTZkFrb09zWjV4NDZXUWNLS29wbmZnXzE3NDcwMzczMTk6MTc0NzA0MDkxOV9WNA)

## Redux Toolkit

Redux Toolkit 包旨在成为编写 Redux 逻辑的标准方法。它最初是为了帮助解决有关 Redux 的三个常见问题而创建的：

-   配置 Redux 存储太复杂
-   我必须添加很多包才能让 Redux 做任何有用的事情
-   Redux 需要太多样板代码

### apis

-   `configureStore()`：封装 createStore，提供简化的配置选项和良好的默认值。它能自动组合你的 slice reducer，添加你提供的任何 Redux 中间件，默认包含 redux-thunk，并能使用 Redux DevTools 扩展。
-   `createReducer()`: 提供一个由 action type 到 case reducer 函数的查找表，而不是编写 switch 语句。此外，它会自动使用 immer 库让你用普通的可变代码编写更简单的不可变更新，就像 `state.todos[3].completed = true` 这样。
-   `createAction()`：为给定的 action type 字符串生成一个 action creator 函数。函数本身定义了 toString()，因此可以用它代替类型常量。
-   `createSlice()`：接受一个 reducer 函数对象、一个 slice name 和一个初始状态值，并自动生成一个 slice reducer 以及相应的 action creator 和 action type。
-   `createAsyncThunk()`：接受一个 action type 字符串和一个返回 Promise 的函数，并根据该 Promise 生成一个可分派 `pending/fulfilled/rejected` action type 的 thunk。
-   `createEntityAdapter()`：生成一组可重用的 reducers 和 selector，用于管理存储中的规范化数据

### Example: 怎么使用 Redux Toolkit

#### 创建 Store

```JavaScript
// app/store.js
import { configureStore } from '@reduxjs/toolkit'
import counterReducer from '../features/counter/counterSlice'

// configureStore 要求我们传入一个 reducer 参数
export default configureStore({
  reducer: {
    counter: counterReducer
  }
})
```

##### Redux Slice

> **"slice" 是应用中单个功能的 Redux** **reducer** **逻辑和 action 的集合, 通常一起定义在一个文件中。该名称来自于将根 Redux 状态对象拆分为多个状态 "slice"。**

```JavaScript
// app/store.js
import { configureStore } from '@reduxjs/toolkit'
import usersReducer from '../features/users/usersSlice'
import postsReducer from '../features/posts/postsSlice'
import commentsReducer from '../features/comments/commentsSlice'

export default configureStore({
  reducer: {
    users: usersReducer,
    posts: postsReducer,
    comments: commentsReducer
  }
})
```

例子中，`state.users`，`state.posts`，和 `state.comments` 均是 Redux state 的一个 独立的 "slice"。由于 `usersReducer` 负责更新 `state.users` slice，我们将其称为 "slice reducer" 函数。

补充： Redux store 需要在创建时传入一个 "root reducer" 函数。因此，如果我们有许多不同的 slice reducer 函数，我们如何获得单个 root reducer，以及它如何定义 Redux store 中 state 的内容呢？

Redux 有一个名为 `[combineReducers](https://cn.redux.js.org/api/combinereducers)` 的函数，它会自动为我们执行此操作。它接受一个全是 slice reducer 的对象作为其参数，并返回一个函数，该函数在调度操作时调用每个 slice reducer。每个 slice reducer 的结果都组合成一个对象作为最终结果。我们可以使用 `combineReducers` 做和前面例子一样的事情：

```JavaScript
const rootReducer = combineReducers({
  users: usersReducer,
  posts: postsReducer,
  comments: commentsReducer
})
```

当我们将 slice reducer 的对象传递给 `configureStore` 时，它会将这些对象传递给 `combineReducers` 以便我们生成根 reducer。

正如我们之前看到的，你也可以直接传递一个 reducer 函数作为 `reducer` 参数：

```JavaScript
const store = configureStore({
  reducer: rootReducer
})
```

#### 创建 Slice Reducer 和 Action

```JavaScript
// features/counter/counterSlice.js
import { createSlice } from '@reduxjs/toolkit'

export const counterSlice = createSlice({
  name: 'counter',
  initialState: {
    value: 0
  },
  reducers: {
    increment: state => {
      // Redux Toolkit 允许我们在 reducers 写 "可变" 逻辑。
      // 并不是真正的改变 state 因为它使用了 immer 库
      // 当 immer 检测到 "draft state" 改变时，会基于这些改变去创建一个新的
      // 不可变的 state
      state.value += 1
    },
    decrement: state => {
      state.value -= 1
    },
    incrementByAmount: (state, action) => {
      state.value += action.payload
    }
  }
})

export const { increment, decrement, incrementByAmount } = counterSlice.actions

export default counterSlice.reducer
```

`createSlice` 会自动生成与我们编写的 reducer 函数同名的 action creator。例如：`counterSlice.actions.increment()`

#### 用 Thunk 编写异步逻辑

> 什么是 Thunk?
>
> thunk 是一个包装表达式以延迟其计算的函数[。](https://en.wikipedia.org/wiki/Thunk)
>
> ```JavaScript
> // calculation of 1 + 2 is immediate
> // x === 3
> let x = 1 + 2
> // calculation of 1 + 2 is delayed
> // foo can be called later to perform the calculation
> // foo is a thunk!
> let foo = () => 1 + 2
> ```

**thunk** 是一种特定类型的 Redux 函数，可以包含异步逻辑。Thunk 是使用两个函数编写的：

-   一个内部 thunk 函数，它以 `dispatch` 和 `getState` 作为参数
-   外部创建者函数，它创建并返回 thunk 函数

```JavaScript
// features/counter/counterSlice.js

// 下面这个函数就是一个 thunk ，它使我们可以执行异步逻辑
// 你可以 dispatched 异步 action `sotre.dispatch(incrementAsync(10))` 就像一个常规的 action
// 调用 thunk 时接受 `dispatch` 函数作为第一个参数
// 当异步代码执行完毕时，可以 dispatched actions
export const incrementAsync = amount => dispatch => {
  setTimeout(() => {
    dispatch(incrementByAmount(amount))
  }, 1000)
}

// 外部的 thunk creator 函数
const fetchUserById = userId => {
  // 内部的 thunk 函数
  return async (dispatch, getState) => {
    try {
      // thunk 内发起异步数据请求
      const user = await userAPI.fetchById(userId)
      // 但数据响应完成后 dispatch 一个 action
      dispatch(userLoaded(user))
    } catch (err) {
      // 如果过程出错，在这里处理
    }
  }
}
```

补充：

上文说到我们不允许在 reducer 中放置任何类型的异步逻辑。但是，这种逻辑必须存在于某个地方。

如果我们可以访问 Redux 的 store，我们可以编写一些异步代码并在完成后调用 `store.dispatch()`：

```JavaScript
const store = configureStore({ reducer: counterReducer })

// warning: 在真正的 Redux 应用程序中，我们不允许将 store 导入到其他文件中
setTimeout(() => {
  store.dispatch(increment())
}, 250)
```

Redux 的 store 可以使用 "middleware" 进行扩展，中间件是一种可以添加额外功能的附加组件或插件。使用中间件的最常见原因是让你编写具有异步逻辑的代码，但同时仍能与 store 对话。他们还可以修改 store，以便我们可以调用 `dispatch()` 并传入普通 action 对象*以外*的值，例如函数或 Promise。

Redux Thunk 中间件修改了 store 以让你将函数传递给 `dispatch`。事实上，代码很短，只有下面几行：

```JavaScript
const thunkMiddleware =
  ({ dispatch, getState }) =>
  next =>
  action => {
    if (typeof action === 'function') {
      return action(dispatch, getState)
    }

    return next(action)
  }
```

它先判断传入 `dispatch` 的 action 是函数还是对象。如果是一个函数，则调用函数，并返回结果。否则，传入的是普通 action 对象，就把这个 action 传递给 store 处理。

这就让我们可以用一种方法来处理同步或者异步方法，同时仍然可以调用 `dispatch` 和 `getState`。

![image.png](https://bucket.naiquoy.com/2025/05/f08d6f6666c9b7215c511e578afbbfd1.png)

再补充一个例子：

```JavaScript
// 如果没有用Thunk Middleware
// action creator
function loadData(dispatch, userId) { // needs to dispatch, so it is first argumentreturn fetch(`http://data.com/${userId}`)
    .then(res => res.json())
    .then(
      data => dispatch({ type: 'LOAD_DATA_SUCCESS', data }),
      err => dispatch({ type: 'LOAD_DATA_FAILURE', err })
    );
}//

  loadData(this.props.dispatch, this.props.userId); // don't forget to pass dispatch

// 如果使用了Thunk Middleware
// action creator
function loadData(userId) {
  return dispatch => fetch(`http://data.com/${userId}`) // Redux Thunk handles these
    .then(res => res.json())
    .then(
      data => dispatch({ type: 'LOAD_DATA_SUCCESS', data }),
      err => dispatch({ type: 'LOAD_DATA_FAILURE', err })
    );
}
  this.props.dispatch(loadData(this.props.userId)); // dispatch like you usually do
```

LoadingMiddleware 示例

````JavaScript
const {createRoot} = ReactDOM
const { createStore, applyMiddleware, combineReducers } = Redux;
const { Provider, useSelector, useDispatch } = ReactRedux

const thunkMiddleware =
  ({ dispatch, getState }) =>
  next =>
  action => {
    console.log('thunkMiddleware 被调用,此时的action为',action)
    if (typeof action === 'function') {
      return action(dispatch, getState)
    }

    return next(action)
  }

// 中间件：自动处理 loading 状态
const loadingMiddleware = store => next => action => {
    console.log('loadingMiddleware 被调用,此时的action为',action)

  if (action.type === 'fetch/fetchStart') {
    store.dispatch({type: 'loading/loadingStart'})
  }

  if (action.type === 'fetch/fetchSuccess') {
    store.dispatch({type: 'loading/loadingEnd'})
  }

  return next(action);
};

// 数据 Reducer
const dataReducer = (state = null, action) => {
  switch (action.type) {
    case 'fetch/fetchSuccess':
      return action.payload;
    default:
      return state;
  }
};

// Loading Reducer
const loadingReducer = (state = false, action) => {
  switch (action.type) {
    case 'loading/loadingStart':
      return true;
    case 'loading/loadingEnd':
      return false;
    default:
      return state;
  }
};

const rootReducer = combineReducers({
  data: dataReducer,
  loading: loadingReducer,
});

// 创建 store
const store = createStore(
  rootReducer,
  applyMiddleware(thunkMiddleware,loadingMiddleware)
);

// 异步操作的 action
const fetchData = () => (dispatch) => {
  dispatch({ type: 'fetch/fetchStart' });
  setTimeout(() => {
    dispatch({ type: 'fetch/fetchSuccess', payload: 'Fetched Data!' });
  }, 1000);
};

// 定义 React 组件
const App = () => {
  const dispatch = useDispatch();
  const data = useSelector((state) => state.data);
  const loading = useSelector((state) => state.loading);

  return (
    <div>
      {loading ? <div>Loading…</div> : <div>Data: {data}</div>}
      <button onClick={() => dispatch(fetchData())}>Fetch Data</button>
    </div>
  );
};

const root = createRoot(document.getElementById("root"));

// 渲染应用
root.render(
  <Provider store={store}>
    <App />
  </Provider>
);```

## React-Redux

React Redux 是 Redux 的官方 React UI 绑定层。它能让你的 React 组件从 Redux 存储中读取数据，并向存储分派操作以更新状态。

### 使用

1. 创建存储后，将 App 组件用 Provider 包裹起来，透传 Store

```JavaScript
// src/app.js

import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import App from './App'
import store from './app/store'
import { Provider } from 'react-redux'

// As of React 18
const root = ReactDOM.createRoot(document.getElementById('root'))

// 在 <App> 周围添加 <Provider>，并将存储作为Props传递
root.render(
  <Provider store={store}>
    <App />
  </Provider>
)
````

1. 使用 useSelector 从存储中读取数据，并使用 useDispatch 派发动作。

```JavaScript
// features/counter/Counter.js

import React from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { decrement, increment } from './counterSlice'
import styles from './Counter.module.css'

export function Counter() {
  const count = useSelector((state) => state.counter.value)
  const dispatch = useDispatch()

  return (
    <div>
      <div>
        <button
          aria-label="Increment value"
          onClick={() => dispatch(increment())}
        >
          Increment
        </button>
        <span>{count}</span>
        <button
          aria-label="Decrement value"
          onClick={() => dispatch(decrement())}
        >
          Decrement
        </button>
      </div>
    </div>
  )
}
```

### Connect Api

React Redux 提供了一个 connect 函数，用于从 Redux 存储中读取值（并在存储更新时重新读取值）。

connect 函数有两个参数，均为可选参数：

-   mapStateToProps：每次存储状态发生变化时都会调用。它会接收整个存储状态，并返回该组件所需的数据对象。
-   mapDispatchToProps：这个参数可以是一个函数，也可以是一个对象。

```JavaScript
import { connect } from 'react-redux';

const mapStateToProps = (state: any) => ({
  value: state.someReducer.value
});

const mapDispatchToProps = (dispatch: any) => ({
  setValue: (value: number) => dispatch({ type: 'SET_VALUE', payload: value })
});

const MyComponent = (props: any) => (
  <div>
    <button onClick={() => props.setValue(props.value + 1)}>Increase</button>
    <p>{props.value}</p>
  </div>
);

export default connect(mapStateToProps, mapDispatchToProps)(MyComponent);
```

### Hooks

#### useSelector()

> 使用选择器函数从 Redux 存储状态中提取数据，以便在此组件中使用。
>
> 选择器函数应该是纯粹的，因为它有可能在任意时间点被多次执行。

选择器将以整个 Redux 存储状态作为唯一参数调用。选择器可以返回任何值，包括直接返回嵌套在状态中的值，或派生新值。选择器的返回值将用作 `useSelector()` 钩子的返回值。

每当函数组件渲染时，都会运行选择器（除非其引用自上次组件渲染后未发生变化，这样钩子就能返回缓存结果，而无需重新运行选择器）。 useSelector() 还会订阅 Redux 存储，并在派发 Action 时运行选择器。

暂时无法在飞书文档外展示此内容

> 派发操作时，useSelector() 将对上一个选择器结果值和当前结果值进行引用比较。如果两者不同，组件将被强制重新渲染。默认情况下，useSelector() 使用严格的 === 引用相等检查，而不是浅层相等检查

##### 与 connect 的比较

-   选择器可以返回任何结果值，而不仅仅是一个对象。
-   选择器通常应该只返回一个值，而不是一个对象。如果要返回对象或数组，请确保使用 memoized 选择器，以避免不必要的重新读取。
-   选择器函数不接收 ownProps 参数。不过，可以通过闭包或使用柯里化选择器来使用 Props。
-   您可以使用 equalityFn 选项自定义比较行为

针对第三点的例子：

```JavaScript
// 闭包
const MyComponent = (props: { userId: number }) => {
  const user = useSelector((state: RootState) => state.users[props.userId]);
  // ...
};

//柯里化选择器
const makeGetUserById = () => (state: RootState, userId: number) => state.users[userId];

const MyComponent = (props: { userId: number }) => {
  const getUserById = makeGetUserById();
  const user = useSelector((state: RootState) => getUserById(state, props.userId));
  // ...
};
```

##### 性能

如前所述，默认情况下，useSelector() 会在 dispatch action 后运行选择器函数时对所选值进行引用相等比较，只有在所选值发生变化时才会导致组件重新渲染。不过，与 connect() 不同的是，useSelector() 不会阻止组件因父组件重新渲染而重新渲染，即使组件的 props 没有发生变化也是如此。如果需要进一步优化性能，可以考虑用 React.memo() 封装函数组件。

#### useDispatch()

此钩子会返回 Redux 存储中调度函数的引用。可以根据需要使用它来 dispatch actions。

```JavaScript
import React from 'react'
import { useDispatch } from 'react-redux'

export const CounterComponent = ({ value }) => {
  const dispatch = useDispatch()

  return (
    <div>
      <span>{value}</span>
      <button onClick={() => dispatch({ type: 'increment-counter' })}>
        Increment counter
      </button>
    </div>
  )
}
```

在使用 dispatch 将回调传递给子组件时，有时可能希望使用 useCallback 将其 memoize。如果子组件正试图使用 React.memo() 或类似方法优化呈现行为，这样就可以避免因回调引用发生变化而对子组件造成不必要的呈现。

```JavaScript
 import React, { useCallback } from 'react'
 import { useDispatch } from 'react-redux'

 export const CounterComponent = ({ value }) => {
   const dispatch = useDispatch()
   const incrementCounter = useCallback(
     () => dispatch({ type: 'increment-counter' }),
     [dispatch]
   )

   return (
     <div>
       <span>{value}</span>
       <MyIncrementButton onIncrement={incrementCounter} />
     </div>
   )
 }

 export const MyIncrementButton = React.memo(({ onIncrement }) => (
   <button onClick={onIncrement}>Increment counter</button>
 ))
```
