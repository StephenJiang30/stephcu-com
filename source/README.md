# Stephcu · Liquid Glass

个人快捷入口（搜索 + 常用网站），用 [Liquid Glass UI](https://liquidglass.onemorethink.dev/) 的真实 WebGL2 玻璃实现：
按钮、搜索、卡片、对话框、Toast 全部是官方组件（`src/components/liquid-glass/` 原样安装，未修改）。

线上地址：**https://stephcu.github.io/** ← 部署后自动更新

## 功能

- 三个搜索引擎（Bing / Google / 百度）切换，`GlassTabs` 选中项是一块会滑动的玻璃
- 搜索联想走三家的原生 JSONP；↑↓ 选择、Tab 补全、Esc 收回、回车搜索、输入网址直达（按钮变「前往」）
- 15 个快捷入口（`GlassCard`），可增删改、拖拽排序、上传本地图标（≤256KB）
- 六种壁纸源，按上海时区每日更新，失败保留原图，每 60 秒/回到前台自动刷新
- IP 归属地、点 logo 的环绕流光、多标签页同步
- 所有偏好存在 localStorage（`stephcu.sites.v4` / `stephcu.engine.v4` / `stephcu.wallpaper.v1`），与原版一致

## 开发

```bash
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # 产物 dist/
```

要求 Node 20+。

## 结构

```
src/
├─ App.tsx                页面骨架
├─ components/
│  ├─ SearchBar.tsx       GlassTabs + GlassSearch + GlassButton
│  ├─ SiteTile.tsx        GlassCard
│  ├─ WallpaperDialog.tsx GlassDialog
│  ├─ SitesDialog.tsx     GlassDialog + GlassInput
│  ├─ SiteIcon.tsx / icons.tsx
│  └─ liquid-glass/       官方组件（原样，勿改）
├─ hooks/                 useSites / useWallpaper / useIpLocation / useDevice
└─ lib/                   内置图标、壁纸源、搜索、工具函数
legacy/index.html         迁移前的单文件版本（对照用）
```

## 两个实现要点

**壁纸要放在页面流里。** 玻璃不是读屏幕，而是把页面画成快照再折射；`position: fixed` 的独立背景层拍不到，
所以壁纸是页面内的一层 `absolute` 图片 + 压暗渐变。

**跨域图片必须带 CORS。** 库要把图片画进 canvas，没有 CORS 的图源在玻璃里是看不见的：
Bing 每日一图 / Unsplash / Picsum 可用，Windows Spotlight（peapix）与 NASA 不可用。
因此默认壁纸是 Bing 每日一图。

## 部署

推送到 `main` 后，GitHub Actions（`.github/workflows/deploy.yml`）自动构建并发布到 GitHub Pages。

## 致谢

玻璃组件来自 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)（MIT），按官方要求原样使用。
