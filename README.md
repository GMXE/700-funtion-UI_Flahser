# 700 Function UI · 网页烧入工具

通过 GitHub Pages 提供 USB 固件安装。用户不需要安装 Git 或 Python，使用支持原生 Web Serial 的桌面 Chrome / Edge 即可。

预期地址：https://gmxe.github.io/700-funtion-UI_Flahser/

## 固件与适用范围

- ESP32-C6，对应 700 Function ST7789 320×170 板卡；芯片识别不能代替板卡型号核对。
- 当前文件提取自已测试的 **700 Function UI Flasher v1.2.1 macOS arm64 应用**。v1.2.1 是烧入工具版本，固件自身版本未独立标注。
- SHA-256：`66f5ab2720fba7d578e426703bc0f6be0064a43eeecb9b0192e1af8e175a78da`
- 文件大小：763888 字节。合并镜像写入 `0x0`，实际内嵌分区表的 factory 应用位于 `0x10000`。
- **安装先擦除全部 Flash，会删除预设及设置。** 不提供保留数据升级。
- 桌面工具成功不代表网页烧入通过；上线后须完成下面的实机验收。

## 本地开发

需要 Node.js 22+、Python 3。

```sh
npm ci
npm run dev
```

打开终端显示的 localhost 地址。生产构建：

```sh
npm run build
npm run preview
```

构建前检查固件哈希、大小、芯片 ID、实际分区和烧入地址。浏览器准备安装时再次检查下载文件的大小、芯片和 SHA-256。第三方烧入组件随构建同站发布，不依赖运行时 CDN。页面日志记录准备检查，真实写入进度及结果由 ESP Web Tools 安装窗口显示。

## GitHub Pages 部署

仓库 Settings → Pages → Build and deployment → Source 选择 **GitHub Actions**。推送 main 后，`deploy.yml` 自动校验、构建并部署。若已有工作流，可在 Actions 手动运行。

项目使用相对资源路径，支持仓库子路径部署。上传站点只包含 dist，不会上传项目源码目录或本地桌面工具。

## 实机验收

- [ ] macOS Chrome / Edge：选择 C6，擦除、写入、重启完成。
- [ ] Windows Chrome / Edge：重复上述流程，核对所需串口驱动。
- [ ] 设备启动后检查屏幕、按键、编码器及预设保存。
- [ ] 取消串口选择后可以重试；端口占用、BOOT 模式、拔线失败后可恢复安装。
- [ ] 接入不匹配芯片时拒绝写入。
- [ ] 不支持的浏览器与 HTTP 地址不能开始安装。

## 更新固件

新增不可变的版本目录，包含固件、manifest.json、release.json，并更新页面及校验脚本的引用。使用实际编译产物的内嵌分区表确定地址；不要把桌面应用版本当成固件版本，不要覆盖已发布文件而保留旧哈希。通过构建检查及实机验收后发布。

当前不托管 macOS 安装包；需要时可将经验证的 ZIP 上传到 GitHub Releases，再增加页面下载入口。

## 开源组件

ESP Web Tools 10.5.2：https://github.com/esphome/esp-web-tools （Apache-2.0，许可副本见 public/licenses/esp-web-tools.txt）。依赖由 package-lock.json 固定；项目授权见 LICENSE。
