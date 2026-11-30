# 森林工具包 · 官网主页

单文件纯静态主页（`index.html`），零构建，可直接托管到任何静态站点服务
（腾讯云 EdgeOne Pages / Cloudflare Pages / GitHub Pages / 任意静态目录）。

## 特性

- **3D 拼接开场**（Three.js）：线框几何体随滚动从星尘中拼合成形 + 鼠标视差（移植自 sun-homepage 的 StitchScene）
- **农历日期芯片**（lunar-javascript）：导航栏显示干支年 · 农历日期 · 节气
- **实时版本**：自动拉取 `forest-tools` 仓库 `update/manifest.json`，版本号 / 下载直链 / 更新日志实时同步；拉取失败回退内置快照
- 玻璃拟态卡片、滚动入场动画、全响应式

## 上线（EdgeOne Pages）

1. 腾讯云控制台 → EdgeOne Pages → 创建项目 → **Git 导入**
2. 选择 Gitee 仓库 `suenty/forest-homepage`，构建留空（纯静态）、根目录 `/`
3. 部署完成后获得 `xxx.edgeone.app` 访问域名；以后 `git push` 自动重新部署

## 许可

免费·非商业使用许可 © 2026 森林
