---
author: Marshall
pubDatetime: 2026-04-12T13:25:39Z
title: "原型与原型链"
slug: prototype-and-prototype-chain
featured: false
draft: false
tags:
  - JavaScript
description: "JavaScript 在对象继承方面独辟蹊径，采用了所谓的 原型式继承（prototypal inheritance） 模型。与 Java 或 C++ 等语言中基于类的继承不同，JavaScript "
---

## 引言

JavaScript 在对象继承方面独辟蹊径，采用了所谓的 **原型式继承（prototypal inheritance）** 模型。与 Java 或 C++ 等语言中基于类的继承不同，JavaScript 中的对象直接从其他对象继承特性 。

原型继承的强大之处在于其固有的灵活性。相较于固化的类结构，原型允许更为动态和可变的对象关系。开发者可以运行时修改原型对象（尽管这通常伴随着风险），并且对象间的直接链接也为这种灵活性贡献良多 。这种动态性为后续讨论 `Object.create()` 方法乃至 ES6 类仅仅是"语法糖"的本质奠定了基础。

## 核心概念

### 函数的 prototype 属性

在 JavaScript 中，几乎每个函数（除了箭头函数、绑定函数等少数例外 ）在创建时都会自动获得一个名为 `prototype` 的特殊属性 。这个 `prototype` 属性本身是一个对象 。默认情况下，这个对象包含一个 `constructor` 属性，该属性指回函数自身 。

Function.prototype 的主要角色是充当一个"蓝图"。当该函数被用作构造函数并通过 new 关键字创建新对象时，这个 prototype 对象就会成为新创建对象的内部原型（`Prototype`）。因此，添加到 MyConstructor.prototype 上的方法和属性，对于所有通过 new MyConstructor() 创建的实例都是可用的。

```JavaScript
function Dog(name) {
  this.name = name;
}
// Dog.prototype 是一个对象。默认情况下：
// Dog.prototype.constructor === Dog
console.log(typeof Dog.prototype); // "object"
console.log(Dog.prototype.constructor === Dog); // true

Dog.prototype.bark = function() {
  console.log("Woof!");
};

let spot = new Dog("Spot");
// spot 对象自身没有 bark 方法，但它可以访问 Dog.prototype.bark
spot.bark(); // 输出 "Woof!"
```

函数（例如 `Dog`）的 `prototype` 属性常常引起混淆。需要明确的是，它并非该函数自身的原型，而是当该函数作为构造函数使用时，为其创建的实例所指定的原型对象 。换言之，`Dog.prototype` 不是 `Dog` 函数的原型，而是 `spot` 对象的原型。这个名称 `prototype` 在此语境下确实有些误导性。

### 对象的内部原型 (`Prototype`)

除了少数例外（如作为原型链顶端的 `Object.prototype`，其原型为 `null`；以及通过 `Object.create(null)` 创建的对象），JavaScript 中的每个对象都有一个内部的、隐藏的属性，在规范中被称为 `Prototype`。这个属性是一个指向另一个对象的链接或引用 。当在对象本身上找不到某个属性时，JavaScript 引擎就会沿着这个 `Prototype` 链接去其原型对象上查找。

`Prototype` 的设置方式主要有：

-   **`new Constructor()`**: 当使用 `new Constructor()` 创建对象时，新对象的 `Prototype` 被设置为 `Constructor.prototype` 。
-   **`Object.create(protoObj)`**: 此方法显式创建一个新对象，其 `Prototype` 就是 `protoObj` 。
-   **对象字面量**: 通过对象字面量（例如 `{}`）创建的对象，其 `Prototype` 通常是 `Object.prototype` 。

访问对象的 `Prototype`：

-   **`Object.getPrototypeOf(obj)`**: 这是 ECMAScript 5 及以后版本推荐的标准方法 。
-   **`obj.__proto__`**: 这是一个非标准但被广泛支持的属性（现已不推荐使用），历史上曾用于访问（甚至设置）`Prototype`。应强调使用 `Object.getPrototypeOf()` 进行读取，并在必要时谨慎使用 `Object.setPrototypeOf()` 进行设置 。

```JavaScript
function Cat(name) { this.name = name; }
Cat.prototype.meow = function() { console.log("Meow"); };
let whiskers = new Cat("Whiskers");

console.log(Object.getPrototypeOf(whiskers) === Cat.prototype); // true
// whiskers.__proto__ === Cat.prototype; // true，但应使用Object.getPrototypeOf
whiskers.meow(); // 输出 "Meow"
```

对象的 `Prototype` 链接是实现继承的**运行时机制**，而构造函数的 `prototype` 属性则是在对象创建时（特指使用 `new` 操作符时）的一个**配置点**。`new` 操作符根据 `Constructor.prototype` 来设置新实例的 `Prototype` 链接 。一旦对象被创建，`Prototype` 链接便成为属性查找的依据 。如果在实例创建之后修改了 `Constructor.prototype` 指向一个全新的对象，那么已创建实例的 `Prototype` （在创建时已设定）并不会自动改变以指向这个新的 `Constructor.prototype` 对象。然而，如果是在实例已经链接到的那个*原始* `Constructor.prototype` 对象上添加新属性，那么实例将能够访问到这些新添加的属性 。这一区别突显了原型链的动态特性以及这两个概念各自的具体作用。

## 原型链

### 链的形成

对象的 `Prototype` 属性创建了一个到另一个对象的链接。这个"另一个对象"同样拥有自己的 `Prototype`，如此层层链接，便形成了一条由对象组成的链条，即**原型链** 。

可以将其视化为：对象实例 ---> 它的原型对象 ---> 原型对象的原型对象 --->… ---> Object.prototype ---> null。

```JavaScript
function Animal() {}
Animal.prototype.eat = function() { console.log("eating…"); };

function Bird() {}
// 使 Bird.prototype 继承自 Animal.prototype
Bird.prototype = Object.create(Animal.prototype);
// 修正 constructor 属性，使其指向 Bird 自身，这非常重要
Bird.prototype.constructor = Bird;
Bird.prototype.fly = function() { console.log("flying…"); };

let sparrow = new Bird();
sparrow.eat(); // 输出 "eating…"
sparrow.fly(); // 输出 "flying…"

// 原型链: sparrow Prototype -> Bird.prototype Prototype -> Animal.prototype Prototype -> Object.prototype Prototype -> null
// sparrow.__proto__ === Bird.prototype
// Bird.prototype.__proto__ === Animal.prototype
// Animal.prototype.__proto__ === Object.prototype
// Object.prototype.__proto__ === null
```

### 属性和方法查找（委托）

当尝试访问一个对象的属性（如 `obj.propName`）或调用其方法（如 `obj.methodName()`）时，JavaScript 引擎首先检查该属性或方法是否存在于对象 `obj` 自身（作为"自有属性"）。

如果未在对象自身找到，引擎会沿着 `Prototype` 链接，向上追溯到原型链中的下一个对象，并在那里进行查找。此过程会沿着原型链持续向上，直到找到该属性/方法，或者到达链的末端 。

一个至关重要的细节是，当执行一个继承来的方法时，方法内部的 `this` 关键字仍然指向最初调用该方法的那个对象实例，而不是定义该方法的原型对象 。这使得共享的方法能够操作各个实例特有的数据。

```JavaScript
var o = {
  a: 2,
  m: function() { return this.a + 1; }
};
console.log(o.m()); // 3, 此时 'this' 指向 o

var p = Object.create(o); // p 继承自 o
p.a = 12; // p拥有自己的 'a' 属性
console.log(p.m()); // 13, 当调用 p.m 时, 'this' 指向 p。
                   // 因此 'this.a' 变成了 p.a
```

原型链实现的是一种"委托"（delegation）而非"复制"（copying）的机制。对象实例并不会获得继承方法的独立副本；相反，它们将方法的调用委托给原型链上层的对象去执行。这种模型非常节省内存，因为共享的方法只需在原型对象中存在一份即可 。

### 链的终点：`Object.prototype` 和 `null`

绝大多数 JavaScript 对象最终都继承自 `Object.prototype` 。这个特殊的对象提供了一系列通用的方法，如 `hasOwnProperty()`、`toString()`、`valueOf()` 等，几乎所有对象都可以使用这些方法 。

`Object.prototype` 自身的 `Prototype` 是 `null` 。这个 `null` 值标志着原型链的终结。

如果在整个原型链（直至 `Object.prototype`）中都未能找到某个属性或方法，并且 `Object.prototype` 自身也不包含该属性或方法，那么查找过程在 `null` 处停止。此时，访问属性会返回 `undefined`，而尝试调用一个 `undefined` 的方法则会抛出 `TypeError` 。

值得注意的是，可以使用 `Object.create(null)` 创建以 `null` 作为其直接原型的对象。这类对象不继承自 `Object.prototype`，因此除非显式定义，否则它们将不具备如 `toString()` 等标准方法 。这种做法在创建"纯粹"的、用作字典或哈希表的对象时非常有用，可以避免与 `Object.prototype` 上的属性发生潜在冲突。

`Object.prototype` 的原型（即 `null`）的不可变性，是 JavaScript 语言稳定性的一个关键设计。规范规定 `Object.prototype` 是核心 JavaScript 语言中唯一一个其原型不可变的对象——`Object.prototype` 的原型永远是 `null` 且不可更改 。如果 `Object.prototype` 的原型可以被重新赋值，那么几乎所有 JavaScript 对象的行为都可能被从根本上破坏，从而导致整个环境的混乱。这种不可变性确保了对象系统的稳固基础。

## 创建对象与建立原型

### 构造函数与 `new` 操作符

构造函数在 JavaScript 中常用于定义特定"类型"对象的蓝图。当与 `new` 操作符结合使用时，会发生一系列特定步骤来创建和初始化对象实例 ：

1. **创建新的空对象**：首先，`new` 操作符会创建一个全新的、普通的空 JavaScript 对象。我们称之为 `newInstance`。
2. **设置 `newInstance` 的 `Prototype`**：接着，`newInstance` 的内部 `Prototype` 属性会被指向构造函数的 `prototype` 属性（即 `Constructor.prototype`）。这是建立继承关系的关键步骤。
3. **绑定 `this` 并执行构造函数**：构造函数（`Constructor`）会被调用，其内部的 `this` 关键字此时被绑定到 `newInstance`。在构造函数内部对 `this` 赋的任何属性，都会成为 `newInstance` 的自有属性。
4. **返回新对象**：如果构造函数没有显式返回一个对象类型的值，那么 `newInstance` 会被自动返回。如果构造函数显式返回了一个非原始类型值（即一个对象），则该返回值将作为 `new` 表达式的结果。

通过上述第 2 步，构造函数的 `prototype` 属性就成为了其创建实例的原型 。

```JavaScript
function Car(make, model) {
  this.make = make; // 自有属性
  this.model = model; // 自有属性
}
Car.prototype.displayInfo = function() { //原型上的方法
  console.log(`Car: ${this.make} ${this.model}`);
};

let myCar = new Car("Toyota", "Camry");
myCar.displayInfo(); // 访问 Car.prototype 上的方法，输出 "Car: Toyota Camry"
console.log(Object.getPrototypeOf(myCar) === Car.prototype); // true
```

`new` 操作符实际上自动化了对象创建和原型链接的繁琐过程。若没有 `new`，开发者将不得不手动创建对象，然后手动将其 `Prototype` 链接到期望的原型对象，最后再调用初始化逻辑。`new` 操作符（如 中详述）将这些步骤封装起来，简化了在 ES6 之前 JavaScript 中最常见的对象创建模式。

### `Object.create()`：显式指定原型

`Object.create()` 方法提供了一种更为直接的方式来创建对象并指定其原型 。其基本语法为：`Object.create(proto, [propertiesObject])`。

-   `proto`：这个参数将成为新创建对象的 `Prototype`。
-   `propertiesObject`（可选）：一个对象，其可枚举的自有属性将作为属性描述符添加到新对象上（类似于 `Object.defineProperties()` 的第二个参数）。

`Object.create()` 赋予了开发者对设置对象 `Prototype` 的直接控制权，这比 `new` 关键字隐式设置原型的方式更为明确 。

```JavaScript
const animalPrototype = {
  speak: function() { console.log(`${this.sound} I say!`); }
};
const dog = Object.create(animalPrototype);
dog.sound = "Woof";
dog.speak(); // 输出 "Woof I say!"
console.log(Object.getPrototypeOf(dog) === animalPrototype); // true
```

**创建原型为 `null` 的对象 (`Object.create(null)`)：** 这类对象不继承自 `Object.prototype` 。它们常用于创建"纯净"的字典或映射，以避免与 `Object.prototype` 上的属性（如 `hasOwnProperty`）发生冲突 。

**模拟 `new` 操作符 (源自 )：** 虽然 `Object.create(Constructor.prototype)` 结合 `Constructor.call(this,…args)` 可以复制 `new Constructor(…args)` 的行为，但对于这种标准构造模式，`new` 更为简洁。

```JavaScript
function MyConstructor(value) {
  this.value = value;
}
MyConstructor.prototype.getValue = function() { return this.value; };

// 使用 new
const obj1 = new MyConstructor(10);
console.log(obj1.getValue()); // 10

// 使用 Object.create() 模拟 new
const obj2 = Object.create(MyConstructor.prototype); // 1. 创建对象并设置原型
MyConstructor.call(obj2, 20); // 2. 执行构造函数逻辑
console.log(obj2.getValue()); // 20
```

`Object.create()` 将对象创建与构造函数解耦，从而实现了超越传统基于构造函数方法的更灵活的继承模式。它是真正原型式继承的基石。正如 所指出的："当你使用 `Object.create` 创建对象时，你获得了选择其原型对象的能力。" 这种选择任意对象作为原型的能力，而不仅仅是 `Constructor.prototype` 对象，开启了诸如委托给任意对象的模式（如 中原型继承示例所示）。这更符合对象从其他对象继承的核心思想，而非类从类继承。

### 表格：new Constructor() 与 Object.create(Constructor.prototype) 对比

| 特性                   | new Constructor(…args)                         | Object.create(Constructor.prototype) (+ Constructor.call(obj,…args)) |
| ---------------------- | ---------------------------------------------- | -------------------------------------------------------------------- |
| 主要用途               | 创建由构造函数定义的"类型"的实例。             | 创建具有特定、显式选择的原型的对象。                                 |
| 构造函数执行           | 自动执行 Constructor，并将 this 绑定到新对象。 | 构造函数需要显式调用（例如，使用 .call()）。                         |
| `Prototype` 设置为 | Constructor.prototype                          | 作为第一个参数传递给 Object.create() 的对象。                        |
| "自有"属性             | 通常在构造函数内部初始化。                     | 通常在创建后添加，或通过可选的 propertiesObject 参数添加。           |
| 简洁性                 | 对于标准的基于构造函数的实例化更为简洁。       | 若模拟 new 则更冗长，但对于纯粹的原型链接更为直接。                  |

## 继承的实际应用

### 实现原型式继承（ES6 之前的"经典"模式）

在 ES6 的 `class` 语法出现之前，开发者们采用多种模式来实现类似类继承的效果，目标是让 `ChildConstructor` 的实例能够继承 `ParentConstructor.prototype` 上的方法。一种常见的模式利用 `Object.create` 来链接原型，具体步骤如下：

1. **调用父构造函数**：在子构造函数（`ChildConstructor`）内部，使用 `ParentConstructor.call(this,…args)` 来调用父构造函数。这一步的目的是让子实例继承父构造函数中定义的"自有"实例属性 。
2. **链接原型**：通过 `ChildConstructor.prototype = Object.create(ParentConstructor.prototype);` 这行代码，将子构造函数的原型设置为一个新创建的对象，这个新对象的原型是父构造函数的原型。这样就建立了方法继承的原型链 。
3. **重置构造函数属性**：上一步操作会覆盖 `ChildConstructor.prototype`原有的 `constructor` 属性（该属性原本指向 `ChildConstructor` 自身）。因此，需要通过 `ChildConstructor.prototype.constructor = ChildConstructor;` 将其修正回来，以保持 `constructor` 属性的正确指向 。

```JavaScript
function Animal(name) {
  this.name = name;
}
Animal.prototype.speak = function() {
  console.log(`${this.name} makes a sound.`);
};

function Dog(name, breed) {
  Animal.call(this, name); // 1. 继承 'name' 属性
  this.breed = breed;
}
// 2. Dog.prototype 继承自 Animal.prototype
Dog.prototype = Object.create(Animal.prototype);
// 3. 重置 constructor 属性
Dog.prototype.constructor = Dog;

Dog.prototype.bark = function() { // Dog 特有的方法
  console.log(`${this.name} barks: Woof!`);
};

const myDog = new Dog("Buddy", "Golden Retriever");
myDog.speak(); // "Buddy makes a sound." (继承自 Animal.prototype)
myDog.bark();  // "Buddy barks: Woof!" (Dog.prototype 上的方法)
```

ES6 之前的这些"经典"继承模式，实质上是尝试使用 JavaScript 的原型特性来模拟基于类的结构。这些通常涉及多个手动步骤，过程相对繁琐且容易出错（如忘记重置 `constructor` 属性），这也凸显了后来 ES6 `class` 语法糖的必要性和便利性 。理解这段历史背景有助于更好地体会 ES6 类的价值。

### 属性遮蔽 (Property Shadowing) 和 方法覆盖 (Method Overriding)

当一个对象拥有一个与原型链上某个属性同名的"自有"属性时，这个自有属性会"遮蔽"或"隐藏"原型链上的同名属性。当访问该属性时，JavaScript 会首先找到这个自有属性并使用其值 。

当为一个对象的属性赋值时（例如 `obj.prop = value`），这个操作总是在 `obj` 对象自身上创建或修改一个自有属性。它并不会修改原型链上同名的属性（除非原型链上的属性是一个带有 setter 的访问器属性）。

```JavaScript
const parent = { value: "parent value" }; 
const child = Object.create(parent); 
console.log(child.value);
 // "parent value" (继承自 parent) 
child.value = "child value"; 
 // 在 child 上创建自有属性 value，遮蔽了 parent.value 
console.log(child.value); 
 // "child value" (访问 child 的自有属性) 
 console.log(parent.value);
// "parent value" (parent 上的属性未受影响)
```

属性遮蔽是实现实例特定状态的关键机制。它允许单个对象拥有其属性的特定版本，同时仍然可以从其原型继承默认行为或值。这是对象在共享原型方法的同时保持其个体特征的基础 。

与属性遮蔽类似，如果一个对象（或其直接原型，如 `Child.prototype`）定义了一个与原型链上层（例如 `Parent.prototype`）的方法同名的方法，那么"更近"的那个方法将被使用。这有效地覆盖了该类型实例所继承的方法 。

```JavaScript
function Beverage() {}
Beverage.prototype.drink = function() { return "Sipping generic beverage."; };

function Coffee() {}
Coffee.prototype = Object.create(Beverage.prototype);
Coffee.prototype.constructor = Coffee;

// 覆盖 Coffee 实例的 drink 方法
Coffee.prototype.drink = function() { return "Sipping delicious coffee!"; };

let myCoffee = new Coffee();
console.log(myCoffee.drink()); // "Sipping delicious coffee!" (调用的是 Coffee.prototype.drink)

let genericDrink = new Beverage();
console.log(genericDrink.drink()); // "Sipping generic beverage." (调用的是 Beverage.prototype.drink)
```

方法覆盖使得在原型系统中实现多态性成为可能。子类型可以为其超类型中定义的行为提供专门的实现，同时仍然遵循一个共同的接口。即使没有正式的"类"，JavaScript 也通过原型链实现了这种强大的特性，从而能够创建灵活且可扩展的系统 。

## JavaScript 中的继承方式概览

JavaScript 提供了多种实现继承的方式，从传统的基于原型的模式到现代的类语法糖。理解这些不同的方法有助于开发者根据具体场景选择最合适的继承策略。

### 原型式继承 (Prototypal Inheritance)

这是 JavaScript 继承的核心机制。

-   **使用构造函数和 `prototype` 属性 (ES6 之前)**: 这是在 ES6 类出现之前最主流的继承方式。如本文"实现原型式继承（ES6 之前的'经典'模式）"中所述，通过将子构造函数的 `prototype` 指向父构造函数原型的一个实例（通常通过 `Object.create(Parent.prototype)` 创建），并配合 `Parent.call(this,…)` 来继承实例属性 。
-   **使用 `Object.create()`**: `Object.create()` 方法可以直接创建一个新对象，并将指定对象作为新对象的原型 。这提供了一种更纯粹的原型式继承，可以不依赖构造函数。

```JavaScript
 // 示例
 const animal = {
   makeSound: function() {
     console.log(this.sound);
   }
 };
 const dog = Object.create(animal);
 dog.sound = "Woof";
 dog.makeSound(); // 输出 "Woof"
 console.log(Object.getPrototypeOf(dog) === animal); // true
```

### ES6 `class` 语法 (ES6 Class Syntax)

如本报告第 6 节"ES6 类：现代语法糖"所详述，ES6 引入的 `class`、`constructor`、`extends`、`super` 等关键字，为 JavaScript 的原型继承提供了更简洁和易于理解的语法封装 。尽管语法上更接近传统面向对象语言，但其底层仍然是原型继承机制 。

```JavaScript
// 示例 (源自 [26])
class Animal {
constructor(name) {
 this.name = name;
}
speak() {
 return `${this.name} makes a noise.`;
}
}

class Dog extends Animal {
constructor(name, breed) {
 super(name); // 调用父类构造函数
 this.breed = breed;
}
speak() {
 return `${super.speak()} ${this.name} barks!`; // 调用父类方法并扩展
}
}

const myDog = new Dog("Buddy", "Golden Retriever");
console.log(myDog.speak()); // "Buddy makes a noise. Buddy barks!"
```

### 混入 (Mixins)

混入模式允许将可复用的功能从多个源对象"混入"到一个目标对象或类的原型中，而无需建立严格的父子继承关系 。这是一种实现组合优于继承的方式。

-   **实现方式**: 通常使用 `Object.assign()` 将一个或多个源对象的属性（通常是方法）复制到目标对象的 `prototype` 上 。

```JavaScript
  // 示例
  const canFly = {
    fly() { console.log(`${this.name} is flying!`); }
  };
  const canSwim = {
    swim() { console.log(`${this.name} is swimming!`); }
  };

  function Bird(name) {
    this.name = name;
  }
  // 将飞行和游泳能力混入到 Bird 的原型中
  Object.assign(Bird.prototype, canFly, canSwim);

  const duck = new Bird('Duck');
  duck.fly(); // 输出: Duck is flying!
  duck.swim(); // 输出: Duck is swimming!
```

-   **优点**:
-   **代码复用**: 轻松地在不同类之间共享通用功能 。
-   **避免深层继承链**: 通过组合行为而非创建复杂的继承层次结构，可以使代码结构更扁平、更易于管理 。
-   **灵活性和模块化**: 可以按需将特定功能混入到需要的类中 。
-   **缺点**:
-   **命名冲突**: 如果多个混入对象或目标类原型中存在同名属性或方法，后混入的会覆盖先前的，可能导致意外行为。
-   **来源不明确**: 当一个类混入了多个对象的行为时，可能难以追踪某个特定方法或属性的原始来源。
-   **隐式依赖**: 混入的方法可能依赖于混入的目标对象上存在的某些属性或方法（例如上例中的 `this.name`），这种依赖关系不是显式的。

### 函数式继承 (Functional Inheritance)

函数式继承是一种不直接使用 `new` 关键字或 `prototype` 属性的继承模式。它通过在一个工厂函数内部创建对象，并向该对象添加属性和方法（通常利用闭包来创建私有状态），然后返回这个新对象来实现 。子"类"通过调用父"类"的工厂函数并扩展返回的对象来"继承"。

```JavaScript
// 示例
function createAnimal(spec) {
const _name = spec.name; // 私有变量
const obj = {};         // 创建一个新对象

obj.getName = function() { // 公有方法，可以访问私有变量
  return _name;
};
obj.makeSound = function() {
  return "Generic sound";
};
return obj;
}

function createDog(spec) {
const dog = createAnimal(spec); // 调用父工厂函数，获取基础对象

dog.breed = spec.breed;
dog.bark = function() {
  return "Woof!";
};
// 可以覆盖父类方法
const parentMakeSound = dog.makeSound;
dog.makeSound = function() {
  return `${dog.getName()} says ${dog.bark()} (originally: ${parentMakeSound()})`;
};
return dog;
}

const myDog = createDog({ name: "Buddy", breed: "Golden Retriever" });
console.log(myDog.getName());     // 输出: Buddy
console.log(myDog.makeSound());   // 输出: Buddy says Woof! (originally: Generic sound)
console.log(myDog.breed);         // 输出: Golden Retriever
// console.log(myDog._name);      // undefined, _name 是私有的
```

-   **优点**:
    -   **强大的封装性**: 利用闭包可以轻松创建真正的私有变量和方法，外部无法直接访问 。
    -   **避免 `this` 混淆**: 由于不依赖 `this` 的动态绑定，代码通常更易于理解和维护 。
    -   **灵活性**: 可以非常灵活地组合和扩展功能。
-   **缺点**:
    -   **性能开销**: 每次创建实例时，方法都会在实例上重新创建，而不是像原型继承那样共享。这可能导致更高的内存占用和略微的性能下降，尤其是在创建大量实例时 。
    -   **类型识别困难**: 由于不使用构造函数和原型链，`instanceof` 操作符无法用于判断对象类型 。
    -   **方法不共享**: 每个实例都拥有其方法的独立副本。

### 寄生组合式继承 (Parasitic Combination Inheritance)

在 ES6 `class` 语法出现之前，寄生组合式继承被广泛认为是实现基于类型的继承的最优模式 。它旨在结合原型链继承和构造函数盗用的优点，同时解决它们各自的缺点，特别是避免了传统组合继承中父类构造函数被调用两次的问题。

该模式的核心步骤如下：

1. **继承父类原型**: 创建一个继承自父类原型的新对象，并将其赋给子类的原型。这通常通过 `Object.create(Parent.prototype)` 实现。
2. **修正构造函数指针**: 将子类原型的 `constructor` 属性指回子类构造函数本身。
3. **继承父类实例属性**: 在子类构造函数内部，通过 `Parent.call(this,…)` 或 `Parent.apply(this,…)` 调用父类构造函数，以便子类实例能够继承父类定义的实例属性。

这种方式与本文描述的"经典"原型式继承模式非常相似，寄生组合式继承是对其思想的提炼和命名。

```JavaScript
// 辅助函数，用于实现原型继承
function inheritPrototype(childConstructor, parentConstructor) {
  const prototype = Object.create(parentConstructor.prototype); // 1. 创建父原型的一个副本
  prototype.constructor = childConstructor;                     // 2. 将副本的constructor指向子构造函数
  childConstructor.prototype = prototype;                       // 3. 将子构造函数的原型指向该副本
}

// 父类构造函数
function Animal(name) {
  this.name = name;
  this.features = ["breathing", "moving"]; // 引用类型实例属性
}
// 父类原型方法
Animal.prototype.getName = function() {
  return this.name;
};

// 子类构造函数
function Dog(name, breed) {
  Animal.call(this, name); // 3. 继承父类的实例属性 (如 name, features)
  this.breed = breed;
}

inheritPrototype(Dog, Animal); // 实现原型链继承

// 子类原型方法
Dog.prototype.getBreed = function() {
  return this.breed;
};

const dog1 = new Dog("Buddy", "Golden Retriever");
dog1.features.push("barking");
console.log(dog1.getName());    // 输出: Buddy
console.log(dog1.getBreed());   // 输出: Golden Retriever
console.log(dog1.features);   // 输出: ["breathing", "moving", "barking"]

const dog2 = new Dog("Lucy", "Poodle");
console.log(dog2.features);   // 输出: ["breathing", "moving"] (不受dog1影响)

console.log(dog1 instanceof Dog);    // true
console.log(dog1 instanceof Animal); // true
```

-   **优点**:
    -   **高效**: 只调用一次父类构造函数，避免了在子类原型上创建不必要的、多余的父类实例属性。
    -   **属性隔离与方法共享**: 实例属性（通过 `call/apply` 继承）是每个实例独有的，而原型方法（通过 `Object.create` 继承）是共享的，节省内存。
    -   **类型判断准确**: `instanceof` 和 `Object.prototype.isPrototypeOf()` 能够正确工作。
    -   在 ES6 之前，这被认为是实现类式继承最健壮和推荐的方式。
-   **缺点**:
    -   **实现略复杂**: 相对于其他一些模式，代码量稍多，需要一个辅助函数来实现原型的正确链接。
    -   **ES6 `class` 的简洁性**: ES6 的 `class extends` 语法提供了更为简洁和内置的解决方案，使得手动实现寄生组合式继承的必要性大大降低 。

## 实践考量与最佳实践

### 检查原型链

理解和检查对象的原型链对于调试和深入分析代码行为至关重要。有几种方法可以做到这一点：

-   **`Object.getPrototypeOf(obj)`**: 这是获取一个对象原型的标准和推荐方法 。
-   **`obj.constructor.prototype`**: 有时可以用来获取对象的原型，但需要注意 `constructor` 属性本身是可以被修改的，或者在原型被手动重新赋值而未妥善处理 `constructor` 属性时，它可能不会指向预期的构造函数 。
-   **`obj instanceof Constructor`**: 这个操作符检查 `Constructor.prototype` 是否出现在 `obj` 的原型链中的任何位置，关于 instanceof 的原理请看instanceOf 。
-   **`Prototype.isPrototypeOf(obj)`**: 这个方法检查 `Prototype` 对象是否存在于 `obj` 的原型链中 。

**遍历并打印原型链的示例 (改编自 )：**

```JavaScript
function logPrototypeChain(obj) {
  let current = obj;
  let count = 0;
  console.log("Inspecting prototype chain for:", obj);
  while (current && count < 10) { // count < 10 是为了防止在有问题的原型链（如循环引用）中无限循环
    console.log(count + ":", current);
    current = Object.getPrototypeOf(current);
    count++;
  }
  if (!current && count > 0) { // 如果 current 为 null，说明到达链尾
    console.log(count + ": null (end of chain)");
  } else if (count >= 10) {
    console.log("Stopped after 10 levels to prevent potential infinite loop.");
  }
}

// 示例用法：
// logPrototypeChain(new Date());
// logPrototypeChain();
// logPrototypeChain({});
```

### 检查属性归属

在 JavaScript 中，区分一个属性是对象自身的（自有属性）还是从原型链继承而来的是一项常见需求。

-   **`in` 操作符**:
    -   检查指定的属性是否存在于对象本身**或其原型链中的任何位置** 。
    -   如果 `propName` 是自有属性或继承属性，`'propName' in obj` 都会返回 `true`。
-   **`Object.prototype.hasOwnProperty(propName)`**:
    -   检查指定的属性是否为对象的**自有属性**（即非继承属性）。
    -   仅当 `obj` 直接拥有 `propName` 时才返回 `true`。
-   **`Object.hasOwn(obj, propName)` (ES2022)**:
    -   这是 `hasOwnProperty` 的现代推荐替代方案。它能正确处理通过 `Object.create(null)` 创建的对象（这些对象不继承 `hasOwnProperty` 方法）以及那些可能覆盖了 `hasOwnProperty` 方法的对象 。

选择使用 `in` 还是 `hasOwnProperty` (或 `Object.hasOwn`) 完全取决于开发者的意图。如果需要检查属性是否普遍可用（包括继承的），则使用 `in`；如果需要确定属性是否在实例上特地定义，则使用 `hasOwnProperty` 或 `Object.hasOwn`。错误地使用它们可能导致程序缺陷，尤其是在遍历对象属性时（例如，在 `for…in` 循环中，通常希望跳过继承的属性）。

```JavaScript
const parentObj = { inheritedProp: true };
const childObj = Object.create(parentObj);
childObj.ownProp = true;

console.log('ownProp' in childObj); // true (自有属性)
console.log(childObj.hasOwnProperty('ownProp')); // true
console.log(Object.hasOwn(childObj, 'ownProp')); // true (推荐)

console.log('inheritedProp' in childObj); // true (继承属性)
console.log(childObj.hasOwnProperty('inheritedProp')); // false
console.log(Object.hasOwn(childObj, 'inheritedProp')); // false

console.log('toString' in childObj); // true (继承自 Object.prototype)
console.log(childObj.hasOwnProperty('toString')); // false
console.log(Object.hasOwn(childObj, 'toString')); // false
```

### 表格： `in` 操作符 vs. `Object.prototype.hasOwnProperty()` vs. `Object.hasOwn()`

| 特性                                       | propName in object             | object.hasOwnProperty(propName)                 | Object.hasOwn(object, propName) (ES2022)  |
| ------------------------------------------ | ------------------------------ | ----------------------------------------------- | ----------------------------------------- |
| 检查自有属性                               | 是                             | 是                                              | 是                                        |
| 检查继承属性                               | 是                             | 否                                              | 否                                        |
| 是否适用于 Object.create(null) 创建的对象? | 是 (对于后续添加的自有属性)    | 否 (该方法未被继承)                             | 是                                        |
| 若 hasOwnProperty 被覆盖是否安全?          | 不适用                         | 否 (可能会调用被覆盖的版本)                     | 是                                        |
| 主要使用场景                               | 检查属性是否可通过该对象访问。 | 检查属性是否直接定义在对象上 (旧版代码中常见)。 | 检查属性是否直接定义在对象上 (现代推荐)。 |

## 面试

### 谈一谈对原型和原型链的理解

> **谈一谈对原型和原型链的理解**
> 在我看来，原型和原型链是 JavaScript 中非常核心和基础的概念，它们是理解 JavaScript 继承机制、对象间关系以及很多语言特性的关键。
>
> **首先，谈谈"原型"（Prototype）：**
>
> 1. **什么是原型？**
> 
>     - 在 JavaScript 中，函数（特指构造函数，虽然 ES6 引入了 `class`，但其底层仍然是基于原型）拥有一个特殊的属性，叫做 `prototype`。这个 `prototype` 属性本身是一个对象，我们通常称之为**原型对象**。
>     - 当我们通过 `new` 关键字调用一个构造函数来创建一个新的对象实例时，这个新创建的对象实例内部会有一个特殊的链接（在早期的规范中是 `__proto__` 属性，现在推荐使用 `Object.getPrototypeOf()` 方法来访问），这个链接会指向该构造函数的 `prototype` 对象。
>     - 简单来说，构造函数的 `prototype` 对象就是它所有实例对象的"原型"。实例对象可以"共享"原型对象上定义的属性和方法。
> 
> 2. **原型的作用：**
> 
>     - 最主要的作用就是**实现属性和方法的共享**。将一些通用的属性和方法定义在原型对象上，那么由该构造函数创建的所有实例都可以访问到这些属性和方法，这样就避免了在每个实例上都创建一份同样的属性和方法，从而节省了内存。
>     - 这是 JavaScript 实现**继承**的一种核心机制。
> 
> 3. **`constructor` 属性：**
> 
>     - 原型对象（比如 `Person.prototype`）通常会有一个 `constructor` 属性，这个属性默认指向其关联的构造函数本身（比如 `Person`）。这使得我们可以通过实例的原型来找到它的构造函数。
> 
> **其次，聊聊"原型链"（Prototype Chain）：**
>
> 1. **什么是原型链？**
> 
>     - 当试图访问一个对象的某个属性或方法时，JavaScript 引擎首先会查找对象本身是否拥有该属性或方法。
>     - 如果对象本身没有找到，它就会沿着内部的 `Prototype` 链接（也就是我们常说的 `__proto__` 指向的，或者通过 `Object.getPrototypeOf()` 获取的那个对象）去其原型对象上查找。
>     - 如果原型对象上也没有找到，那么 JavaScript 引擎会继续沿着原型对象的 `Prototype` 链接向上查找，直到找到该属性/方法，或者查找到原型链的顶端。
>     - 这种由对象及其原型，以及原型的原型……层层连接起来的结构，就形成了一个**原型链**。
> 
> 2. **原型链的顶端：**
> 
>     - 原型链的顶端通常是 `Object.prototype`。`Object.prototype` 本身也是一个对象，它包含了一些所有 JavaScript 对象都通用的方法，比如 `toString()`、`hasOwnProperty()`、`valueOf()` 等。
>     - `Object.prototype` 的原型是 `null`，表示原型链的终点。如果在 `Object.prototype` 上仍然找不到所需的属性或方法，那么访问就会返回 `undefined`（对于属性）或抛出错误（对于方法调用）。
> 
> 3. **原型链与继承：** - 原型链是 JavaScript 实现继承的主要方式。一个对象可以继承其原型对象的属性和方法，其原型对象又可以继承其自身原型对象的属性和方法，依此类推。 - 例如，我们创建一个数组 `let arr = []`。`arr` 的原型是 `Array.prototype`，`Array.prototype` 的原型是 `Object.prototype`。所以 `arr` 不仅可以使用 `Array.prototype` 上定义的方法（如 `push`, `pop`），也可以使用 `Object.prototype` 上定义的方法（如 `toString`）。
> **ES6 中的 `class`：**
> 
> 值得一提的是，ES6 引入的 `class` 语法，虽然看起来更像传统的面向对象语言，但其本质上仍然是基于原型和原型链的语法糖。`class` 的方法定义在类的 `prototype` 属性上，`extends` 关键字也是通过修改原型链来实现继承。
>
> **总结一下我对原型和原型链的理解：**
>
> -   **原型**是函数对象（特指构造函数）上的一个属性（`prototype`），它指向一个对象，这个对象包含了由该构造函数创建的实例所共享的属性和方法。
> -   每个对象都有一个内部链接指向其构造函数的原型对象，这个链接构成了**原型链**的基础。
> -   **原型链**是 JavaScript 引擎在查找对象属性或方法时遵循的路径，从对象本身开始，沿着原型链接逐级向上查找，直到找到目标或到达链的末端（`null`）。
> -   这个机制是 JavaScript 实现**继承和属性共享**的核心。
> 
> 理解原型和原型链对于编写高效、可维护的 JavaScript 代码至关重要，也有助于深入理解 JavaScript 的许多其他特性，比如 `this` 的指向、`instanceof` 操作符的工作原理、`Object.create()` 方法等。

> **回答思路**
>
> **我的回答思路是这样的：**
>
> 1. **开门见山，点明核心：** 首先强调原型和原型链是 JavaScript 的核心基础。
> 2. **分别解释，逐个击破：**
>     - **原型（Prototype）：**
>         - 定义：什么是函数的 `prototype` 属性，它是什么（一个对象）。
>         - 关联：它如何与 `new` 操作符和实例对象关联（通过内部的 `Prototype` 链接）。
>         - 作用：共享属性和方法，实现继承的基础。
>         - 补充：提及 `constructor` 属性。
>     - **原型链（Prototype Chain）：**
>         - 定义：属性/方法的查找机制，如何向上追溯。
>         - 顶端：`Object.prototype` 及其原型 `null`。
>         - 作用：实现继承，对象间属性/方法的委托查找。
> 3. **实例佐证，具体形象：** 通过一个简单的构造函数和实例的例子，清晰地展示原型和原型链的实际运作方式，并验证关键的链接关系。
> 4. **联系现代语法，展现广度：** 提及 ES6 `class` 与原型、原型链的关系，表明自己理解其底层实现。
> 5. **总结提升，强调重要性：** 最后再次总结两者的定义和核心作用，并强调理解它们对于 JavaScript 开发的重要性。
> 6. **留有余地，鼓励互动：** 回答完毕后，通过停顿暗示可以进行更深入的交流。

> **系统化回答建议**
>
> -   **定义与区分 (What & Difference):**
> 
>     -   **原型 (Prototype):** 清晰定义构造函数的 `prototype` 属性（它是一个对象）。
>     -   **实例的内部原型链接:** 解释实例如何通过 `Prototype` (或 `__proto__`, `Object.getPrototypeOf()`) 指向构造函数的 `prototype` 对象。
>     -   **原型链 (Prototype Chain):** 描述由这些链接构成的查找路径。
> 
> -   **工作机制 (How it Works):**
> 
>     -   **属性/方法查找:** 详细描述当访问对象属性时，引擎如何先查找自身，再沿原型链向上查找。
>     -   **原型链的终点:** `Object.prototype` -> `null`。
> 
> -   **核心作用与目的 (Why it Exists):**
> 
>     -   **属性/方法共享:** 节省内存，提高效率。
>     -   **继承:** JavaScript 实现继承的核心机制。
> 
> -   **关键点与相关概念 (Key Points & Related Concepts):**
> 
>     -   `constructor` 属性的作用。
>     -   `Object.prototype` 及其包含的通用方法。
>     -   相关 API：`Object.getPrototypeOf()`, `Object.setPrototypeOf()` (慎用), `Object.create()`, `instanceof`, `hasOwnProperty()`。
>     -   与 ES6 `class` 的关系（语法糖）。
> 
> -   **实际应用与影响 (Practical Application & Impact):**
> 
>     -   如何利用原型进行代码组织和复用。
>     -   理解原型链对于调试（例如，`undefined` 属性的来源）和性能优化的意义（虽然现代引擎优化很多，但深层原型链查找理论上仍有开销）。
>     -   避免直接修改内置对象的原型（如 `Array.prototype`），除非有非常充分的理由并了解其潜在风险。
> 
> -   **总结 (Conclusion):**
> 
>     -   简明扼要地重申原型和原型链在 JavaScript 中的核心地位。

### 如何避免原型链过长和性能问题？

> **如何避免原型链过长和性能问题**
> 首先，**原型链过长确实会带来性能问题**。当访问一个对象的属性时，JavaScript 引擎会沿着原型链向上查找，直到找到该属性或者到达原型链的末端（`null`）。原型链越长，查找的层级就越多，这无疑会增加属性访问的时间。尤其是在频繁访问属性的场景下，这种开销累积起来可能会对应用的性能产生不可忽视的影响。
> 好的，面试官您好。关于"如何避免原型链过长和性能问题"，我的理解是，这个问题主要关注的是 JavaScript 中继承机制的合理使用以及由此带来的潜在性能影响。
>
> 我会从以下几个方面来阐述我的看法：
>
> 首先，**原型链过长确实会带来性能问题**。当访问一个对象的属性时，JavaScript 引擎会沿着原型链向上查找，直到找到该属性或者到达原型链的末端（`null`）。原型链越长，查找的层级就越多，这无疑会增加属性访问的时间。尤其是在频繁访问属性的场景下，这种开销累积起来可能会对应用的性能产生不可忽视的影响。
>
> 那么，**如何避免原型链过长呢？** 我认为有以下几点关键策略：
>
> 1. **谨慎选择继承方式，理解继承的代价：**
> 
>     - **经典的原型链继承 (ES5)**：虽然是 JavaScript 继承的基础，但如果层级过深，性能问题就会凸显。在使用时，需要有意识地控制继承的深度。
>     - **组合继承（构造函数+原型链）**：这是比较常用的继承模式，但它会调用两次父类构造函数，可能造成一些冗余。
>     - **寄生组合式继承**：这是对组合继承的优化，可以避免调用两次父类构造函数，是更为推荐的继承方式，它能有效地减少不必要的原型链层级和构造函数调用。
>     - **ES6 Classes (`extends`)**：虽然 ES6 的 `class` 语法糖在底层仍然是基于原型继承，但它在设计上鼓励更清晰的继承结构。然而，即便使用 `class`，也需要避免不必要的深层继承。
> 
> 2. **优先使用组合而非继承（Favor Composition over Inheritance）：** 这是软件设计中的一个重要原则，在 JavaScript 中同样适用。很多时候，我们试图通过继承来复用代码，但实际上，将功能模块化并通过组合的方式将它们组装起来，往往能创建出更灵活、更松耦合、更易于维护的系统。通过组合，我们可以避免创建复杂的继承层级，从而自然地避免了原型链过长的问题。例如，可以使用 mixins 或者将功能委托给其他对象来实现。
> 
> 3. **扁平化原型链：** 在某些场景下，如果确实需要从多个源头"继承"特性，可以考虑使用一些扁平化技术，比如 `Object.assign()` （用于浅拷贝属性）或者其他 mixin 模式的实现，将需要的属性和方法直接复制到目标对象或其原型上，而不是创建长长的继承链。但这需要注意属性覆盖和命名冲突的问题。
> 
> 4. **理解业务场景，按需继承：** 并不是所有的对象都需要复杂的继承关系。在设计对象模型时，应该深入理解业务需求，只在真正需要共享行为和抽象的场景下使用继承。避免为了"看起来"符合某种设计模式而过度使用继承。
> 
> 5. **有意识地控制原型链深度：** 在代码审查和设计阶段，就应该关注原型链的深度。一般来说，建议原型链的深度不要超过 3-5 层。如果发现原型链过长，就需要反思设计是否合理，是否可以通过重构（比如使用组合）来优化。
> 
> **关于性能问题的进一步思考：**
>
> 除了属性查找的开销，过长的原型链还可能导致以下问题：
>
> -   **对象创建的开销**：更深的原型链意味着在创建实例时，需要关联更多的原型对象。
> -   **内存占用**：虽然原型对象是共享的，但过多的原型对象本身也会占用一定的内存。
> -   **可维护性和可读性**：复杂的继承关系往往使得代码更难理解和维护。当出现问题时，调试也会更加困难。

> **回答思路**
>
> -   **点明问题核心**：首先承认原型链过长会导致性能问题，并解释原因（属性查找机制）。
> -   **给出避免策略**：
>     -   谨慎选择和理解不同的继承方式及其优缺点。
>     -   强调"组合优于继承"的设计原则。
>     -   提出扁平化原型链的技术手段。
>     -   强调基于业务场景按需继承。
>     -   建议有意识地控制原型链深度。
> -   **补充性能相关的其他考量**：除了查找效率，还提及对象创建、内存占用和可维护性。

> **如何系统化地回答**
>
> -   **确认理解，简述核心（Acknowledge and Define）：** 首先表明你理解了问题的核心点，比如"原型链过长"和"性能问题"是相关的。用一两句话概括为什么这会是个问题。
> -   **分析原因（Analyze the "Why"）：** 深入解释为什么会出现这个问题。对于原型链，就是解释 JavaScript 的属性查找机制。
> -   **提出解决方案/策略（Provide Solutions/Strategies）：** 这是回答的主体部分。分点阐述具体的避免方法和优化策略。最好能结合不同的场景或技术（如 ES5 vs ES6，继承 vs 组合）。
> -   **考虑权衡和副作用（Consider Trade-offs and Side Effects）：** 任何技术选型和优化策略都有其两面性。如果适用，可以简要提及一些需要注意的权衡点（比如组合可能带来的代码组织方式的改变）。
> -   **扩展思考（Expand the Scope if Relevant）：** 如果时间允许，并且与问题相关，可以稍微扩展一下，比如提到相关的设计原则（如 SOLID 中的 LSP，虽然在 JS 中不完全适用，但思想可以借鉴；或者组合优于继承），或者相关的性能考量（如内存）。
> -   **总结（Summarize）：** 最后用简短的话总结你的主要观点和建议。

### ES6 之前通过原型链实现继承的函数和 ES6 的 Class 是什么关系，为什么要区分开？

ES6的`class`本质上是JavaScript现有原型继承机制的一层语法糖。它并没有引入一种新的对象继承模型，底层机制依旧是基于原型链的。

在ES6之前，我们实现继承通常是这样做的：

1. 定义一个构造函数作为"父类"，并在其`prototype`对象上定义方法和属性。
2. 定义另一个构造函数作为"子类"。
3. 在子类构造函数内部，通过`Parent.call(this, …args)`或者`Parent.apply(this, …args)`来继承父类的实例属性，也就是所谓的"借用构造函数"。
4. 将子类的`prototype`指向父类的一个实例，常见的方式是`Child.prototype = new Parent()`，或者更推荐的`Child.prototype = Object.create(Parent.prototype)`。`Object.create()`的好处是它创建了一个新的对象，这个对象的`Prototype`（也就是`__proto__`）指向`Parent.prototype`，并且自身是干净的，没有父类的实例属性。
5. 修正子类`prototype`上的`constructor`属性，使其指回子类自身：`Child.prototype.constructor = Child`。

这种方式虽然能够实现继承，但写法上比较繁琐，不够直观，特别是对于有其他面向对象语言（如Java、C#）背景的开发者来说，理解起来有些门槛。

ES6引入的`class`关键字，就是为了让对象原型的写法更加清晰、更像传统的面向对象语言的语法。它提供了诸如`constructor`（构造方法）、`super`（用于调用父类的构造函数和方法）、`static`（静态方法）、`extends`（继承）等关键字，以及`get`和`set`（访问器属性）。

**那么为什么要区分开呢？** 尽管`class`是语法糖，但它和传统的原型继承写法在行为上还是有一些细微但重要的区别：

1. **声明方式与提升（Hoisting）**：函数声明会被提升，但类声明不会。你必须先声明类，然后才能访问它，否则会抛出`ReferenceError`。这有助于写出更规范的代码。
2. **严格模式（Strict Mode）**：类声明和类表达式的主体都默认运行在严格模式下。这是JavaScript推荐的编码方式，可以避免一些潜在的错误。
3. **方法的可枚举性**：在ES5中，通过`Constructor.prototype.method = function() {}`添加的方法，默认是可枚举的（`enumerable: true`）。而在ES6的`class`中定义的方法，默认是不可枚举的（`enumerable: false`）。这更符合大多数面向对象语言中方法的行为。
4. **必须使用`new`调用**：类构造函数必须使用`new`关键字调用。如果尝试不使用`new`直接调用类构造函数，会抛出`TypeError`。而ES5的构造函数如果不使用`new`调用，`this`会指向全局对象（非严格模式下）或`undefined`（严格模式下），容易出错。
5. **`super`关键字**：`class`提供了`super`关键字，使得调用父类的构造函数和方法更加方便和直观。在ES5中，调用父类构造函数需要`Parent.call(this, …)`，调用父类原型上的方法则需要`Parent.prototype.method.call(this, …)`，相对繁琐。
6. **静态方法与原型方法**：`class`通过`static`关键字清晰地区分了静态方法（直接定义在类上，如`Parent.parentStaticMethod`）和实例方法（定义在类的`prototype`上，如`parentInstance.greet`）。ES5中虽然也能实现，但`class`的语法更明确。

所以，虽然底层都是原型链，但ES6的`class`不仅仅是"换了个写法"，它在语法层面提供了更简洁、更符合面向对象思想的抽象，并且通过一些强制性的规范（如严格模式、必须用`new`）和行为调整（如方法不可枚举），使得JavaScript的面向对象编程体验更好，代码也更健壮、更易于维护。区分它们有助于我们理解这些差异，并更好地利用`class`带来的便利。
