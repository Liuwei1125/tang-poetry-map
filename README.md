# 唐诗地图 · 诗境

[打开唐诗地图](https://liuwei1125.github.io/tang-poetry-map/)　·　[下载离线单页](https://github.com/Liuwei1125/tang-poetry-map/releases/latest/download/tang-poetry-map.html)　·　[上一版](https://github.com/Liuwei1125/tang-poetry-map/releases/tag/v1.0.0)

月落时，渔火还亮着。点开[《枫桥夜泊》](https://liuwei1125.github.io/tang-poetry-map/#poem=46)，听寒山寺的钟声传到船边。也可以沿石阶走进[《大林寺桃花》](https://liuwei1125.github.io/tang-poetry-map/#poem=30)，或去[《望庐山瀑布》](https://liuwei1125.github.io/tang-poetry-map/#poem=13)看水雾升起。

[![枫桥夜泊，江枫渔火对愁眠](./fengqiao.jpg)](https://liuwei1125.github.io/tang-poetry-map/#poem=46)

## 随诗人走一程

开场时，108 张诗卡从四方飞来，落到山河之间。拖动旋转地图，滚轮或双指缩放。点地名进入诗境，或在「诗词目录」按题名、作者、地点和诗句查找。

- **诗人足迹**　从 42 位诗人里选一位，随他策马、行舟。抵达有诗作的地点会自动进入诗境，读完回到地图，继续下一站。
- **集诗卡**　听完一首，点亮一张。点「集诗卡」查看已听过的诗、抽取下一首，或重播开场。进度和画面偏好保存在当前浏览器，离线文件和网站各自记录。
- **四季与十二时辰**　点右上角的时辰调整昼夜与节令。在「听山河」中可调节环境音，朗读时背景会自动减弱。
- **画册与分享**　从画册或诗文页保存无字壁纸、题诗长笺，或复制直达这首诗的链接。

[![唐诗地图全景](./atlas.jpg)](https://liuwei1125.github.io/tang-poetry-map/)

## 设置画面

右上角「设置」可切换三种画面。默认的 **3D 入画** 允许小幅拖动取景、双指缩放和轻触风物，双击复位。三首示范诗有独立场景，其余 105 首用绘画、景深和光影表现远近层次。手动取景后镜头会停下，也可关闭「随诗缓推」。

**2D 观画** 保留风物、天气、字幕和声音。**原版模型** 可自由环视。画风默认「清透」，改为「做旧」后，画册、诗笺和诗卡会换为绢本画，诗境叠加暖色绢纹。

地图为山水示意图。漫游串联生平地点和诗中地名，行程、季节、时辰与画面包含艺术演绎。相关文献可从足迹面板查阅。

## 浏览器朗读与离线使用

公开版不含原地图照片或预录人声。朗读使用浏览器的 Web Speech API。在「诗文」里可更换中文音色、按首轮换、调整语速，点击诗句可从该处重听。跳过未听的诗句不会点亮诗卡。

使用支持 WebGL 2 和 AVIF 的现代浏览器。离线单页已内嵌场景、画作、字体和环境声，下载后直接打开。离线朗读需要设备已安装本机中文音色，标有「在线」的音色可能需要联网。若浏览器限制自动播放，请点一下朗读按钮。没有中文音色时仍能看画、读诗和听环境声。

## 本地开发

建议使用 Node.js 22 或更新版本。仓库已附可直接运行的 `docs/`，仅预览时可直接启动静态服务器。

```sh
npm ci
npm run build
python3 -m http.server 8080 --directory docs
```

打开[本地预览](http://localhost:8080/)。`npm run offline` 会在根目录生成可独立打开的 `tang-poetry-map.html`。GitHub Pages 从 `main` 分支的 `docs/` 发布。修改源码后重新构建并一并提交生成的 `docs/index.html`。

以下检查使用本机 Chrome。默认测试模拟浏览器语音事件来验证跳读、集卡和音色轮换。

```sh
npm test
NATIVE=1 npm test    # 检查设备语音或缺少音色时的回退
MATRIX=1 npm test    # 遍历 108 首诗的两种画面
```

## 第三方组件

[Three.js](./docs/media/Three-LICENSE.txt) 与 [fflate](./docs/media/fflate-LICENSE.txt) 使用 MIT 许可。书法字体 [Ma Shan Zheng](./docs/media/OFL.txt) 使用 SIL Open Font License 1.1。
