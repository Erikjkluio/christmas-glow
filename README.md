# Christmas Glow · 星光圣诞树

双击画面，让一棵发光圣诞树散成旋转的四臂星河。再次双击，星尘沿漩涡聚回树冠。项目使用 Vite、TypeScript、Three.js 和 GLSL，支持 WebGL 2 的手机和电脑浏览器均可运行。

<p align="center">
  <img src="docs/tree.png" alt="桌面端的香槟金粒子圣诞树" width="75%">
  <img src="docs/galaxy.png" alt="手机竖屏的旋转星河" width="21.6%">
</p>

![星云紫主题中的流星雨和烟花](docs/violet.png)

## 运行

推荐使用 Node.js 24 和 npm。

```sh
git clone https://github.com/Erikjkluio/christmas-glow.git
cd christmas-glow
npm ci
npm run dev
```

打开终端打印的 Local 地址。同一局域网内的手机可用 Network 中的无线网卡地址。开发服务启用 host，仅在可信网络中运行。

## 操作

- 拖动旋转，滚轮或双指缩放。双击、空格或工具栏的「散开 / 聚拢」切换形态。
- 单击或轻触夜空，在点按的位置绽放烟花。流星雨和自动烟花默认开启，可在设置中分别关闭。启用系统的「减少动态效果」时，这两项默认关闭。关闭流星雨后仍会偶尔划过一颗流星。
- 点右上角音符播放或暂停《紫雪夜》（Violet Snow）。音乐首次播放时才加载，页面进入后台会暂停，返回后继续播放。可以在设置里调节音量。
- 「手势」首次启用时请求前置摄像头权限。允许后，浏览器再加载本地 MediaPipe、WASM 和手部模型。张开手掌散成星河，握拳聚成树，左右移动手掌旋转视角。再次点击即可关闭摄像头。
- 手机浏览器通过普通局域网 HTTP 地址访问时可使用触控。摄像头需要 HTTPS 或本机 localhost。相机图像仅用于浏览器内推理，不上传、不保存。浮窗只显示骨骼。
- 「设置」可调节辉光、粒子大小和自转速度。速度设为零即可停止自转。提供香槟金、冰雪蓝、玫瑰粉和星云紫。
- 「保存」输出纯 3D 场景的 PNG，隐藏文字、工具栏及手势窗。桌面端直接下载，手机可长按预览图保存。
- 左上角按设计固定显示 CHRISTMAS 2026。右上角根据当地日历计算最近一个 12 月 25 日的倒计时。

## 构建和部署

```sh
npm run build
npm run preview
```

将 `dist/` 目录内的全部内容作为一个站点部署。Vercel 和 Cloudflare Pages 可选取本项目目录为根目录，构建命令为 `npm run build`，输出目录为 `dist`。GitHub Pages 可用 Pages Actions 上传 `dist` 作为部署产物。Vite 使用相对资源路径，支持子目录。请保留 `hand_landmarker.task` 以及 `assets` 中的 WASM 与加载脚本。请使用 HTTP 服务打开站点。

## 验证

安装本机 Chrome，构建后执行 `npm test`。脚本会临时启动预览服务，在桌面和手机模拟视口下检查布局、双击、设置、导出、虚拟摄像头加载与 WebGL 恢复，并将截图写到 `test-results/`。可通过环境变量 `APP_URL` 指向已有服务。设置同一变量后运行 `node tests/layout.mjs` 可复查更多尺寸，在非安全上下文还会验证手势提示。虚拟摄像头只测试模型和视频管线，无法代替真人手势或 iOS Safari 实机测试。

## 项目结构

- `src/scene/` 生成树冠、灯带、星河、光环和环境，管理相机、渲染循环、后期处理与导出。
- `src/shaders/` 包含变形、星芒、粒子和星空的 GLSL 着色器。
- `src/gestures/` 按需加载 HandLandmarker，绘制手部骨骼，并对手势加入阈值滞回和连续帧确认。
- `src/ui/` 管理响应式界面、双击、倒计时、设置和文件保存。

## 许可证与第三方资源

项目原创代码采用 [ISC 许可证](LICENSE)。第三方代码、字体和模型保留各自的许可证。

背景音乐 [Violet Snow](public/violet-snow.mp3) 由 OpenAI Sound 为本项目生成，经剪辑和交叉淡化处理后循环播放。

- [Three.js](public/licenses/Three.txt) 负责 WebGL 渲染。
- [Great Vibes](public/licenses/Great-Vibes.txt) 和 [Cinzel](public/licenses/Cinzel.txt) 通过 Fontsource 本地加载。
- [MediaPipe](public/licenses/MediaPipe.txt) 提供手势识别。仓库内的 [Hand Landmarker float16 v1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) 来自 Google。
