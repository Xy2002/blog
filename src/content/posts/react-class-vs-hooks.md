---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "Class 组件和 Hooks 的区别"
slug: react-class-vs-hooks
featured: false
draft: false
tags:
  - React
description: "同一个计数器加订阅的例子，Class 写法逻辑散在三个生命周期里还要绑 this，Hooks 写法按功能聚在一起。区别不在语法，在逻辑怎么组织。"
---

接手老项目，打开一个组件，状态在 constructor 里，请求在 `componentDidMount` 里，props 变了重新请求在 `componentDidUpdate` 里，取消订阅在 `componentWillUnmount` 里。想搞清楚一个功能要在这四个地方来回跳。这就是 Class 组件和 Hooks 最实际的区别：逻辑按生命周期切分，还是按功能聚合。

Hooks 在 React 16.8 引入，让函数组件能用 state 和副作用。先拿同一个需求写两遍：显示一个计数，订阅外部数据源，数据变化时更新，卸载时取消订阅。

## Class 写法

```jsx
class Counter extends React.Component {
  constructor(props) {
    super(props);
    this.state = { count: 0, online: false };
    this.handleClick = this.handleClick.bind(this);
  }

  componentDidMount() {
    this.unsubscribe = store.subscribe(() => {
      this.setState({ online: store.isOnline() });
    });
    this.setState({ online: store.isOnline() });
  }

  componentDidUpdate(prevProps) {
    if (prevProps.id !== this.props.id) {
      this.unsubscribe();
      this.unsubscribe = store.subscribe(() => {
        this.setState({ online: store.isOnline() });
      });
    }
  }

  componentWillUnmount() {
    this.unsubscribe();
  }

  handleClick() {
    this.setState((prev) => ({ count: prev.count + 1 }));
  }

  render() {
    return (
      <button onClick={this.handleClick}>
        {this.state.count} - {this.state.online ? "在线" : "离线"}
      </button>
    );
  }
}
```

订阅这一个功能，代码散在三个生命周期里：挂载时订阅、id 变时换订阅、卸载时取消。`componentDidUpdate` 里还要手动比较 prevProps，忘了比较就会每次更新都重新订阅。`this` 绑定也得操心，`handleClick` 不 bind，传给 onClick 后 `this` 就是 undefined，点击直接报错；用箭头函数类字段能省掉 bind，但是老代码里两种写法混着，看的时候要逐个确认。

状态管理上，`this.state` 是一个对象，`setState` 做浅合并，改一个字段不用把其他字段带上。`setState` 是异步的，调用完马上读 `this.state` 读到的还是旧值，要用回调或者函数式更新。上面 `handleClick` 用函数式写法，就是为了连续点击时不丢计数。

## Hooks 写法

```jsx
function Counter({ id }) {
  const [count, setCount] = useState(0);
  const [online, setOnline] = useState(() => store.isOnline());

  useEffect(() => {
    setOnline(store.isOnline());
    const unsubscribe = store.subscribe(() => {
      setOnline(store.isOnline());
    });
    return unsubscribe;
  }, [id]);

  return (
    <button onClick={() => setCount((prev) => prev + 1)}>
      {count} - {online ? "在线" : "离线"}
    </button>
  );
}
```

可以看出订阅的建立和清理写在一起，`useEffect` 返回的函数就是清理函数。id 变了，React 先执行上一次的清理、再跑新的 effect，换订阅自动完成，不用手动比较 prevProps。没有 `this`，事件处理就是普通函数。

但是 Hooks 有自己的坑，闭包过期是最常见的。effect 里读了某个 state 又没写进依赖数组，读到的永远是第一次渲染时的旧值。依赖数组写全了，effect 又可能频繁重跑。Class 组件读 `this.state` 永远是最新值，没有这个问题，代价是逻辑分散。两种写法的坑不一样，不能说 Hooks 只有好处。

状态拆分方式也不同。Class 把所有状态塞一个对象，Hooks 习惯按用途拆成多个 useState，`count` 和 `online` 各管各的，更新互不影响。状态之间联动复杂时用 useReducer 把更新逻辑收进一个函数，这一点和 Class 的 setState 集中管理有点像。

## 逻辑复用：差距最大的地方

Class 时代复用逻辑靠 HOC 和 Render Props。上面订阅在线状态的逻辑想给五个组件用，要么包五层 HOC，要么每个组件里嵌一层 Render Props 函数，组件层级和 props 来源都变模糊。

Hooks 把这件事变成抽一个函数：

```jsx
function useOnlineStatus(id) {
  const [online, setOnline] = useState(() => store.isOnline());
  useEffect(() => {
    setOnline(store.isOnline());
    return store.subscribe(() => setOnline(store.isOnline()));
  }, [id]);
  return online;
}

function Counter({ id }) {
  const online = useOnlineStatus(id);
  const [count, setCount] = useState(0);
  // ...
}
```

自定义 hook 就是以 `use` 开头的普通函数，内部能调用其他 hook。不增加组件层级，数据来源写在赋值语句里。TypeScript 下推断也顺，返回值类型直接跟着走，不用像 HOC 那样写泛型签名。

代价是 hook 有调用规则：只能在顶层调用，不能放进条件和循环里，因为 React 靠调用顺序对应每个 hook 的状态。Class 组件没有这种约束，方法里想调什么调什么。这个时候如果逻辑需要按条件启用或禁用，hook 内部要自己处理条件，调用处不能跳过。

## 对照表

| 维度 | Class 组件 | Hooks（函数组件） |
| --- | --- | --- |
| 状态 | `this.state` 对象，setState 浅合并 | 多个 useState，或 useReducer |
| 副作用 | 散在 componentDidMount / DidUpdate / WillUnmount | useEffect 按功能聚合，返回清理函数 |
| this | 事件处理要 bind 或用箭头函数字段 | 没有 this |
| 逻辑复用 | HOC、Render Props，增加层级 | 自定义 hook，不增加层级 |
| 最新值 | `this.state` 永远最新 | 闭包可能读到旧值，靠依赖数组管理 |
| 错误边界 | `componentDidCatch`、`getDerivedStateFromError` | 没有对应 hook，只能用 Class |
| 代码量 | 模板代码多 | 通常更少 |

错误边界是表格里最值得注意的一行。至今没有 hook 能替代 `componentDidCatch`，所以再新的项目，根部那个 ErrorBoundary 还是 Class 组件。看到项目里混着一个 Class 组件，先看它是不是错误边界，是的话别急着改。

## 选哪个

新代码用 Hooks，这是社区共识，生态里新库的 API 也都是 hook 形态。老项目维护则看改动范围：小修小补沿用 Class 写法，改一个 bug 顺手重构成 Hooks，风险和 review 成本都不划算；整页重写或者逻辑要抽出来复用时，再迁到 Hooks。

还有个实际判断：组件逻辑主要按生命周期组织、状态高度耦合，Class 写法不算难读；逻辑按功能切分、多个功能交织在一个组件里，Hooks 的聚合优势才明显。迁移时最容易翻车的是把 `componentDidUpdate` 的逻辑直译成 useEffect，依赖数组没想清楚，effect 死循环或者漏跑。正确做法是先想清楚这个 effect 依赖哪些值、清理什么，再写代码，而不是逐行翻译生命周期。

边界就这些：Hooks 是默认选择，Class 留在错误边界和存量代码里。理解两者的区别，重点不在背生命周期对照表，在知道逻辑组织方式变了、坑也跟着换了一批。
