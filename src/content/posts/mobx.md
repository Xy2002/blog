---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "MobX"
slug: mobx
featured: false
draft: false
tags:
  - React
description: "改一个字段要 dispatch、写 reducer、保证不可变，状态一多很累。MobX 把对象变成 observable，直接改属性，读过它的组件自动重渲染。讲清 makeObservable、action、computed 和 reaction 的分工。"
---

状态改动频繁的时候，Redux 那套 action 加 reducer 写起来其实挺累的：改一个字段要先定义 action，再在 reducer 里返回新对象。MobX 走的是另一条路：把状态做成 observable 对象，直接改属性，谁在渲染时读过这个属性，谁就自动重新渲染。React 负责把状态变成组件树，MobX 负责存状态和追踪变化。

数据流还是单向的：action 改状态，状态更新受影响的视图，派生数据自动、原子地更新，观察不到中间值。

## observable state 怎么建

建可观察对象有三个入口，区别在改原对象还是克隆一份。

makeObservable 是最明确的写法，在类构造函数里给每个成员指定注解：observable 是可跟踪字段，action 是改状态的方法，computed 是带缓存的 getter。下面的代码是一个翻倍计数器：

```js
import { makeObservable, observable, computed, action, flow } from "mobx";

class Doubler {
  value;

  constructor(value) {
    makeObservable(this, {
      value: observable,
      double: computed,
      increment: action,
      fetch: flow,
    });
    this.value = value;
  }

  get double() {
    return this.value * 2;
  }

  increment() {
    this.value++;
  }

  *fetch() {
    const response = yield fetch("/api/value");
    this.value = yield response.json();
  }
}
```

只有被注解的成员才受影响，没注解的字段就是普通字段。注解过的字段不可配置，action、flow 这类无状态字段不可写。

但是每个成员都手写注解很啰嗦，这个时候用 makeAutoObservable，它按规则自动推断：自有属性变 observable，getter 变 computed，setter 变 action，普通函数变 autoAction，生成器函数变 flow。推断错了的成员用 overrides 参数覆盖，标记为 false 就不注解，比如只读的 id 字段。

```js
import { makeAutoObservable } from "mobx";

function createDoubler(value) {
  return makeAutoObservable({
    value,
    get double() {
      return this.value * 2;
    },
    increment() {
      this.value++;
    },
  });
}
```

再来看看 observable() 函数。它把整个对象克隆成可观察对象，返回的是代理，之后新加的属性也会被拾取成 observable。数组、Map、Set 也能直接传：

```js
import { observable } from "mobx";

const todosById = observable({
  "TODO-123": { title: "find a task system", done: false },
});
todosById["TODO-456"] = { title: "close old tickets", done: true };

const tags = observable(["high prio", "medium prio", "low prio"]);
tags.push("prio: for fun");
```

怎么选？makeObservable 和 makeAutoObservable 修改的是传进去的原对象，observable() 是克隆一份再代理。对象结构固定、成员事先都知道的，用 makeAutoObservable，非代理对象更快，调试时在控制台里也更好看；对象当动态查找表用、key 会不断新增的，才需要 observable() 的代理。工厂函数里推荐 makeAutoObservable。

## action：改状态的地方

MobX 不强制事件怎么处理，Flux 式、RxJS 式、直接调用方法都行，最后归结为一句话：状态以某种方式被更新，剩下的 MobX 处理。action 的作用是把多次修改包成一个事务，观察者只在 action 结束后通知一次，不会看到改了一半的状态。

```js
import { makeAutoObservable } from "mobx";

class Doubler {
  value = 0;

  constructor() {
    makeAutoObservable(this);
  }

  increment() {
    this.value++;
    this.value++;
  }
}
```

increment 里改了两次 value，组件只会重渲染一次，看到的是加 2 之后的结果。

方法解构出来单独传的时候 this 会丢，这个时候用 action.bound 把 this 绑死在实例上：

```js
class CounterStore {
  count = 0;
  @action.bound
  increment() {
    this.count++;
  }
}
const { increment } = new CounterStore();
increment(); // 正常工作，不用手动 bind
```

不在类里、临时改一下状态的场景，用 action(fn) 包一个函数，或者直接 runInAction。runInAction 更常见，它解决的是异步回调里改状态的问题：严格模式下状态只能在 action 上下文里改，Promise、setTimeout 的回调已经脱离了原来的 action，直接改会触发警告。这个时候把修改包进 runInAction，临时开一个 action 上下文：

```js
import { observable, runInAction } from "mobx";

const state = observable({ value: 0 });

setTimeout(() => {
  runInAction(() => {
    state.value++;
    state.value++;
  });
}, 1000);
```

异步流程长一点的话用 flow，它是生成器函数，yield 后面的状态修改自动带 action 语义，不用每一步都包 runInAction。async 函数里 await 之后改状态要自己包 runInAction，flow 里不用。但是 flow 是生成器写法，团队不熟悉的话可读性反而差，短异步用 async 加 runInAction 就够了，长流程再考虑 flow。

## computed：派生值别存

能从现有状态算出来的值不要再存一份，存了就要操心两份数据同步。computed 就是干这个的：惰性求值、缓存输出，依赖的 observable 没变就不重算，没人观察时完全暂停。

```js
import { makeObservable, observable, computed } from "mobx";

class TodoList {
  todos = [];

  get unfinishedTodoCount() {
    return this.todos.filter((todo) => !todo.finished).length;
  }

  constructor(todos) {
    makeObservable(this, {
      todos: observable,
      unfinishedTodoCount: computed,
    });
    this.todos = todos;
  }
}
```

有个边界要注意：带参数的方法不能标 computed，比如 `findUsersOlderThan(age)`。computed 缓存的是无参结果，参数变了缓存就对不上，硬缓存还会内存泄漏。这类方法在 reaction 里调用时读取照样被追踪，只是不缓存；真要缓存用 mobx-utils 的 computedFn，它按参数分别缓存。

## observer：组件怎么订阅

组件用 observer 包一层，渲染期间读到的 observable 会被自动追踪，变化时组件重渲染。没读到的 observable 变了不会触发重渲染，所以组件拆得越细，无关重渲染越少。

```jsx
import { observer } from "mobx-react-lite";

const TodoListView = observer(({ todoList }) => (
  <div>
    <ul>
      {todoList.todos.map((todo) => (
        <TodoView todo={todo} key={todo.id} />
      ))}
    </ul>
    Tasks left: {todoList.unfinishedTodoCount}
  </div>
));

const TodoView = observer(({ todo }) => (
  <li>
    <input type="checkbox" checked={todo.finished} onClick={() => todo.toggle()} />
    {todo.title}
  </li>
));
```

store 怎么传给组件有三种：props 传、直接 import 全局单例、用 React Context。props 最直白，测试时好替换；全局单例写起来最省事，但是组件和具体实例绑死，服务端渲染时多请求共享一份状态会串数据；Context 介于两者之间，应用级 store 推荐 Context，局部 store 用 props。下面的代码是 Context 的写法：

```jsx
const TimerContext = createContext();
const TimerView = observer(() => {
  const timer = useContext(TimerContext);
  return <span>Seconds passed: {timer.secondsPassed}</span>;
});
// 入口处用 <TimerContext.Provider value={new Timer()}> 包住应用
```

坑在 observer 的位置：必须包住真正读 observable 的那一层组件。父组件读了 todos 数组传给子组件渲染，子组件没包 observer，todo.finished 变了子组件不会更新。上面例子里 TodoView 单独包了一层，就是这个原因。

## reaction：状态变了做点别的

computed 产出值，reaction 产出副作用：打日志、发请求、写 localStorage。三个 API 分工不同。

autorun 最简单：函数里读了什么就追踪什么，创建时先跑一次，之后依赖变了再跑。下面的代码里 username 改两次，日志打三次，第一次是创建时跑的：

```js
class UserStore {
  username = "Guest";
  constructor() {
    makeAutoObservable(this);
  }
  setUsername(name) {
    this.username = name;
  }
}
const userStore = new UserStore();
autorun(() => console.log("Username: " + userStore.username));
userStore.setUsername("John");
userStore.setUsername("Doe");
```

reaction 更精确：第一个函数决定追踪什么并产出数据，第二个函数拿数据做副作用，初始化时不跑，数据真的变了才触发。只想在 username 变化时打日志、不要初始那一次，用 reaction：

```js
import { reaction } from "mobx";

reaction(
  () => userStore.username,
  (newUsername, prevUsername) => {
    console.log(`Username changed from ${prevUsername} to ${newUsername}`);
  }
);
```

when 是等一个条件成立：断言函数返回 true 时执行效果然后自动释放，不传效果函数时返回 Promise，可以 `await when(() => store.value === true)`。

三者怎么选其实看触发条件：依赖变了就跑用 autorun，要区分新旧值、跳过初始执行用 reaction，等一次性条件用 when。共同的坑是忘记释放：autorun 和 reaction 都返回 disposer，组件卸载或 store 销毁时要调用，不然订阅一直挂着，内存泄漏还重复触发。

## 和 Redux 比

MobX 是响应式编程，直接改状态、自动追踪依赖，store 可以拆成多个分散的对象，代码直观、模板少。Redux 是函数式，状态不可变、单 store、改动全走 action，数据流可预测，DevTools 能回放，中间件生态成熟，但是样板代码和概念都多。

判断标准看团队和项目：领域模型复杂、状态改动频繁、想快速写业务，MobX 更顺手；多人协作、需要审计每次变更、状态流转要严格可控，Redux 更稳。MobX 的代价在调试，改动没有 action 记录，出了问题追来源靠 reaction 日志和自觉，项目大了这点会疼。

最后说边界：MobX 管的是客户端状态，服务端数据别手动塞进 store 再自己同步缓存失效，那是 SWR、React Query 这类库的活。store 里只放真正的应用状态，observable 的粒度也别太粗，一个大对象全 observable，任何字段变了读过它的组件全重渲染，拆细才有性能收益。
