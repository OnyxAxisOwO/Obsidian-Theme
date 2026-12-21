# Obsidian — OpenWrt / LuCI 主题

简洁现代的 LuCI 主题，默认黑白配色，可选 Material You 动态主题色。纯前端，不修改后端。

<p>
  <a href="../../actions/workflows/build.yml"><img alt="Build" src="../../actions/workflows/build.yml/badge.svg"></a>
  <a href="../../releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/OnyxAxisOwO/Obsidian-Theme?sort=semver"></a>
  <img alt="License" src="https://img.shields.io/badge/license-Apache--2.0-blue">
</p>

**在线预览：[obsidian-openwrt.pages.dev](https://obsidian-openwrt.pages.dev)**（无需路由器，通过顶栏右侧按钮调整外观）

---

## 下载

| 来源 | 说明 |
|---|---|
| [**Releases**](../../releases/latest) | 稳定版，推荐 |
| [**Actions**](../../actions/workflows/build.yml) | 每次提交自动构建 → 进入最新成功的运行 → 底部 **Artifacts** 下载 |

两种包格式，均无需 OpenWrt SDK：

- **`.ipk`**：适用于有 `opkg` 的固件（OpenWrt 23.05 / 24.10）
- **`.apk`**：适用于有 `apk` 的固件（OpenWrt SNAPSHOT / 25.x）

---

## 安装

### opkg（.ipk）

```sh
scp luci-theme-obsidian_*.ipk root@192.168.1.1:/tmp/
ssh root@192.168.1.1 'opkg install /tmp/luci-theme-obsidian_*.ipk'
```

卸载：`opkg remove luci-theme-obsidian`

### apk（.apk）

```sh
scp luci-theme-obsidian-*.apk root@192.168.1.1:/tmp/
ssh root@192.168.1.1 'apk add --allow-untrusted /tmp/luci-theme-obsidian-*.apk'
```

卸载：`apk del luci-theme-obsidian`

> 安装后可在 LuCI 的「系统 → 系统 → 语言和界面」中选择 Obsidian。若升级后仍显示旧菜单，请强制刷新页面。手机浏览器可清除该站点的缓存文件后重新打开。

### 直接拷贝（无包管理器）

| 仓库路径 | 设备路径 |
|---|---|
| `htdocs/luci-static/obsidian/*` | `/www/luci-static/obsidian/` |
| `htdocs/luci-static/resources/menu-obsidian.js` | `/www/luci-static/resources/` |
| `ucode/template/themes/obsidian/*.ut` | `/usr/share/ucode/luci/template/themes/obsidian/` |

拷贝完后执行：

```sh
ssh root@192.168.1.1 'uci set luci.main.mediaurlbase=/luci-static/obsidian; uci commit luci'
```

---

## 功能

- **浅色 / 深色 / 跟随系统**，无加载闪烁
- **Material You 主题色**，可开启全局着色让整个界面跟随主题色
- **壁纸**：渐变预设 / 图片链接 / 本地上传（自动压缩）
- **壁纸适应**：填充 / 适应 / 拉伸 / 平铺 / 居中
- **模糊 + 暗化**调节（0–40px / 0–70%）
- **内容宽度**提供极窄、窄、标准、宽和全宽五档。默认 1040px，保留已有选择。
- **辅助功能**：减少透明度 / 减少动效
- **桌面导航**支持折叠，记住上次选择。点击分组切换子菜单，长列表可单独滚动。
- **手机和平板**在顶栏下方展开悬浮菜单，支持搜索分组和插件名称。点选页面、点遮罩或按 Esc 都能关闭。视口宽度不超过 920px，或宽度不超过 1024px 且高度不超过 500px 时使用此布局。
- **小屏表格**在有列标签且无需排序时按行显示为卡片，其他宽表格可单独横向滚动。
- **配置备份**支持导入、导出主题设置，导入前检查格式和取值。

所有设置保存在浏览器 `localStorage`，不写入路由器配置。

---

## 兼容性

- **LuCI**：需要 ucode 模板（OpenWrt 23.05 / 24.10 / SNAPSHOT）；不支持 21.02 及更早
- **浏览器**：Chrome 111+ / Edge 111+ / Safari 16.4+ / Firefox 113+；不支持 `:has()` 的浏览器使用可横向滚动的表格

---

## 本地预览

```bash
python3 -m http.server 8777 --bind 127.0.0.1
# 浏览器打开 http://localhost:8777/
```

---

## 布局回归检查

启动本地预览后，可直接在浏览器运行以下检查。两页均无需安装额外依赖，结束时会恢复原有的侧栏偏好。

- [预览页回归检查](http://127.0.0.1:8777/tests/responsive.html) 在 11 种宽度下遍历 13 个预览页面，并用模拟菜单数据运行主题的 LuCI 菜单模块。
- [插件布局与导航压力检查](http://127.0.0.1:8777/tests/compatibility.html) 使用本地构造的表格和弹窗，检查名称列、排序和筛选表头、操作按钮、弹窗边界和键盘焦点。还会连续切换桌面侧栏 60 次，并进行 12 轮手机与桌面切换。

这些页面不连接路由器，也不包含第三方插件程序。插件版本、固件和设备差异仍需在目标环境验证。

## 许可

Apache License 2.0 — 详见 [LICENSE](LICENSE)

`cascade.css`、`mobile.css` 与菜单渲染逻辑改编自 [luci-theme-bootstrap](https://github.com/openwrt/luci)（同为 Apache-2.0），详见 [NOTICE](NOTICE)。导航图标来自 [Lucide](https://lucide.dev)，授权声明见 `obsidian.js`。
