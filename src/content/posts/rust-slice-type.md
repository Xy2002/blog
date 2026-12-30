---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "3. Slice 类型"
slug: rust-slice-type
featured: false
draft: false
tags:
  - Rust
description: "在 Rust 中，slice 是一种引用类型，它允许你引用一段连续的集合数据，而不需要复制这些数据。Slice 通常用于操作数组或 Vec 中的一部分元素，提供了一种灵活、安全的方法来访问集合的子集。"
---

在 Rust 中，**slice** 是一种引用类型，它允许你引用一段连续的集合数据，而不需要复制这些数据。Slice 通常用于操作数组或 `Vec` 中的一部分元素，提供了一种灵活、安全的方法来访问集合的子集。

## 特性

1. **引用部分集合**
   Slice 是对集合的一部分的引用，因此它本身不拥有数据，背后仍然依赖于底层集合（比如数组或 `Vec`）。
2. **定长**
   Slice 引用的集合是连续的，并且其长度在运行时确定，不可改变。
3. **语法**
   使用切片语法 `[开始索引..结束索引]` 来创建 slice，其中包含 `开始索引`，但不包含 `结束索引`。

## 示例

```rust
fn main() {
    let arr = [1, 2, 3, 4, 5];
    let slice = &arr[1..4]; // 引用 arr 的一部分 [2, 3, 4]
    println!("{:?}", slice); // 输出: [2, 3, 4]

	let s = String::from("hello");
	let slice = &s[0..2];
	let slice = &s[..2]; //可以省略0
	
	let len = s.len();
	let slice = &s[3..len];
	let slice = &s[3..]; // 可以省略len

	let len = s.len();
	let slice = &s[0..len];
	let slice = &s[..];// 甚至可以省略头尾，直接获取整个字符串的 slice
}
```
