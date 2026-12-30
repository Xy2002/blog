---
author: Marshall
pubDatetime: 2026-04-12T13:27:08Z
title: "Redux"
slug: redux
featured: false
draft: false
tags:
  - React
description: "状态散落在各个组件里、改动来源追不出来时，Redux 把状态收进一个 store，只允许 dispatch action 修改。createStore 核心不到 30 行，日常用 Redux Toolkit 写 slice。"
---

组件一多，状态散落在各个组件里，某个值被谁改的、什么时候改的，查起来很费劲。Redux 的做法是把整个应用的状态收进一个集中式的 store，改状态只能 dispatch 一个 action 描述发生了什么，状态怎么变由 reducer 决定。规则就三条：单一数据源、状态只读、用纯函数 reducer 修改。

纯函数的意思是参数相同结果永远相同，不依赖外部状态，也不产生副作用，网络请求、随机值、直接 mutation 都不能写进 reducer。

## createStore 核心

Redux 核心其实很小。下面的代码是简化版的 createStore：

```js
function createStore(reducer) {
  var state;
  var listeners = [];

  function getState() {
    return state;
  }

  function subscribe(listener) {
    listeners.push(listener);
    return function unsubscribe() {
      var index = listeners.indexOf(listener);
      listeners.splice(index, 1);
    };
  }

  function dispatch(action) {
    state = reducer(state, action);
    listeners.forEach((listener) => listener());
  }

  dispatch({}); // 初始化 state

  return { dispatch, subscribe, getState };
}
```

可以看出 dispatch 做的事情就两件：调用 reducer 算出新 state 保存下来，再通知所有订阅者。没有魔法，剩下的全是约定。

## 基础示例

拿一个计数器试一下。下面的代码里 reducer 只认两种 action，其他情况原样返回 state：

```js
import { createStore } from "redux";

function counterReducer(state = { value: 0 }, action) {
  switch (action.type) {
    case "counter/incremented":
      return { value: state.value + 1 };
    case "counter/decremented":
      return { value: state.value - 1 };
    default:
      return state;
  }
}

let store = createStore(counterReducer);

store.dispatch({ type: "counter/incremented" }); // { value: 1 }
store.dispatch({ type: "counter/incremented" }); // { value: 2 }
store.dispatch({ type: "counter/decremented" }); // { value: 1 }
```

更新状态时用 action 描述发生了什么，而不是直接改 state，然后 reducer 决定怎么基于 action 更新状态树。action 就是一个带 type 字段的普通对象，type 通常写成 `domain/eventName`，比如 `todos/todoAdded`。每次手写 action 对象容易写错，这个时候用 action creator 包一层：

```js
const addTodo = (text) => {
  return {
    type: "todos/todoAdded",
    payload: text,
  };
};
```

读状态则用 selector 从状态树里提取片段。应用大了之后很多地方要读同一份数据，selector 能避免到处重复写读取逻辑：

```js
const selectCounterValue = (state) => state.value;
const currentValue = selectCounterValue(store.getState());
```

但是手写这一套样板代码很多：action type 常量、action creator、switch reducer、不可变更新的展开写法，改一个字段要动好几处。这正是 Redux Toolkit 要解决的问题。

## Redux Toolkit 和 slice

Redux Toolkit 是现在写 Redux 的标准方式，解决三个老问题：配置 store 太复杂、要装一堆包、样板代码太多。常用的 API 就几个：configureStore 封装 createStore 并带好默认中间件和 DevTools，createSlice 自动生成 reducer 和 action creator，createAsyncThunk 处理异步的 pending/fulfilled/rejected。

slice 是单个功能的 reducer 逻辑和 action 的集合，通常写在一个文件里。根状态对象按功能拆成多个 slice，state.users、state.posts、state.comments 各管一段。下面的代码是计数器的 slice：

```js
// features/counter/counterSlice.js
import { createSlice } from "@reduxjs/toolkit";

export const counterSlice = createSlice({
  name: "counter",
  initialState: { value: 0 },
  reducers: {
    increment: (state) => {
      state.value += 1;
    },
    decrement: (state) => {
      state.value -= 1;
    },
    incrementByAmount: (state, action) => {
      state.value += action.payload;
    },
  },
});

export const { increment, decrement, incrementByAmount } =
  counterSlice.actions;
export default counterSlice.reducer;
```

这里 `state.value += 1` 看起来在直接改 state，其实没有。createSlice 内部用了 immer，改的是 draft，immer 检测到 draft 的变化后生成新的不可变 state。createSlice 还会自动生成同名的 action creator，`counterSlice.actions.increment()` 就是 `{ type: "counter/increment" }`，不用再手写 type 字符串。

store 那边把 slice reducer 传给 configureStore 就行，它内部会调用 combineReducers 把各个 slice 拼成根 reducer：

```js
// app/store.js
import { configureStore } from "@reduxjs/toolkit";
import counterReducer from "../features/counter/counterSlice";

export default configureStore({
  reducer: {
    counter: counterReducer,
  },
});
```

## 异步逻辑放哪

reducer 里不能放异步，但是请求总得有个地方写。thunk 就是干这个的：一个延迟执行的函数。Redux Thunk 中间件允许把函数传给 dispatch，函数里能拿到 dispatch 和 getState，异步完再 dispatch 普通 action。

再来看看中间件本身，代码很短：

```js
const thunkMiddleware =
  ({ dispatch, getState }) =>
  (next) =>
  (action) => {
    if (typeof action === "function") {
      return action(dispatch, getState);
    }
    return next(action);
  };
```

判断传进来的是函数还是对象，是函数就调用它，是对象就放行给 store。如果用 thunk 的话，异步 action 写起来和普通 action 一样 dispatch：

```js
export const incrementAsync = (amount) => (dispatch) => {
  setTimeout(() => {
    dispatch(incrementByAmount(amount));
  }, 1000);
};

// 按 userId 拉数据的版本
const fetchUserById = (userId) => {
  return async (dispatch, getState) => {
    try {
      const user = await userAPI.fetchById(userId);
      dispatch(userLoaded(user));
    } catch (err) {
      // 处理错误
    }
  };
};
```

不用 thunk 的话，调用方得自己把 dispatch 传进请求函数里，还不能忘。thunk 把这件事收进了中间件，调用方只管 `dispatch(loadData(userId))`。configureStore 默认就带了 redux-thunk，不用单独装。

不过要注意，thunk 里不要直接 import store 然后调 store.dispatch，真实项目里不允许这么干，dispatch 从参数拿。

## 接到 React 上

React-Redux 是官方绑定层。入口处用 Provider 把 store 透传下去，组件里 useSelector 读数据、useDispatch 派发 action：

```jsx
root.render(
  <Provider store={store}>
    <App />
  </Provider>
);
```

```jsx
// features/counter/Counter.jsx
import { useSelector, useDispatch } from "react-redux";
import { decrement, increment } from "./counterSlice";

export function Counter() {
  const count = useSelector((state) => state.counter.value);
  const dispatch = useDispatch();

  return (
    <div>
      <button onClick={() => dispatch(increment())}>Increment</button>
      <span>{count}</span>
      <button onClick={() => dispatch(decrement())}>Decrement</button>
    </div>
  );
}
```

useSelector 的比较方式有个坑：默认用 `===` 引用相等，不是浅比较。selector 每次返回一个新对象或新数组，比如 `useSelector((state) => state.todos.filter(...))`，引用每次都变，组件就会跟着每次 dispatch 重渲染。解决办法是 selector 只返回单个值，派生数据用 memoized selector 算，或者给 useSelector 传 equalityFn 自定义比较。

还有一个和 connect 的区别：connect 会挡住父组件重渲染带来的子组件重渲染，useSelector 不会。父组件渲染了，子组件照样渲染，props 没变也一样。性能敏感的地方用 React.memo 包一层。connect 现在基本只在老项目里见，mapStateToProps、mapDispatchToProps 那套写法新项目不用再学，hooks 版够了。

useDispatch 返回的 dispatch 引用是稳定的，但是把回调传给 memo 化的子组件时，回调本身每次渲染都是新函数，这个时候用 useCallback 包一下才有效果。

## 和 MobX 比

Redux 和 MobX 是两种完全不同的路子。Redux 状态不可变、单 store、改动必须走 action，换来的是数据流完全可预测，DevTools 能回放每一次 action，中间件生态也成熟，代价是样板代码多、概念多。MobX 允许直接改可观察对象，依赖自动追踪，代码写起来直观得多，但是改动来源不如 action 记录清楚，大型项目里追问题要靠自觉。

状态关系复杂、多人协作、需要审计每一次变更的项目选 Redux；状态以领域模型为主、想少写模板代码的选 MobX。其实很多项目的问题不在选哪个，而在把服务端数据也塞进 store 手动同步，那种数据交给 SWR 这类请求库更合适，store 里只留真正的客户端状态。

最后留一个边界：Redux 解决的是状态可预测，不是状态少。组件内部的临时状态、表单输入这种只在一个组件里用的值，放 useState 就好，全塞进 store 只会让 slice 越来越臃肿。
