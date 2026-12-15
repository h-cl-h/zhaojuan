# 照卷 · 本机浏览器版

需要 Node.js 20 或以上版本。解压整个文件夹后，macOS 双击「启动照卷.command」，Windows 双击「启动照卷.cmd」，Linux 在本目录运行 `node start.cjs`。浏览器将打开本机页面，请在使用期间保持终端窗口运行。结束前确认已保存，再按 Ctrl+C。

双击「照卷.html」可单独使用离线规则，存档和启动程序分开。Mac 独立窗口版可从源码构建，或在下载页提供 DMG 时下载安装。

## 先试用

打开示例《潮汐来信》，点击右侧疑点的出处查看原文。在「模型设置」中可以选本机 Ollama，或配置 DeepSeek 和其他接口。详见 [使用说明](../docs/使用说明.md) 和 [插件安装](../docs/插件安装.md)。

Mac 书库位于 `~/Library/Application Support/ZhaoJuan`，Windows 位于 `%APPDATA%\ZhaoJuan`，Linux 通常位于 `~/.local/share/ZhaoJuan`。换电脑前请逐部导出 JSON 备份，在另一台设备恢复。

## 从源码运行与测试

此包提供运行所需文件。网站完整包另附源码和构建说明。
