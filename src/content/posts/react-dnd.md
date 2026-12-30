---
author: Marshall
pubDatetime: 2026-05-18T10:24:00Z
title: "React DnD"
slug: react-dnd
featured: false
draft: false
tags:
  - React
description: "看板拖卡片时，拖的到底是 DOM 节点还是数据。React DnD 用 item、type、monitor 和 backend 把拖放状态从组件里拆出来。"
---

看板里拖一张卡片，拖到另一列松手，卡片换了列。直接操作 DOM 也能做出这个效果，但是数据和 DOM 很快就会对不上：React 下一次渲染按 state 画，手动挪过的节点又被摆回去。拖放真正要改的其实是数据，DOM 只是跟着数据走。

React DnD 的思路就是这个。它不提供现成的拖拽组件，而是把拖放状态抽出来，组件只负责声明自己是拖动源还是放置目标，剩下的状态变化走单向数据流，和 Redux 这类架构放在一起不别扭。底层默认用 HTML5 拖放 API，那个 API 在各浏览器里坑很多，它在内部处理掉。

## 拖的是 item，不是组件

拖动的时候，React DnD 不说拖的是某个组件或 DOM 节点，而是说拖的是某个 type 的 item。item 就是一个普通对象，描述被拖的是什么。看板里拖卡片，item 可以是 `{ cardId: 42 }`；国际象棋里拿起棋子，item 可以是 `{ fromCell: 'C5', piece: 'queen' }`。type 是字符串或 Symbol，标识一整类 item。

type 有什么用？假设看板里已经有卡片和列两种可拖动的东西，后来又加了拖用户头像到卡片上分配任务。这个时候如果不分 type，所有放置目标都会对头像起反应，列也会高亮，但列根本不该接受头像。下面的代码把 type 先定义出来：

```ts
const ItemTypes = {
  CARD: 'card',
  COLUMN: 'column',
  AVATAR: 'avatar',
};

const [, drop] = useDrop({
  accept: ItemTypes.CARD, // 只接受卡片，头像拖过来没反应
});
```

可以看出 accept 决定了谁能放进来。卡片组件 accept 头像，列组件只 accept 卡片，互不干扰。type 常量写成枚举，和 Redux 的 action type 是一个习惯。

## monitor 读状态，connector 绑节点

拖放是有状态的：拖没拖、拖的是什么、悬停在哪个目标上。这些状态存在内部 store 里，组件通过 monitor 读。旧的 class 写法里有个 collect 函数，从 monitor 里挑出关心的部分合并进 props：

```ts
function collect(monitor) {
  return {
    highlighted: monitor.canDrop(),
    hovered: monitor.isOver(),
  };
}
```

棋盘格子用这个就能在能落子时高亮、棋子悬停时再换个样式。hooks 写法里 collect 变成了 useDrag、useDrop 的第一个返回值，意思一样。

但是后端处理的是 DOM 事件，它怎么知道监听哪个节点？这一步靠 connector：把拖动源、拖动预览、放置目标这些角色分配给渲染出来的 DOM 节点。内部实现是往元素上挂 callback ref。connector 返回的函数是缓存过的，不会破坏 shouldComponentUpdate 的优化。hooks 写法里 connector 就是 useDrag 返回的那个 ref，绑到元素上就行。

## 列表排序的例子

再来看看实际写起来什么样。假设一个 10 条的列表，拖动排序，核心逻辑在 hover 时判断要不要换位：

```jsx
const ItemType = 'ITEM';

function DraggableItem({ item, index, moveItem }) {
  const ref = useRef(null);

  const [, drag] = useDrag({
    type: ItemType,
    item: { index },
  });

  const [, drop] = useDrop({
    accept: ItemType,
    hover(dragged, monitor) {
      if (!ref.current) return;
      const dragIndex = dragged.index;
      const hoverIndex = index;
      if (dragIndex === hoverIndex) return;

      const rect = ref.current.getBoundingClientRect();
      const hoverMiddleY = (rect.bottom - rect.top) / 2;
      const hoverClientY = monitor.getClientOffset().y - rect.top;

      // 向下拖，还没过中线就不换
      if (dragIndex < hoverIndex && hoverClientY < hoverMiddleY) return;
      // 向上拖，还没过中线也不换
      if (dragIndex > hoverIndex && hoverClientY > hoverMiddleY) return;

      moveItem(dragIndex, hoverIndex);
      dragged.index = hoverIndex;
    },
  });

  drag(drop(ref));
  return <div ref={ref} style={{ padding: 8, border: '1px solid #ddd' }}>Item {item}</div>;
}

function DraggableList() {
  const [items, setItems] = useState(() => Array.from({ length: 10 }, (_, i) => i));
  const moveItem = (from, to) => {
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setItems(next);
  };
  return (
    <div>
      {items.map((item, index) => (
        <DraggableItem key={item} item={item} index={index} moveItem={moveItem} />
      ))}
    </div>
  );
}

// 外层包一层 provider，选 backend
function App() {
  return (
    <DndProvider backend={HTML5Backend}>
      <DraggableList />
    </DndProvider>
  );
}
```

可以看出换位判断卡在中线：鼠标过了目标元素的中点才真正 moveItem，不然刚碰到边缘就换，列表会来回抖。还有一个细节，hover 里直接改了 `dragged.index`，这是故意的可变写法，省掉每次按 id 查索引的开销。key 用 item 本身而不是 index，不然排序后 React 按位置复用节点，拖拽状态会串。

## backend 选哪个

默认的 HTML5Backend 有个好处：浏览器会自动截取被拖节点的截图当拖动预览，不用自己画。拖文件进页面也只有这个 API 能处理。

但是它在触摸屏上不工作，自定义预览的空间也小。这个时候可以换 backend：移动端用 TouchBackend，基于鼠标事件也能自己写。backend 做的事情其实就是把 DOM 事件翻译成内部的 Redux action，和 React 合成事件抽象浏览器差异是一个位置。测试时还有个模拟 backend，能在 Node 环境里跑拖放交互，不用开浏览器。

选型上简单分：桌面端拖卡片、拖文件，HTML5Backend 够用；要兼容触摸，或者拖动预览要完全自定义（比如拖的时候显示一个缩小版卡片），换 TouchBackend 或自己实现。坑也在这里，换 backend 之后文件拖放和自动预览都没了，得自己补，动手前先确认这两样用不用得上。
