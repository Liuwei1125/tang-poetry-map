# 唐诗地图 · 山河行旅卷

[打开 3D 地图](https://liuwei1125.github.io/tang-poetry-map/)　·　[下载离线单页](https://github.com/Liuwei1125/tang-poetry-map/releases/latest/download/tang-poetry-map.html)　·　[从《枫桥夜泊》开始](https://liuwei1125.github.io/tang-poetry-map/#poem=46)

从白帝城顺流而下，过黄鹤楼，听姑苏城外的夜半钟声。地图收录了 42 位诗人的 108 首诗，每首都可以进入一段三维动画，也可以带走一幅画。

[![唐诗地图全景](./atlas.jpg)](https://liuwei1125.github.io/tang-poetry-map/)

## 游览

- **入境读诗**　拖动旋转山水，滚轮或双指缩放。点击地名，或在「诗词目录」里找一首诗。点诗句可从这一句开始朗读。
- **诗人足迹**　选一位诗人，随他骑马或行舟。抵达有诗作的地点会自动进入诗境，读完后回到地图，接着走下一站。
- **四季与十二时辰**　诗境按诗意设置光线、节令和声音。可以点时辰调整昼夜，也可以在「听山河」里调节环境音量。
- **画册**　在「画册」浏览全部作品，或在诗页点「分享」，保存无字壁纸、题诗画笺，或复制直达这首诗的链接。

![《咏鹅》《望庐山瀑布》《山行》《七夕》题画选](./preview.jpg)

## 朗读与离线使用

用支持 WebGL 2 和 AVIF 的现代浏览器打开。下载的 `tang-poetry-map.html` 已内嵌三维场景、画册、字体和环境音，可直接在电脑浏览器里打开。

公开版不包含原地图照片或预录朗诵。朗读调用浏览器的 Web Speech API，音色由设备提供，可手选或按首轮换。离线朗读需安装本机中文音色，标有「在线」的音色可能需要联网。若浏览器限制自动播放，请点击诗句。没有可用的中文音色时，动画和诗句高亮仍会继续。

地图为山水示意图。漫游串联生平地点和诗中地名，行程、季节、时辰与场景包含艺术演绎。相关文献可从足迹面板查阅。

## 本地开发

建议使用 Node.js 22 或更新版本。仓库已附带可运行的 `docs/`，只预览时可直接启动静态服务器。

```sh
npm ci
npm run build
python3 -m http.server 8080 --directory docs
```

打开 [本地预览](http://localhost:8080/)。`npm run offline` 会在根目录生成单文件版。`npm test` 使用本机 Chrome 检查 WebGL、108 幅画、手机布局、PNG 下载及诗句播放控件。

GitHub Pages 从 `main` 分支的 `docs/` 发布。修改源码后重新构建并一并提交生成的 `docs/index.html`。

## 第三方组件

[Three.js](./docs/media/Three-LICENSE.txt) 使用 MIT 许可。书法字体 [Ma Shan Zheng](./docs/media/OFL.txt) 使用 SIL Open Font License 1.1。
