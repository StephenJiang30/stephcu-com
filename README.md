# Stephcu

个人快捷入口（搜索 + 常用网站），玻璃是真的：用 [Liquid Glass UI](https://liquidglass.onemorethink.dev/)
的 WebGL2 引擎绘制，不是 CSS 模拟。

- 线上：<https://www.stephcu.com/>
- 站点文件：仓库根目录（`index.html` + `assets/`），由 GitHub Pages 从 `main` 发布
- 源码：[`source/`](source/) —— React 19 + Tailwind v4 + 官方玻璃组件

## 改站点

```bash
cd source
pnpm install
pnpm dev        # 本地预览
pnpm build      # 产物 dist/
```

把 `source/dist/` 里的 `index.html`、`assets/`、`favicon.png` 覆盖到仓库根目录即可发布。

## 说明

- 玻璃要把页面拍成快照再折射：壁纸必须画在页面流里（不能是 `position: fixed` 的独立图层）。
- 不带 CORS 的图源（Windows Spotlight、NASA）引擎拍快照时读不到，页面会自动切换到 CSS 兜底玻璃（src/lib/cssGlass.ts），照样有折射；
  没有 WebGL2 的浏览器也走这套兜底，所以任何情况下都有液态玻璃。

## 致谢

玻璃组件来自 [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)（MIT），原样使用。
