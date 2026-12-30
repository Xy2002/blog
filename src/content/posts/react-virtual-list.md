---
author: Marshall
pubDatetime: 2026-04-12T13:26:05Z
title: "虚拟列表"
slug: react-virtual-list
featured: false
draft: false
tags:
  - React
description: "当网页需要渲染大量列表项时，会对浏览器性能造成极大挑战，不仅渲染时卡顿，当渲染完成后，滚动页面也会非常卡顿，因此这个问题需要得到解决。"
---

当网页需要渲染大量列表项时，会对浏览器性能造成极大挑战，不仅渲染时卡顿，当渲染完成后，滚动页面也会非常卡顿，因此这个问题需要得到解决。

有一种方式是：先加载一部分，然后利用懒加载，当滚动到底部时再加载一部分，但是这样到后面一旦数据多了，回流重绘的开销会越来越大，问题还是没有彻底得到解决。

虚拟列表的核心思想就是在可视区域渲染数据展示的部分，下面用一张图展示其原理：

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=Njg2NzU1ZTI1ZDljYzc0MTRhNDIxNTg2NjNiYzY2ZWNfSUhLdmpHVWQ2N0dvYjM5elN4czlJbVpXa3huRmE5ZmlfVG9rZW46SDdwT2JMdVlXbzVwb094VHI5Q2NkbnNablFjXzE3NDY2OTM0Nzk6MTc0NjY5NzA3OV9WNA)

虚拟列表可以分为两大类，一类是元素定高，一类是不定高的，接下来逐一分析一下。

## 元素定高的虚拟列表

如果列表元素的高度是固定的，实现起来比较简单，可视区域内的元素数量是固定的，无需进行多次计算，只需要计算出显示的起始元素的索引和结尾元素的索引就可以了。

实现的思路就是：在可视区域内渲染元素，可视区域外就要做空白填充。可视区域包裹一个容纳所有元素的容器，然后给可视区域设置 overflow: auto 隐藏可视区域外的内容，然后通过监听 scroll 事件，改变可视内容的渲染，改变空白填充。

![](https://fe-traning.feishu.cn/space/api/box/stream/download/asynccode/?code=ZjAwZTQ0NjcyZTdmM2ExOWJhZmVjNWZjMTA1YmQ0ZWVfTW4xeW9sRTJsSWVFUmlyWUpDVm1YbXh4SHBNZ3NkMjRfVG9rZW46SWZuWGJNM0M5b2RUM254bkc3a2M3bG5ibldiXzE3NDY2OTM0Nzk6MTc0NjY5NzA3OV9WNA)

假设一个元素高 50px，有 100 个这样的元素，可视区域的高度为 500px，承载所有元素的容器就为 5000px，那么蓝色实线框就代表可视区域，橙色虚线框就代表承载所有元素的容器。

下面的代码为实现思路：

```jsx
const handleScroll = (e) => {
    const scrollTop = e.currentTarget.scrollTop;
    const start = Math.floor(scrollTop / itemHeight);
    const end = Math.min(itemCount - 1, Math.ceil((scrollTop + containerHeight) / itemHeight));
    setVisibleRange([start, end]);
};

<div style={{ height: `${containerHeight}px`, overflow: 'auto', border: '1px solid white', width: '100%' }} onScroll={handleScroll}>
    <div style={{ height: `${totalHeight}px`, position: 'relative' }}>
        {Array.from({ length: visibleRange[1] - visibleRange[0] }, (_, index) => {
            const itemIndex = index + visibleRange[0];
            return (
                <div
                    key={itemIndex}
                    style={{
                        position: 'absolute',
                        top: `${itemIndex * itemHeight}px`,
                        height: `${itemHeight}px`,
                        width: '100%',
                    }}
                >
                    {renderItem(itemIndex)}
                </div>
            );
        })}
    </div>
</div>
```

这里再附上一个例子：

```JSX
const { createRoot } = ReactDOM;
const { useState, useEffect } = React;
const renderItem = (index) => (
  <div
    style={{
      padding: "16px",
      backgroundColor: index % 2 === 0 ? "#fff" : "#f2f2f2",
      color: "black"
    }}
  >
    {index}
  </div>
);

const VirtualList = ({ itemCount, itemHeight, renderItem }) => {
  const [visibleRange, setVisibleRange] = useState([0, 0]);
  const containerHeight = 500;
  const totalHeight = itemCount * itemHeight;

  const visibleItemCount = Math.ceil(containerHeight / itemHeight);

  const scrollHandler = (e) => {
    const scrollTop = e.currentTarget.scrollTop;
    const start = Math.floor(scrollTop / itemHeight);
    const end = Math.min(
      itemCount - 1,
      Math.ceil((scrollTop + containerHeight) / itemHeight)
    );
    setVisibleRange([start, end]);
  };

  useEffect(() => {
    setVisibleRange([0, Math.ceil(containerHeight / itemHeight)]);
  }, [itemHeight]);

  return (
    <div
      style={{
        height: `${containerHeight}px`,
        overflow: "auto",
        width: "100%",
        border: "1px solid black"
      }}
      onScroll={scrollHandler}
    >
      <div
        style={{
          position: "relative",
          height: `${totalHeight}px`
        }}
      >
        {Array.from(
          { length: visibleRange[1] - visibleRange[0] + visibleItemCount * 2 },
          (_, index) => {
            const itemIndex = index + visibleRange[0] - visibleItemCount;
            return (
              <div
                key={index}
                style={{
                  height: `${itemHeight}px`,
                  top: `${itemIndex * itemHeight}px`,
                  width: "100%",
                  position: "absolute"
                }}
              >
                {renderItem(itemIndex)}
              </div>
            );
          }
        )}
      </div>
    </div>
  );
};

const App = () => {
  return (
    <VirtualList
      itemCount={100000}
      itemHeight={50}
      renderItem={renderItem}
    ></VirtualList>
  );
};

const root = createRoot(document.getElementById("root"));

root.render(<App />);
```

但是其实还有一些问题，比如快速滚动的时候，有可能会有空区域，解决的办法就是加一个缓冲区，上面例子里有添加缓冲区，所以在快速滚动的时候不会出现这种情况。

但是这只解决了一半的问题，如果在快速拖动滚动条的话甚至会出现短暂白屏的情况，这个时候可以考虑在没有加载出来的时候用骨架屏去做。

这篇文章有分析为什么会出现这个情况：

<https://juejin.cn/post/7254786711719608380?searchId=202310252012328AC786CAF7C304F41187>

## 元素不定高的虚拟列表

这个情况相对来说会复杂一些，主要有三个问题：

-   因为元素高度不定，在开始时无法确定包裹所有元素的容器的高度
-   因为元素高度不定，元素的 top 值无法通过先前的 index \* height 去计算
-   因为元素搞不定，需要显示的元素的起始索引不能直接通过 scrollTop / itemHeight 去计算

这里的解决方案是，先假定其高度，待渲染出来再测量其真实高度并缓存，同时去更新设置的预估高度。

在预估高度的时候需要注意一点，假设预估的高度过大于真实高度的话，这样渲染出来的条目会少很多，会导致渲染出来的条目没有占满可视区域，就会出现白屏的情况，所以可以尽可能将预估高度设小一点，尽管渲染出多一点的元素也无妨，这样可以提升用户体验。

下面是例子，例子的实现思路就是，先尽可能小的去预估元素的高度，让元素尽可能多的渲染出来，然后等渲染完之后再测量其高度，更新预估值，在每次可视元素变化时重复这个步骤。

暂时无法在飞书文档外展示此内容

## 元素动态高度的虚拟列表

上面是特别基础的一种情况，当元素初次渲染后高度宽度就固定了。但是，实际上还有可能出现一些情况，比如当元素渲染完之后，进行了一些操作，元素的子元素发生了改变，导致元素的高度发生了变化，又或者元素内有异步元素，在渲染完之后才加载出来，也导致了元素的高度变化，亦或者像微博那种，一条微博可能在你页面的宽度发生变化后，装载着微博内容的容器的宽度高度也跟着变化。

碰到这种情况，解决方案就是实时监听这些元素，在元素的高度发生改变时，及时的做出相应的操作。浏览器有两个相关 API 可以达到这种目的，分别是[MutationObserver - Web APIs | MDN](https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver)和[ResizeObserver - Web APIs | MDN](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver)，这两个 API 的兼容性也不一样，根据[Mutation Observer | Can I use... Support tables for HTML5, CSS3, etc](https://caniuse.com/mutationobserver)和[Resize Observer | Can I use... Support tables for HTML5, CSS3, etc](https://caniuse.com/resizeobserver)的结果来看，MutationObserver 的兼容性会好些，但是 ResizeObserver 的话可以通过打 polyfill 来解决。

### 使用 ResizeObserver 实现

在上面的基础上，其实只需要对可视元素加一个监听器，监听元素有没有发生变化，然后做出相应的调整，对缓存的高度进行更新就差不多了。

```JSX

import React, { useState, useEffect, useRef, useCallback } from 'react@18';
import { createRoot } from 'react-dom@18/client';
import { faker } from 'https://cdn.skypack.dev/@faker-js/faker';
import { isEqual } from 'lodash@latest'

interface Comment {
  _id: string;
  avatar: string;
  fullName: string;
  commentContent: string;
  image: string;
  sendAt: Date;
}

interface ImageProps {
  src: string;
  alt?: string;
  placeholderWidth: string;
  placeholderHeight: string;
}

const DynamicImage: React.FC<ImageProps> = ({ src, alt, placeholderWidth, placeholderHeight }) => {
  const [imageSize, setImageSize] = useState({ width: placeholderWidth, height: placeholderHeight });

  useEffect(() => {
    const image = new Image();
    image.src = src;
    image.onload = () => {
      setImageSize({ width: `${image.naturalWidth}px`, height: `${image.naturalHeight}px` });
    };
  }, [src]);

  return (
    <img
      src={src}
      alt={alt}
      width={imageSize.width}
      height={imageSize.height}
      style={{ width: imageSize.width, height: imageSize.height, background: '#818080' }}
    />
  );
};

function createRandomComment(): Comment {
  return {
    _id: faker.string.uuid(),
    avatar: faker.image.avatar(),
    fullName: faker.person.fullName(),
    commentContent: faker.lorem.paragraph(8),
    image: faker.image.urlLoremFlickr({
      width: Math.ceil(Math.random() * 500) + 128,
      height: Math.ceil(Math.random() * 500) + 128,
    }),
    sendAt: faker.date.past(),
  };
}

function Card(comment: Comment) {
  return (
    <div className=" p-4 border-b">
      <header className=" flex">
        <img src={comment.avatar} className=" w-14 h-14 rounded-full mr-6" />
        <div>
          <div className="flex flex-col text-start">
            <span className="mb-2">{comment.fullName}</span>
            <span className="text-[#808080] text-sm">{comment.sendAt.toLocaleString()}</span>
          </div>
        </div>
      </header>
      <div className="pl-20 text-start">
        <div className=" mb-4">{comment.commentContent}</div>
        <DynamicImage src={comment.image} placeholderWidth="100px" placeholderHeight="100px" />
      </div>
    </div>
  );
}

function App() {
  const comments = Array.from({ length: 500 }, () => createRandomComment());

  return (
    <>
      <div className="max-w-[1280px] mx-auto my-0 text-center p-8">
        <div className="bg-white w-full">
          <VirtualList items={comments} itemRender={Card} estimatedHeight={100}></VirtualList>
        </div>
      </div>
    </>
  );
}

interface VirtualListProps<T> {
  items: T[];
  itemRender: (item: T) => JSX.Element;
  estimatedHeight: number;
}

function VirtualList<T>({ items, itemRender, estimatedHeight }: VirtualListProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const [itemHeights, setItemHeights] = useState<number[]>(new Array(items.length).fill(estimatedHeight));
  const [visibleItems, setVisibleItems] = useState<
    (T & {
      index: number;
    })[]
  >([]);

  const binarySearch = useCallback(
    (target: number) => {
      let low = 0;
      let high = itemHeights.length - 1;

      while (low <= high) {
        const mid = Math.floor((low + high) / 2);
        const midHeight = itemHeights.slice(0, mid).reduce((sum, height) => sum + height, 0);

        if (midHeight === target) {
          return mid;
        } else if (midHeight < target) {
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }
      return low;
    },
    [itemHeights],
  );

  const updateVisibleItems = useCallback(() => {
    if (!containerRef.current) return;

    const containerHeight = containerRef.current.clientHeight;
    const scrollTop = containerRef.current.scrollTop;

    const startIndex = binarySearch(scrollTop);
    const endIndex = Math.min(items.length - 1, binarySearch(scrollTop + containerHeight));

    const startVisibleItemIndex = !startIndex ? 0 : startIndex - 1;

    const visibleItems = items.slice(startVisibleItemIndex, endIndex + 1).map((item, index) => ({
      …item,
      index: startVisibleItemIndex + index,
    }));

    setVisibleItems(visibleItems);
  }, [binarySearch, items]);

  useEffect(() => {
    updateVisibleItems();
  }, [items, estimatedHeight, updateVisibleItems]);

  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      const newHeights = […itemHeights];
      entries.forEach((entry) => {
        const index = itemRefs.current.indexOf(entry.target as HTMLElement);
        const height = entry.contentRect.height;
        newHeights[index] = height;
      });
      if (!isEqual(newHeights, itemHeights)) {
        setItemHeights(newHeights);
      }
    });
    itemRefs.current.forEach((itemRef, index) => {
      if (itemRef && visibleItems.some((item) => item.index === index)) {
        observer.observe(itemRef);
      } else {
        if (!itemRef) return;
        observer.unobserve(itemRef);
      }
    });
    return () => {
      observer.disconnect();
    };
  }, [visibleItems, itemHeights]);

  const handleScroll = useCallback(() => {
    updateVisibleItems();
  }, [updateVisibleItems]);

  return (
    <div className="h-[calc(100vh-4rem)] bg-white w-full overflow-auto" ref={containerRef} onScroll={handleScroll}>
      <div
        className="relative"
        style={{
          height: itemHeights.reduce((a, b) => a + b, 0),
        }}
      >
        {visibleItems.map((item) => {
          return (
            <div
              key={item.index}
              ref={(el) => {
                if (el) {
                  itemRefs.current[item.index] = el;
                }
              }}
              className="absolute"
              style={{
                top: itemHeights.slice(0, item.index).reduce((a, b) => a + b, 0),
              }}
            >
              {itemRender(item)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const app = document.getElementById('app');
const root = createRoot(app!)
root.render(<App />);
```

## 使用 IntersectionObserver 替换 scroll 事件实现的虚拟列表

上面通过监听 scroll 事件实现了虚拟列表，但是通过监听 scroll 事件也有缺点，就是 onScroll 会频繁触发，需要用节流去优化性能，而 IntersectionObserver 并会随着滚动同步触发，它是异步的，因此它相比 onScroll 会降低更多性能开销。

使用 IntersectionObserver 开发的思路大概为：在可视列表项的上下方添加两个占位元素，通过这两个元素判断列表项是否需要更新。而且更新的方式也很简单，如果快到底了，只用往可视列表项里 push 下一项，并且删除可视列表项的第一项，反之亦然。

通过 IntersectionObserver 和 ResizeObserver 就可以非常便捷的实现一个列表项不定高的虚拟列表，下面是 Demo:

但是发现 Demo 里有个问题，就是预测高度不能过大，否则导致 IntersectionObserver 会疯狂触发，这里就先不修了

````JSX
import React, { useState, useEffect, useRef } from 'react@18';
import { createRoot } from 'react-dom@18/client';
import { faker } from 'https://cdn.skypack.dev/@faker-js/faker';
import { isEqual } from 'lodash@latest'

interface Comment {
  _id: string;
  avatar: string;
  fullName: string;
  commentContent: string;
  image: string;
  sendAt: Date;
}

interface ImageProps {
  src: string;
  alt?: string;
  placeholderWidth: string;
  placeholderHeight: string;
}

const DynamicImage: React.FC<ImageProps> = ({
  src,
  alt,
  placeholderWidth,
  placeholderHeight,
}) => {
  const [imageSize, setImageSize] = useState({
    width: placeholderWidth,
    height: placeholderHeight,
  });

  useEffect(() => {
    const image = new Image();
    image.src = src;
    image.onload = () => {
      setImageSize({
        width: `${image.naturalWidth}px`,
        height: `${image.naturalHeight}px`,
      });
    };
  }, [src]);

  return (
    <img
      src={src}
      alt={alt}
      width={imageSize.width}
      height={imageSize.height}
      style={{
        width: imageSize.width,
        height: imageSize.height,
        background: "#818080",
      }}
    />
  );
};

function createRandomComment(): Comment {
  return {
    _id: faker.string.uuid(),
    avatar: faker.image.avatar(),
    fullName: faker.person.fullName(),
    commentContent: faker.lorem.paragraph(8),
    image: faker.image.urlLoremFlickr({
      width: Math.ceil(Math.random() * 500) + 128,
      height: Math.ceil(Math.random() * 500) + 128,
    }),
    sendAt: faker.date.past(),
  };
}

function Card(comment: Comment) {
  return (
    <div className=" p-4 border-b">
      <header className=" flex">
        <img src={comment.avatar} className=" w-14 h-14 rounded-full mr-6" />
        <div>
          <div className="flex flex-col text-start">
            <span className="mb-2">{comment.fullName}</span>
            <span className="text-[#808080] text-sm">
              {comment.sendAt.toLocaleString()}
            </span>
          </div>
        </div>
      </header>
      <div className="pl-20 text-start">
        <div className=" mb-4">{comment.commentContent}</div>
        <DynamicImage
          src={comment.image}
          placeholderWidth="100px"
          placeholderHeight="100px"
        />
      </div>
    </div>
  );
}

function App() {
  const comments = Array.from({ length: 500 }, () => createRandomComment());

  return (
    <>
      <div className="max-w-[1280px] mx-auto my-0 text-center p-8">
        <div className="bg-white w-full">
          <VirtualList
            items={comments}
            itemRender={Card}
            estimatedHeight={50}
          ></VirtualList>
        </div>
      </div>
    </>
  );
}

interface VirtualListProps<T> {
  items: T[];
  itemRender: (item: T) => JSX.Element;
  estimatedHeight: number;
}

function VirtualList<T>({
  items,
  itemRender,
  estimatedHeight,
}: VirtualListProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const topRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const [itemHeights, setItemHeights] = useState<number[]>(
    new Array(items.length).fill(estimatedHeight)
  );
  const [visibleItems, setVisibleItems] = useState<
    (T & {
      index: number;
    })[]
  >([]);

  useEffect(() => {
    const newVisibleItems = [];
    const containerHeight = containerRef.current?.clientHeight || 0;
    const startIndex = Math.floor(0);
    const endIndex = Math.floor(containerHeight / estimatedHeight);
    for (let i = startIndex; i <= endIndex; i++) {
      newVisibleItems.push({
        …items[i],
        index: i,
      });
    }
    setVisibleItems(newVisibleItems);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const isEnd = entry.target === endRef.current; // false的话就是滚到可视列表项顶部了
            if (isEnd) {
              const newVisibleItems = […visibleItems];
              const lastItem = visibleItems[visibleItems.length - 1];
              const nextIndex = lastItem.index + 1;
              const nextItem = items[nextIndex];
              if (nextItem) {
                newVisibleItems.push({
                  …nextItem,
                  index: nextIndex,
                });

                newVisibleItems.shift();
                setVisibleItems(newVisibleItems);
              }
            } else {
              const newVisibleItems = […visibleItems];
              const firstItem = visibleItems[0];
              const prevIndex = firstItem.index - 1;
              const prevItem = items[prevIndex];
              if (prevItem) {
                newVisibleItems.unshift({
                  …prevItem,
                  index: prevIndex,
                });
                newVisibleItems.pop();
                setVisibleItems(newVisibleItems);
              }
            }
          }
        });
      },
      {
        root: containerRef.current,
        rootMargin: `${estimatedHeight}px`,
      }
    );

    if (topRef.current) {
      observer.observe(topRef.current);
    }

    if (endRef.current) {
      observer.observe(endRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [items, estimatedHeight, visibleItems]);

  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      const newHeights = […itemHeights];
      entries.forEach((entry) => {
        const index = itemRefs.current.indexOf(entry.target as HTMLElement);
        const height = entry.contentRect.height;
        newHeights[index] = height;
      });
      if (!isEqual(newHeights, itemHeights)) {
        setItemHeights(newHeights);
      }
    });
    itemRefs.current.forEach((itemRef, index) => {
      if (itemRef && visibleItems.some((item) => item.index === index)) {
        observer.observe(itemRef);
      } else {
        if (!itemRef) return;
        observer.unobserve(itemRef);
      }
    });
    return () => {
      observer.disconnect();
    };
  }, [visibleItems, itemHeights]);

  return (
    <div
      className="h-[calc(100vh-4rem)] bg-white w-full overflow-auto"
      ref={containerRef}
    >
      <div
        className="relative"
        style={{
          height: itemHeights.reduce((a, b) => a + b, 0),
        }}
      >
        {visibleItems.map((item, index) => {
          return (
            <div
              key={item.index}
              ref={(el) => {
                if (el) {
                  itemRefs.current[item.index] = el;

                  if (index === 0) {
                    topRef.current = el;
                  }
                  if (index === visibleItems.length - 1) {
                    endRef.current = el;
                  }
                }
              }}
              className="absolute"
              style={{
                top: itemHeights
                  .slice(0, item.index)
                  .reduce((a, b) => a + b, 0),
              }}
            >
              {itemRender(item)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const app = document.getElementById('app');
const root = createRoot(app!)
root.render(<App />);```

## 第三方库

<https://github.com/bvaughn/react-window>

<https://ahooks.js.org/zh-CN/hooks/use-virtual-list>

<https://arco.design/react/components/list#%E6%97%A0%E9%99%90%E9%95%BF%E5%88%97%E8%A1%A8>
````
