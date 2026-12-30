---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "DnD"
slug: react-dnd
featured: false
draft: false
tags:
  - React
description: "React DnD 是一组 React 工具，可以帮助你构建复杂的拖放界面，同时保持组件解耦。"
---

React DnD 是一组 React 工具，可以帮助你构建复杂的拖放界面，同时保持组件解耦。

## 特征

-   与你的组件协同工作 React DnD 不提供现成的小部件，而是包装你的组件并将属性注入到它们中。如果你使用 React Router 或 Flummox，你已经知道这种模式。
-   拥抱单向数据流 React DnD 完全拥抱了 React 的声明式渲染范式，并不改变 DOM。它非常适合与 Redux 和其他具有单向数据流的架构相结合。事实上，它是基于 Redux 构建的。
-   隐藏平台怪癖 HTML5 拖放有一个充满陷阱和浏览器不一致的尴尬 API。React DnD 为你在内部处理它们，所以你可以专注于开发应用程序，而不是解决浏览器的 bug。
-   可扩展和可测试 React DnD 在底层使用 HTML5 拖放，但它也允许你提供一个自定义的"后端"。你可以基于触摸事件、鼠标事件或其他完全不同的东西创建一个自定义的 DnD 后端。例如，内置的模拟后端允许你在 Node 环境中测试组件的拖放交互。

## 概述

### Item & Type

React DnD 将数据而非视图作为真相的来源。当您在屏幕上拖动某个东西时，我们不会说拖动的是一个组件或一个 DOM 节点。相反，我们会说拖动的是某个**类型**的**项目**。

-   什么是**项目**？项目是一个普通的 JavaScript 对象，用于描述被拖动的内容。例如，在看板应用程序中，当您拖动一张卡片时，项目可能看起来像 { cardId： 42 }. 在国际象棋游戏中，当你拾起一个棋子时，项目可能看起来像 { fromCell: 'C5', piece： queen' }。将拖动的数据描述为普通对象有助于保持组件之间的分离和互不关联。
-   那么什么是**类型**呢？类型是唯一标识应用程序中的整个项目类的字符串（或符号）。在看板应用程序中，您可能有一个代表可拖动卡片的"Card"类型和一个代表这些卡片的可拖动列表的"List"类型。

关于项目（item）："项目"是如何用一个普通的 JavaScript 对象来表示被拖动的内容的。项目对象通常包括与被拖动元素有关的一些关键信息。项目对象让组件之间保持解耦，使得各个组件不需要了解彼此的具体实现。

关于类型（type）：类型用来唯一标识应用程序中一整类可以拖动的项目。它可以是一个字符串或符号，并且用来将具有相同特性和行为的项目归类为同一类型。类型概念有助于组织代码，并使得处理不同类型的拖动行为更加清晰和可维护。

类型非常有用，因为随着你的应用程序的增长，你可能希望让更多的东西可拖动，但你并不一定希望所有现有的放置目标突然开始对新项目做出反应。类型让你可以指定哪些拖动源和放置目标是兼容的。你可能会在你的应用程序中有类型常量的枚举，就像你可能有 Redux 操作类型的枚举一样。

-   **例子**

假设你正在构建一个看板应用程序，有任务卡片和列两种可以拖动和放置的元素。

你可以定义两个类型：

```TypeScript
const ItemTypes = {
  CARD: 'card',
  COLUMN: 'column'
};
```

现在，如果你想添加一个新的功能，比如拖动用户头像到卡片上分配任务，你不想让所有现有的放置目标突然开始接受头像。

通过定义一个新的类型：

```TypeScript
ItemTypes.AVATAR = 'avatar';
```

你可以控制哪些放置目标与头像兼容。例如，你可以让卡片接受头像，但列不接受。

在 React DnD 中，你可以使用`useDrop`和`useDrag`钩子，为拖动源和放置目标定义类型，从而控制它们之间的互动：

```TypeScript
const [, ref] = useDrop({
  accept: ItemTypes.CARD // 此处仅接受'card'类型
});
```

### Monitors

拖放本质上是有状态的。要么拖动操作正在进行，要么没有。要么有当前类型和当前项目，要么没有。这个状态必须存放在某个地方。 React DnD 通过一些称为 Monitors 的内部状态存储上的微小封装，将此状态暴露给你的组件。Monitors 让你能够根据拖放状态的变化更新组件的属性。 对于每个需要跟踪拖放状态的组件，你可以定义一个收集函数，从监视器中检索与之相关的部分信息。然后，React DnD 负责及时调用你的收集函数，并将其返回值合并到组件的属性中。 假设你想在拖动棋子时突出显示国际象棋的格子。用于单元格组件的收集函数可能是这样的：

```TypeScript
function collect(monitor) {
  return {
    highlighted: monitor.canDrop(),
    hovered: monitor.isOver()
  }
}
```

它指示 React DnD 将`highlighted`和`hovered`的最新值作为属性传递给所有的 Cell 实例。

这样就可以判断某个单元格是否可以放置棋子（highlighted），以及棋子是否正在悬停在该单元格上（hovered）。这可以用来改变单元格的显示，例如突出显示可以放置棋子的单元格。

监视器用于跟踪拖放操作的状态，并将这些状态暴露给组件，允许组件根据拖放状态的变化动态更新属性。

### Connectors

如果后端处理 DOM 事件，但组件使用 React 来描述 DOM，那么后端如何知道监听哪些 DOM 节点呢？这就需要 Connectors。Connectors 让你将预定义的角色（拖动源、拖动预览或放置目标）分配给你的渲染函数中的 DOM 节点。

实际上，Connector 作为我们上述收集函数的第一个参数传递。让我们看看如何使用它来指定放置目标：

```TypeScript
function collect(connect, monitor) {
  return {
    highlighted: monitor.canDrop(),
    hovered: monitor.isOver(),
    connectDropTarget: connect.dropTarget()
  }
}
```

在组件的渲染方法中，我们可以访问从 Monitor 获取的数据，以及从连接器获取的函数：

```TypeScript
render() {
  const { highlighted, hovered, connectDropTarget } = this.props;

  return connectDropTarget(
    <div className={classSet({
      'Cell': true,
      'Cell--highlighted': highlighted,
      'Cell--hovered': hovered
    })}>
      {this.props.children}
    </div>
  );
}
```

`connectDropTarget`调用告诉 React DnD 我们组件的根 DOM 节点是一个有效的放置目标，其悬停和放置事件应由后端处理。在内部，它通过将`callback ref`附加到你给它的 React 元素来工作。连接器返回的函数是被缓存的，所以它不会破坏`shouldComponentUpdate`优化。

连接器在 React DnD 中充当桥梁，将 React 组件与后端拖放逻辑连接在一起。它使得后端能够知道监听哪些 DOM 节点的拖放事件，并将这些事件与特定的 React 组件关联。

在上述示例中，`connectDropTarget`函数用于包装渲染方法返回的 React 元素，将其标记为有效的放置目标，并确保其与后端拖放逻辑的交互。通过这种方式，React DnD 能够将组件与其所扮演的拖放角色连接在一起，从而实现灵活的拖放交互。

### 拖动源和放置目标

到目前为止，我们已经介绍了与 DOM 一起工作的后端，由项目和类型表示的数据，以及收集函数，借助 Monitor 和 Connector，让你描述 React DnD 应该注入到你的组件中的属性。

但是我们如何配置组件以实际注入那些属性呢？我们如何响应拖放事件执行副作用呢？请认识一下拖动源和放置目标，它们是 React DnD 的主要抽象单元。它们真正将类型、项目、副作用和收集函数与你的组件结合在一起。

每当你想使组件或其某一部分可拖动时，你需要将该组件包装到拖动源声明中。每个拖动源都注册为某个特定类型，并且必须实现一个从组件的属性产生项目的方法。它还可以选择性地指定一些其他方法来处理拖动和放置事件。拖动源声明还允许你为给定组件指定收集函数。

放置目标与拖动源非常相似。唯一的区别是，单个放置目标可以一次为多个项目类型注册，而不是产生项目，它可以处理其悬停或放置。

拖动源和放置目标是 React DnD 框架中的关键抽象。拖动源是你想要可拖动的组件的声明，而放置目标则是可以接受拖动对象的组件。

拖动源定义了与特定类型关联的拖动行为和逻辑，而放置目标则定义了如何响应悬停和放置操作。

通过拖动源和放置目标，你可以配置组件的拖放行为，并将其与你的应用程序的其他逻辑和状态相连接。这为创建复杂的拖放交互提供了灵活性和强大的控制能力。

### 后端

React DnD 使用 HTML5 拖放 API。这是一个合理的默认选择，因为它会截取被拖动的 DOM 节点的屏幕截图，并将其作为开箱即用的"拖动预览"。随着光标的移动，你不必进行任何绘制，这非常方便。这个 API 也是处理文件放置事件的唯一方式。

不幸的是，HTML5 拖放 API 也有一些缺点。它在触摸屏上无法工作，并且在 IE 浏览器中提供的自定义机会少于其他浏览器。

这就是为什么 React DnD 以可插拔方式实现 HTML5 拖放支持的原因。你不必使用它。你可以编写不同的实现，基于触摸事件、鼠标事件或完全不同的东西。在 React DnD 中，这样的可插拔实现被称为后端。

该库目前附带 HTML 后端，对于大多数 Web 应用程序来说应该足够了。还有一个触摸后端可用于移动 Web 应用程序。

后端的作用与 React 的合成事件系统类似：它们抽象了浏览器的差异并处理原生 DOM 事件。尽管有相似之处，React DnD 的后端并不依赖于 React 或其合成事件系统。在底层，所有后端所做的就是将 DOM 事件转换为 React DnD 可以处理的内部 Redux 操作。

## 例子

```JSX
const { useState, useRef } = React;
const { createRoot } = ReactDOM;
const { DndProvider, useDrag, useDrop } = ReactDnD;
const { default: HTML5Backend } = ReactDnDHTML5Backend;

const ItemType = "ITEM";

const DraggableItem = ({ item, index, moveItem }) => {
  const ref = useRef(null);

  const [, refDrag] = useDrag({
    type: ItemType,
    item: { type: ItemType, index }
  });

  const [, refDrop] = useDrop({
    accept: ItemType,
    hover: (item, monitor) => {
      if (!ref.current) {
        return;
      }

      const dragIndex = item.index;
      const hoverIndex = index;

      if (dragIndex === hoverIndex) {
        return;
      }

      // Determine rectangle on screen
      const hoverBoundingRect = ref.current.getBoundingClientRect();

      // Get vertical middle
      const hoverMiddleY =
        (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;

      // Determine mouse position
      const clientOffset = monitor.getClientOffset();

      // Get pixels to the top
      const hoverClientY = clientOffset.y - hoverBoundingRect.top;

      // Dragging downwards
      if (dragIndex < hoverIndex && hoverClientY < hoverMiddleY) {
        return;
      }

      // Dragging upwards
      if (dragIndex > hoverIndex && hoverClientY > hoverMiddleY) {
        return;
      }

      // Time to actually perform the action
      moveItem(dragIndex, hoverIndex);

      // Note: we're mutating the monitor item here!
      // Generally it's better to avoid mutations,
      // but it's good here for the sake of performance
      // to avoid expensive index searches.
      item.index = hoverIndex;
    }
  });

  refDrag(refDrop(ref));

  return (
    <div
      ref={ref}
      style={{ padding: "8px", border: "1px solid #ddd", marginBottom: "4px" }}
    >
      Item {item}
    </div>
  );
};

const DraggableList = () => {
  const [items, setItems] = useState(Array.from({ length: 10 }, (_, i) => i));

  const moveItem = (from, to) => {
    const updatedItems = […items];
    const [movedItem] = updatedItems.splice(from, 1);
    updatedItems.splice(to, 0, movedItem);
    setItems(updatedItems);
  };

  console.log(items);

  return (
    <div>
      {items.map((item, index) => (
        <DraggableItem
          key={index}
          item={item}
          index={index}
          moveItem={moveItem}
        /> // 添加了item参数
      ))}
    </div>
  );
};

const App = () => {
  return (
    <DndProvider backend={HTML5Backend}>
      <DraggableList />
    </DndProvider>
  );
};

const root = createRoot(document.getElementById("root"));```
