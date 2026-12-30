---
author: Marshall
pubDatetime: 2025-08-05T07:17:19Z
title: "Style Observer - 观测CSS属性的变化"
slug: style-observer-css-property-changes
featured: false
draft: false
tags:
  - CSS
description: "像GitHub - keithclark/ComputedStyleObserver和GitHub - PixelsCommander/StyleObserver 这两个库，本质上都是依靠 rAF +…"
---

## 使用`getComputedStyle`与 rAF 监控样式变化

像[GitHub - keithclark/ComputedStyleObserver](https://github.com/keithclark/ComputedStyleObserver)和[GitHub - PixelsCommander/StyleObserver](https://github.com/PixelsCommander/StyleObserver) 这两个库，本质上都是依靠 rAF + `getComputedStyle/element.style`去实现的，原理就是在 rAF 每次执行的时候，通过遍历元素，然后依靠`getComputedStyle/element.style`去遍历属性进行比对来发现哪些属性变化了。

虽然这种方法是可行的，它的的确确的实现了这个功能。但是，就像第一个库的 README 里所说："由于  `getComputedStyle`  会触发样式重计算（有时还会触发重排），因此随着被观察元素数量的增加，性能会受到影响。" 这种方法很可能会出现性能瓶颈，特别是在需要监控的元素数量多的时候。

这种方法还有一个缺点，在 Chrome 中`getComputedStyle`中不会包含自定义属性，比如说你用`--`定义的 CSS 变量，getComputedStyle 的结果是不会包含的。并且，如果使用`element.style`的话，在哪个浏览器输出的结果都不会包含自定义属性。

## 改进方法：使用 Transition

在这个库[GitHub - bramus/style-observer](https://github.com/bramus/style-observer)中，当你使用它来监控样式的变化时，它会给你监控的每个属性应用一个简短的 CSS Transition，并且设置好`transition-behavior: allow-discrete`，然后将`transition-duration`设置为 0.001ms，同时将`transition-timing-function`设置为`step-start`（为了让 transition 马上开始）。

同时，为了捕获这个过渡，库还设置了一个  `transitionstart`  事件监听器，该监听器会调用传递给  `CSSStyleObserver`  的回调函数。

看到这里可能会产生一些疑惑：因为在 CSS 中，一般 Transition 通常只会对可以插值（也就是说属性值可以连续变化的）的属性生效。像有些属性的动画是离散的，意味着它们不能平滑过渡，只能在特定值之间切换，就比如说 visibility，它是没办法平滑过渡的，像这种属性就不会生效。

但是，得益于新的 CSS 属性`transition-behavior`，它允许开发者指定过渡如何处理，它可以控制过渡的行为，譬如`transition-behavior: allow-discrete;`的情况下，就可以在离散方式动画的属性以及自定义属性上实现过渡。

```TypeScript
// src/index.ts
export class CSSStyleObserver {
	// ...
	attach(targetElement: HTMLElement): void {
	    if (!this._targetElement) {
	      this._targetElement = targetElement;
	      this._setTargetElementStyles(this._targetElement);
	      this._targetElement.addEventListener('transitionstart', this._eventHandler);
	      this._handleUpdate();
	    }
	}
	private _setTargetElementStyles(targetElement: HTMLElement): void {
	    const cssTransitionValue = this._observedVariables // 观测的属性
	      .map(value => `${value} 0.001ms step-start`)
	      .join(', ');

	    // @TODO: Don’t overwrite the existing transition 这个库目前的问题，会覆盖掉原有的Transition
	    targetElement.style.setProperty('transition', cssTransitionValue);
	    targetElement.style.setProperty('transition-behavior', 'allow-discrete');
	}
	private _handleUpdate(): void {
	    if (this._targetElement) {
	      const computedStyle = getComputedStyle(this._targetElement);

	      const changedProperties: CSSDeclarations = {};

	      this._observedVariables.forEach(propertyName => {
	        const currentValue = computedStyle.getPropertyValue(propertyName);
	        const previousValue = this._cachedValues[propertyName] || '';

	        if (this._notificationMode === NotificationMode.ALL || currentValue !== previousValue) {
	          changedProperties[propertyName] = currentValue;
	          this._cachedValues[propertyName] = currentValue;
	        }
	      });

	      // Invoke callback only if there are changes
	      if (Object.keys(changedProperties).length > 0) {
	        this._callback(changedProperties);
	      }
	}
  }
}
```

### 缺陷

当 transition 涉及到自定义属性时，存在许多浏览器 BUG，这个网站[Discrete Transition Bug Reports](https://allow-discrete-bugs.netlify.app/)收集了相关的 BUG。

## 参考

[Introducing @bramus/style-observer, a MutationObserver for CSS – Bram.us](https://www.bram.us/2024/08/31/introducing-bramus-style-observer-a-mutationobserver-for-css/)
