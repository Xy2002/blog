---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "Slice 类型"
slug: rust-slice-type
featured: false
draft: false
tags:
  - Rust
description: "slice 是对一段连续数据的借用，不拷贝、不拥有。&str 是字符串的 slice，&[T] 是数组和 Vec 的 slice。用它代替返回下标，能让数据被改时编译器直接拦住。"
---

假设要写一个函数，取出字符串里的第一个单词。最直觉的写法是返回第一个空格的下标，调用方再拿下标去切。但是下标和字符串之间没有任何绑定关系，调用方拿到下标之后把字符串清空了，下标还留着，再用它切字符串要么切错要么 panic，编译器对此一无所知。

slice 解决的就是这个问题。它是对集合中一段连续数据的引用，不拥有数据，也不拷贝数据。返回一个 `&str` 切片而不是下标，切片和原字符串的借用关系写在类型里，原字符串被改动或者释放时，编译器会直接拦住。

## slice 长什么样

用范围语法创建 slice，左闭右开，包含起始下标，不包含结束下标：

```rust
fn main() {
    let arr = [1, 2, 3, 4, 5];
    let slice = &arr[1..4];
    println!("{:?}", slice); // [2, 3, 4]

    let s = String::from("hello world");
    let hello = &s[0..5];
    let world = &s[6..11];
    println!("{hello} {world}");
}
```

范围的两端都可以省略。`&s[..5]` 从头开始，`&s[6..]` 到结尾，`&s[..]` 是整个字符串。省略写法在切首尾时很常见，写全了反而啰嗦。

slice 在内存里是两个东西：指向起始位置的指针，加上长度。这种引用叫 fat pointer，因为比普通指针多带一个长度。长度在运行时确定，所以 slice 的大小运行时才知道，类型写作 `str` 或 `[T]`，实际使用时几乎总是以引用的形式出现，`&str` 和 `&[T]`。可以看出这也是为什么函数参数里写 `&str` 而不是 `str`，裸的 `str` 大小不定，不能直接放在栈上。

## 回到第一个单词的问题

用 slice 重写取第一个单词：

```rust
fn first_word(s: &str) -> &str {
    let bytes = s.as_bytes();
    for (i, &item) in bytes.iter().enumerate() {
        if item == b' ' {
            return &s[..i];
        }
    }
    &s[..]
}

fn main() {
    let mut s = String::from("hello world");
    let word = first_word(&s);
    // s.clear(); // 编译错误：word 还借用着 s
    println!("{word}");
}
```

`word` 借用着 `s` 的一部分，`s.clear()` 需要可变借用，两者冲突，编译不过。换成返回下标的版本，这段代码能编译，运行时才出问题。slice 把「这个下标属于哪个字符串」这层关系交给了借用检查器，这是它比下标强的地方。

参数类型还有个细节值得注意：`first_word` 的参数写的是 `&str` 而不是 `&String`。这样 `String` 的引用、字符串字面量、已有的 slice 都能传进来，因为 `&String` 会自动转成 `&str`。函数参数能写 `&str` 就别写 `&String`，适用面宽一截，调用方少写转换。同理，数组和 `Vec` 的参数写 `&[T]`，两种来源都能接。

## 字符串 slice 的坑：UTF-8 边界

字符串 slice 的下标是字节下标，不是字符下标。英文一个字符一个字节，没感觉；中文在 UTF-8 里一个字占 3 个字节，切在字符中间会直接 panic：

```rust
let s = String::from("你好世界");
let a = &s[..3]; // "你"，没问题
// let b = &s[..4]; // panic：切在了"好"的中间
```

这是字符串 slice 最常见的崩溃来源。处理中文文本时按字节下标切分基本都会踩，正确做法是先用 `char_indices` 找到字符边界的字节位置，或者用 `chars` 按字符迭代。拿不准下标安不安全的时候，用 `s.get(..4)` 代替 `&s[..4]`，越界或者切错边界时返回 `None`，不 panic。`get` 和直接索引的取舍很明确：下标是代码里写死的常量、确信合法，用索引；下标来自外部输入或者计算结果，用 `get`。

同样的规则适用于数组 slice，`&arr[1..10]` 在长度只有 5 的数组上会 panic，`arr.get(1..10)` 返回 `None`。

## 可变 slice 和只读 slice

slice 默认只读，想通过 slice 改原数据，要用 `&mut [T]`：

```rust
fn main() {
    let mut arr = [1, 2, 3, 4, 5];
    let slice = &mut arr[1..4];
    slice[0] = 20;
    println!("{:?}", arr); // [1, 20, 3, 4, 5]
}
```

改的是原数组，slice 本身不存数据。字符串这边没有可变 slice 的日常用法，`&mut str` 能改字节但是必须保证改完还是合法 UTF-8，标准库给的方法很少，改字符串一般还是走 `String` 的方法。

再来看看 slice 和 `Vec`、array 三者的分工。array 定长、存栈上，长度是类型的一部分；`Vec` 可增删、存堆上，拥有数据；slice 是借用视图，不拥有，只负责看一段。函数只需要读一段数据时，参数写 `&[T]`，调用方手里是 array 还是 `Vec` 都能传；函数需要拥有数据或者增删元素时，才用 `Vec`。把参数写成 `&Vec<T>` 是个常见毛病，能用但是把调用方限制死了，array 传不进来。

slice 还有一组顺手的方法，不用自己写循环。比如按分隔符切字符串返回的迭代器，底层就是一串 slice；`split_at` 把一个 slice 从中间分成两个互不重叠的 slice，两个都能同时可变借用，因为编译器知道它们不重叠：

```rust
let mut arr = [1, 2, 3, 4];
let (left, right) = arr.split_at_mut(2);
left[0] = 10;
right[0] = 30;
println!("{:?}", arr); // [10, 2, 30, 4]
```

自己写两个 `&mut arr[..2]` 和 `&mut arr[2..]` 会被借用检查器拒绝，因为它没法证明两段不重叠，`split_at_mut` 是标准库专门为这个场景开的口子。

字符串的很多方法返回的也是 slice，比如 `trim` 去掉首尾空白、`split` 按分隔符拆分，拿到的都是原字符串的片段，没有发生拷贝和分配。处理文本时先想能不能用 slice 完成，确认需要独立拥有的数据了，再调 `to_string` 或 `to_owned` 拷贝。反过来，每拆一段就拷贝成新 `String`，处理大文本时分配次数会失控。判断标准还是所有权：结果要活得比原数据久，或者要被修改，就拷贝；只是读一下、传给下一个函数，slice 就够。

最后留个边界：slice 借用的是原数据，原数据活多久 slice 才能活多久。想把 slice 存进结构体长期持有，就要写生命周期标注，复杂度立刻上一个台阶；多数场景下 slice 是函数参数和临时返回值，用完即弃，这个时候它是最省事的。真正要长期保存一段数据，拷贝成 `String` 或 `Vec` 拥有所有权，反而简单。
