---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "Mobx"
slug: mobx
featured: false
draft: false
tags:
  - React
description: "React 通过提供机制把应用状态转换为可渲染组件树并对其进行渲染。而 MobX 提供机制来存储和更新应用状态供 React 使用。"
---

## 介绍

![image.png](https://bucket.naiquoy.com/2025/05/9c857bd540409f2b2491de9a7e879952.png)

React 通过提供机制把应用状态转换为可渲染组件树并对其进行渲染。而 MobX 提供机制来存储和更新应用状态供 React 使用。

## 原则

MobX 采用单向数据流，操作会改变状态，而状态又会更新所有受影响的视图。

![image.png](https://bucket.naiquoy.com/2025/05/c854e8796836e19f20cf37d5c1c5884c.png)

-   所有派生数据在状态发生变化时会自动且原子地更新。因此，不可能观察到中间值。
-   所有派生数据默认情况下是同步更新的。派生数据默认是同步更新的，这意味着在状态发生变化后，相关的派生数据会立即得到更新。这使得在状态变化后，我们可以直接检查计算属性的值，而不必担心数据不同步。
-   计算属性是惰性更新的。任何未被主动使用的计算属性在需要进行副作用（例如 I/O）之前不会被更新。如果一个视图不再被使用，它将被自动进行垃圾回收。
-   所有计算属性应该是纯粹的，它们不应该改变状态。

## 核心概念

### **Observable state**

#### makeObservable

这个函数可以用来使现有对象的属性可观察。任何 JavaScript 对象（包括类的实例）都可以传递给 target 参数。通常情况下，makeObservable 函数用于类的构造函数中，它的第一个参数是 this。annotations 参数将注解映射到每个成员上，只有被注解的成员才会受到影响。需要注意的是，在使用装饰器时，可以省略 annotations 参数。

那些派生信息并且带有参数的方法（例如`findUsersOlderThan(age: number): User[]`）不能被标注为计算属性 - 当它们从 reaction 中被调用时，它们的读取操作仍然会被追踪，但它们的输出不会被缓存以避免内存泄漏。如果想要对这些方法进行缓存，可以使用 MobX-utils 中的 computedFn 代替。

> 当一个方法被标注为计算属性（computed），意味着该方法的返回值是基于其依赖的可观察数据进行计算得到的，并且会被自动缓存。这样，在多次读取该计算属性的值时，如果其依赖的数据没有变化，那么计算属性的值将直接从缓存中取出，而不会重新计算，从而提高了性能。
>
> 然而，对于一些带有参数的方法，例如 `findUsersOlderThan(age: number): User[]`，它们的输出结果可能会根据传入的参数而变化。这样的方法无法直接被标注为计算属性，因为它们不仅仅依赖于可观察数据，还依赖于传入的参数。
>
> 虽然这些带有参数的方法不能被标注为计算属性，但当它们在 MobX 的 `reaction` 中被调用时，它们的读取操作仍然会被追踪。也就是说，当这些方法在 reaction 中被使用时，MobX 会记录下它们所读取的可观察数据，并在这些数据发生变化时重新运行这些方法。这样可以确保当依赖的数据发生变化时，这些方法的输出结果也会随之更新。
>
> 然而，由于这些带有参数的方法的输出结果可能随着传入参数的变化而变化，直接缓存它们的结果可能会导致内存泄漏或不正确的结果。因此，为了避免这些问题，MobX 提供了 `MobX-utils` 中的 `computedFn` 方法。`computedFn` 方法可以用来对这些带有参数的方法进行缓存，但它会根据传入参数的不同来缓存不同的结果，避免了可能出现的问题。这样，在使用 `computedFn` 缓存的方法时，我们可以获得类似于计算属性的自动缓存效果，而不必担心潜在的问题。

属性、整个对象、数组、映射和集合都可以创建可观察状态。使对象可观察的基本方法是使用 makeObservable 为每个属性指定一个注解。最重要的注解有

-   `observable`定义了一个存储状态的可跟踪字段。
-   `action`将一个方法标记为将修改状态的操作。
-   `computed`标记了一个 getter，它将从状态中获取新事实并缓存其输出。

```JavaScript
// class + makeObservable
import { makeObservable, observable, computed, action, flow } from "mobx"

class Doubler {
    value

    constructor(value) {
        makeObservable(this, {
            value: observable,
            double: computed,
            increment: action,
            fetch: flow
        })
        this.value = value
    }

    get double() {
        return this.value * 2
    }

    increment() {
        this.value++
    }

    *fetch() {
        const response = yield fetch("/api/value")
        this.value = response.json()
    }
}
```

-   所有注释字段均不可配置。
-   所有不可观测的(无状态）字段（action、flow）不可写。

#### makeAutoObservable

函数签名：

-   `makeAutoObservable(target, overrides?, options?)`

为它会默认推导出所有属性。不过可以使用 overrides 参数来覆盖默认行为。

推断规则：

-   所有自有属性变成可观察属性。
-   所有 getter 方法变成计算属性。
-   所有 setter 方法变成动作 (action)。
-   所有函数变成自动动作 (autoAction)。
-   所有生成器函数变成流 (flow)。（注意，在某些转译器配置中，生成器函数可能无法被正确检测，如果流 (flow) 不按预期工作，请确保显式指定流 (flow)。）
-   在 overrides 参数中被标记为 false 的成员将不会被注解。例如，用于只读字段（如标识符）的情况。

```JavaScript
import { makeAutoObservable } from "mobx"
// 类也可以使用makeAutoObservable
function createDoubler(value) {
    return makeAutoObservable({
        value,
        get double() {
            return this.value * 2
        },
        increment() {
            this.value++
        }
    })
}
```

#### observable

用法：

-   `observable(source, overrides?, options?)`

observable 注解也可以作为函数调用，以一次性使整个对象成为可观察对象。源对象将被克隆，所有成员都将变为可观察对象，这与 makeAutoObservable 的操作类似。同样，也可以提供一个重载映射来指定特定成员的注释。请看上面的代码块示例。

observable 返回的对象将是一个代理，这意味着以后添加到对象中的属性也将被拾取并成为可观察的属性（除非代理的使用被禁用）。

observable 方法也可以调用数组、映射和集合等集合类型。这些集合也将被克隆并转换为可观察的对应集合。

```JavaScript
import { observable } from "mobx"

const todosById = observable({
    "TODO-123": {
        title: "find a decent task management system",
        done: false
    }
})

todosById["TODO-456"] = {
    title: "close all tickets older than two weeks",
    done: true
}

const tags = observable(["high prio", "medium prio", "low prio"])
tags.push("prio: for fun")
```

> make(Auto)Observable 与 observable 的主要区别在于，前者修改作为第一个参数传递进来的对象，而 observable 则创建一个可观察的克隆。
>
> 第二个区别是，observable 会创建一个代理对象，以便在将对象用作动态查找映射时捕获未来的属性添加。如果要使对象成为可观察对象的对象具有常规结构，所有成员都是预先知道的，我们建议使用 makeObservable，因为非代理对象的速度更快一些，而且更容易在调试器和控制台日志中进行检查。
>
> 因此，推荐在工厂函数中使用 make(Auto)Observable API。请注意，可以将 { proxy: false } 作为选项传递给 observable，以获得非代理克隆。

### **Actions**

不同于 flux 系的一些框架，MobX 对于如何处理用户事件是完全开明的。

-   可以用类似 Flux 的方式完成
-   或者使用 RxJS 来处理事件
-   或者用最直观、最简单的方式来处理事件。

最后全部归纳为: 状态应该以某种方式来更新。

当状态更新后，`MobX` 会以一种高效且无障碍的方式处理好剩下的事情。像下面如此简单的语句，已经足够用来自动更新用户界面了。

从技术上层面来讲，并不需要触发事件、调用分派程序或者类似的工作。归根究底 React 组件只是状态的华丽展示，而状态的衍生由 MobX 来管理。

#### makeOvservable

```JavaScript
import { makeObservable, observable, action } from "mobx"

class Doubler {
    value = 0

    constructor(value) {
        makeObservable(this, {
            value: observable,
            //定义action
            increment: action
        })
    }

    increment() {
        this.value++
        this.value++
    }
}
```

#### makeAutoObservable

```JavaScript
import { makeAutoObservable } from "mobx"

class Doubler {
    value = 0

    constructor(value) {
        makeAutoObservable(this)
    }

    increment() {
        this.value++
        this.value++
    }
}
```

#### action.bound

`action.bound` 注解可用于将方法自动绑定到正确的实例，这样 `this` 会始终被正确绑定在函数内部。

```JavaScript
import { action } from 'mobx';

class CounterStore {
  count = 0;

  @action.bound
  increment() {
    this.count++;
  }
}

const store = new CounterStore();
const { increment } = store;
increment(); // 正常工作，无需手动绑定函数的上下文
```

#### action(fn)

```JavaScript
import { observable, action } from "mobx"

const state = observable({ value: 0 })

const increment = action(state => {
    state.value++
    state.value++
})

increment(state)
```

#### runInAction(fn)

`runInAction` 是 MobX 中的一个辅助函数，用于在异步操作中执行动作（action）。通常情况下，MobX 中的动作（action）应该在严格模式下运行，确保在修改状态时，只能在动作的上下文中进行。这样做是为了保证状态的可追踪性和正确性。

然而，有时候我们需要在异步操作中修改状态，例如在 Promise、setTimeout、或者其他异步操作的回调中。在这种情况下，直接在异步操作中修改状态会触发严格模式下的警告，并且可能导致状态变化不被 MobX 所追踪。

`runInAction` 就是为了解决这个问题而设计的。它允许我们在异步操作中创建一个临时的动作上下文，在这个上下文中可以安全地修改状态，而不会触发严格模式下的警告。

使用 `runInAction` 的语法如下：

```JavaScript
javascriptCopy code
import { runInAction } from 'mobx';

runInAction(() => {
  // 在这里进行状态修改的操作
});
```

在 `runInAction` 的回调函数中，我们可以放置需要进行的状态修改操作，无论是单个状态的修改，还是多个状态的复杂操作。`runInAction` 会确保这些操作在一个单独的动作上下文中运行，从而避免了严格模式下的问题。

示例：

```JavaScript
javascriptCopy code
import { runInAction, observable } from 'mobx';

class CounterStore {
  @observable count = 0;

  async incrementAsync() {
    // 模拟异步操作
    setTimeout(() => {
      // 在异步操作中执行状态修改
      runInAction(() => {
        this.count++;
      });
    }, 1000);
  }
}

const store = new CounterStore();
store.incrementAsync(); // 在异步操作中递增计数，不会触发警告
```

总结：`runInAction` 是 MobX 提供的一个用于在异步操作中安全地执行状态修改的工具函数，它可以确保异步操作中的状态修改不会触发严格模式下的警告，同时保持状态的追踪和一致性。

```JavaScript
import { observable, runInAction } from "mobx"

const state = observable({ value: 0 })

runInAction(() => {
    state.value++
    state.value++
})
```

#### 异步 actions

在 MobX 中，可以使用 `flow` 创建异步 action。`flow` 是一个生成器函数，可以用于处理异步流程。下面的例子展示了如何使用 `flow` 来创建一个异步 action：

```TypeScript
typescriptCopy code
import { observable, flow } from "mobx";

class MyStore {
  @observable data = null;

  fetchData = flow(function* (this: MyStore, url: string) {
    try {
      const response = yield fetch(url);
      this.data = yield response.json();
    } catch (error) {
      console.error("Failed to fetch data", error);
    }
  });
}

const store = new MyStore();
store.fetchData("/api/data");
```

在上述代码中，`fetchData` 方法是一个生成器函数，使用了 `yield` 关键字来等待 `fetch` 的完成。这使得异步代码看起来更像同步代码，并且更容易管理和测试。

可以将 `flow` 看作是 `async/await` 的替代方案，但与 `async/await` 不同的是，`flow` 中的所有副作用都会自动应用 MobX 的 action 语义。

这意味着在 `flow` 中所做的任何状态更改都将自动应用事务，确保所有观察者都在异步操作完成后得到最新的状态。这有助于确保视图的一致性，并消除了手动管理事务的需要。

### **Computed values**

Usage:

-   `computed` *(注解)*
-   `computed(options)` *(注解)*
-   `computed(fn, options?)`

计算值可用于从其他观测值中获取信息。计算值的运算方式比较懒散，会缓存其输出，只有在某个基础观测变量发生变化时才会重新计算。如果它们没有被任何东西观测到，就会完全暂停。

它们有助于减少需要存储的状态量，并且经过高度优化。请尽可能使用它们。

```JavaScript
mport { makeObservable, observable, computed } from "mobx"

class TodoList {
    todos = []
    get unfinishedTodoCount() {
        return this.todos.filter(todo => !todo.finished).length
    }
    constructor(todos) {
        makeObservable(this, {
            todos: observable,
            unfinishedTodoCount: computed
        })
        this.todos = todos
    }
}
```

### **Reactions**

Reactions 和计算值很像，但它不是产生一个新的值，而是会产生一些**副作用**，比如打印到控制台、网络请求、递增地更新 React 组件树以修补 DOM、等等。 简而言之，reactions 在 响应式编程和命令式编程之间建立沟通的桥梁。

#### React 组件

当使用 MobX 时，它会将 React 组件转换为对其渲染数据的派生。这意味着 MobX 会追踪组件所使用的数据，并在数据发生变化时自动重新渲染组件。在这个过程中，没有所谓的"聪明"或"哑"的组件，所有组件都以聪明的方式进行渲染，但在定义时它们是不关心数据逻辑的，所以可以称之为"哑"的组件。

换句话说，使用 MobX 后，你不需要手动管理组件的渲染逻辑，MobX 会自动帮你处理数据变化，并确保组件在需要时重新渲染，而不会多余地进行渲染。这样，你可以更专注于组件的 UI 设计和展示逻辑，使代码更易于理解和维护。

```JavaScript
import * as React from "react"
import { render } from "react-dom"
import { observer } from "mobx-react-lite"

const TodoListView = observer(({ todoList }) => (
    <div><ul>
            {todoList.todos.map(todo => (
                <TodoView todo={todo} key={todo.id} />
            ))}
        </ul>
        Tasks left: {todoList.unfinishedTodoCount}
    </div>
))

const TodoView = observer(({ todo }) => (
    <li><input type="checkbox" checked={todo.finished} onClick={() => todo.toggle()} />
        {todo.title}
    </li>
))

const store = new TodoList([new Todo("Get Coffee"), new Todo("Write simpler code")])
render(<TodoListView todoList={store} />, document.getElementById("root"))
```

observer 高阶组件（HoC）会自动订阅 React 组件到在渲染期间使用的任何可观察对象（observables）。因此，当相关的可观察对象发生变化时，组件将自动重新渲染。它还确保了在没有相关变化时组件不会重新渲染。所以，对于组件可以访问但实际上并未读取的可观察对象，不会导致重新渲染。

##### 在 observer 高阶组件使用外部状态

###### props

```JavaScript
import { observer } from "mobx-react-lite"

const myTimer = new Timer() // See the Timer definition above.

const TimerView = observer(({ timer }) => <span>Seconds passed: {timer.secondsPassed}</span>)

// Pass myTimer as a prop.
ReactDOM.render(<TimerView timer={myTimer} />, document.body)
```

###### 全局变量

```JavaScript
const myTimer = new Timer() // See the Timer definition above.

// No props, `myTimer` is directly consumed from the closure.
const TimerView = observer(() => <span>Seconds passed: {myTimer.secondsPassed}</span>)

ReactDOM.render(<TimerView />, document.body)
```

###### React Context

```JavaScript
import {observer} from 'mobx-react-lite'
import {createContext, useContext} from "react"

const TimerContext = createContext<Timer>()

const TimerView = observer(() => {
    // Grab the timer from the context.
    const timer = useContext(TimerContext) // See the Timer definition above.
    return (
        <span>Seconds passed: {timer.secondsPassed}</span>
    )
})

ReactDOM.render(
    <TimerContext.Provider value={new Timer()}>
        <TimerView />
    </TimerContext.Provider>,
    document.body
)
```

#### 自定义 Reaction

当观察的值更改时自动运行的副作用（例如，网络请求、DOM 操作等）。可以使用`autorun`、`reaction`或`when`函数创建自定义反应。

##### autorun

Usage：

-   `autorun(effect: (reaction) => void, options?)`

该`autorun`函数接受一个函数，该函数应在每次观察到任何变化时运行。当您创建自身时，它也会运行一次`autorun`。它仅响应可观察状态的变化、您已注释的内容`observable`或`computed`.

```JavaScript
const { makeAutoObservable, reaction, autorun } = mobx;

class UserStore {
  username: string = "Guest";

  constructor() {
    makeAutoObservable(this);
    // 创建一个 reaction 来监听 username 的变化
    reaction(
      () => this.username, // 这个函数定义了要观察的值
      (newUsername, prevUsername) => {
        // 这个函数定义了当观察的值更改时要执行的操作
        console.log(`Username changed from ${prevUsername} to ${newUsername}`);
      }
    );
  }

  setUsername(newUsername: string) {
    this.username = newUsername;
  }
}

const userStore = new UserStore();
// A function that automatically observes the state.
autorun(() => {
  console.log("Tasks left:" + userStore.username); //控制台会打印三条，因为创建时会执行一次
});
userStore.setUsername("John");
userStore.setUsername("Doe");
```

###### autorun 的原理

autorun 通过在响应式上下文中运行 effect 来工作。在执行提供的函数期间，MobX 会跟踪所有直接或间接被该 effect 读取的可观察和计算值。一旦函数执行完毕，MobX 将收集和订阅所有被读取的可观察值，并等待直到它们中的任何一个再次发生变化。一旦发生变化，autorun 将再次触发，重复整个过程。

![image.png](https://bucket.naiquoy.com/2025/05/94e97079faba2860ca7d488aa1d212e6.png)

##### reaction

Usage:

-   `reaction(() => value, (value, previousValue, reaction) => { sideEffect }, options?)`.

reaction 和 autorun 类似，但对于跟踪哪些可观察对象有更精细的控制。它需要两个函数：第一个是数据函数，它被跟踪并返回用作第二个效果函数输入的数据。需要注意的是，副作用只会对在数据函数中访问的数据做出反应，这可能比实际在效果函数中使用的数据要少。

典型的模式是在数据函数中生成需要在副作用中使用的数据，从而更精确地控制副作用的触发时机。默认情况下，数据函数的结果必须发生变化，才会触发效果函数。与 autorun 不同，副作用在初始化时不会运行一次，而只有在数据表达式首次返回新值时才会运行。

```JavaScript
const { makeAutoObservable, reaction, autorun } = mobx;

class UserStore {
  username: string = "Guest";

  constructor() {
    makeAutoObservable(this);
    // 创建一个 reaction 来监听 username 的变化
    reaction(
      () => this.username, // 这个函数定义了要观察的值
      (newUsername, prevUsername) => {
        // 这个函数定义了当观察的值更改时要执行的操作
        console.log(`Username changed from ${prevUsername} to ${newUsername}`);
      }
    );
  }

  setUsername(newUsername: string) {
    this.username = newUsername;
  }
}

const userStore = new UserStore();
userStore.setUsername("John"); // 控制台将输出：Username changed from Guest to John
userStore.setUsername("Doe"); // 控制台将输出：Username changed from John to Doe
```

##### when

Usage:

-   `when(predicate: () => boolean, effect?: () => void, options?)`
-   `when(predicate: () => boolean, options?): Promise`

`when`函数会观察并运行给定的断言函数，直到它返回 true。一旦断言函数返回 true，给定的效果函数将被执行，然后自动运行程序被释放。

`when`函数返回一个处理器（disposer），允许你手动取消它，除非你没有传入第二个效果函数，在这种情况下，它会返回一个 Promise。

**`await when(…)`**

如果没有提供 efffect 函数，`when`函数会返回一个 Promise。这与 async/await 很好地结合在一起，让你可以等待可观察状态的变化。

```JavaScript
import { observable, when } from "mobx";

class MyStore {
  @observable value = false;
}

const store = new MyStore();

async function waitForValue() {
  await when(() => store.value === true);
  console.log("Value is now true!");
}

waitForValue();

setTimeout(() => {
  store.value = true; // 将触发 waitForValue 中的 console.log
}, 1000);
```

## Mobx 和 Redux 的区别

1. **编程范式：**

-   MobX：使用响应式编程范式，自动追踪依赖关系，并在状态改变时重新运行观察者函数。它允许直接修改状态，并自动处理更新。
-   Redux：采用函数式编程范式，严格限制状态的修改，通过使用纯函数（reducers）来管理状态变化。

1. **可变性 vs. 不可变性：**

-   MobX：支持可变数据，你可以直接修改可观察对象的属性，MobX 将自动处理更新。
-   Redux：要求状态是不可变的，这意味着你不能直接修改状态，而是通过返回新的状态副本来描述更改。

1. **状态存储：**

-   MobX：允许多个分散的可观察对象和存储。
-   Redux：所有状态存储在单一的不可变对象中，通常称为 "store"。

1. **概念复杂性：**

-   MobX：通过自动追踪依赖和处理更新，使得代码相对直观和简洁。
-   Redux：提供了完全可预测的状态管理，但需要更多样板代码和明确的数据流管理。

1. **调试和中间件：**

-   MobX：提供了一些调试工具，但相对较少，灵活性稍差。
-   Redux：具有丰富的中间件生态系统和强大的调试能力，如 Redux DevTools。

1. **性能：**

-   MobX：通过仅在必要时重新渲染组件，通常提供较好的性能。
-   Redux：可能需要更精细的控制来优化性能，尤其是在大型应用中。
