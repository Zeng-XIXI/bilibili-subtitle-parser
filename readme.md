最近在b站上自学的时候，发现视频字幕可以从网络请求中获取到，于是突发奇想通过自定义个浏览器扩展，让我每次在学习完整个视频之前，让大模型通过字幕先总结预告一下，这样我就能研判一下是否需要进一步学习。

效果图如下：

![image.png](https://p9-xtjj-sign.byteimg.com/tos-cn-i-73owjymdk6/1c88d69dd2444a93b2e2f5a0bef2c04c~tplv-73owjymdk6-jj-mark-v1:0:0:0:0:5o6Y6YeR5oqA5pyv56S-5Yy6IEAgS25vd1doZXJl:q75.awebp?rk3s=f64ab15b&x-expires=1785903359&x-signature=uO68qibkG%2FdUokzs6s7Dw7OiKTQ%3D)

操作很简单，直接点击这个扩展，它会在浏览器右侧弹出一个弹窗，

这个弹窗里面会有一个输入框，一开始是空白的。

之后我们要触发一下B站上的字幕，去开启字幕。

一旦开启，这个扩展就会去拿到字幕的网络请求响，

并把其中的文本信息单独提取出来，然后汇总到右侧的输入框里面。

具体的技术实现可以参见我的这篇文章

[浏览器扩展如何拦截请求原理（极简例子拆解逻辑）](https://juejin.cn/post/7667504178420580406)

