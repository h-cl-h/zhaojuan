# 照卷 · 小说上下文助手

长篇写到第六章，沈知夏从第三排靠窗换到了第二排。照卷会列出两处原文和出处。若剧情里确实换过座，可以把新座位记到时间线上，指定从哪一章、哪一段生效，以后核对时保留从前的座位记录。

**日常核对不需要账号、API Key 或模型。** 需要第二种判断时，可以让本机 Ollama、DeepSeek 或其他兼容接口复核一处差异。

![照卷核对示例，左侧为新稿，右侧可查看座位、职业和生日的前文依据](docs/editor.png)

[下载照卷 2.3 源码和离线版](https://github.com/h-cl-h/zhaojuan/archive/refs/heads/main.zip) · [使用说明](docs/使用说明.md) · [插件安装](docs/插件安装.md) · [ChatGPT 协作](docs/ChatGPT%20接入与试用.md)

## 先试用

下载完整项目并解压，首次打开会看到虚构示例《潮汐来信》。只需离线核对时，用现代浏览器双击 **照卷.html**。可以导入 TXT、Markdown、DOCX，检查全书或新稿，设置人物别名、故事日期和变化，按字符上限生成续写资料。

需要模型复核或本机插件时，安装 [Node.js](https://nodejs.org/) 20 或更高版本，在解压后的文件夹里启动。运行时无需安装 npm 包。

| 系统 | 启动方法 | 本机书库目录 |
| --- | --- | --- |
| Windows | 双击 `启动照卷.cmd` | `%APPDATA%\ZhaoJuan` |
| macOS | 双击 `启动照卷.command`，也可在终端执行 `node start.cjs` | `~/Library/Application Support/ZhaoJuan` |
| Linux | 执行 `node start.cjs` | `$XDG_DATA_HOME/ZhaoJuan`，默认 `~/.local/share/ZhaoJuan` |

启动程序会在本机随机端口打开浏览器。没有自动打开时可复制终端显示的本机网址。写作时保留终端窗口，看到“已保存到本机”后再按 Ctrl+C 退出。macOS 也可以按下方步骤构建原生窗口版，与启动程序共用本机书库。请避免同时在两个窗口编辑。

## 选择复核模型

在「核对新稿」右上角点 **模型设置**，也可以从「AI 协作」进入。点 **新增 API** 可以为不同账号或模型分别保存配置。

| 模型来源 | 怎么填 |
| --- | --- |
| 只用离线规则 | 关闭模型调用，照常检索、核对和记录变化 |
| Ollama | 用 [Ollama](https://ollama.com/) 下载本机对话模型，在照卷里刷新列表。有多个时请手动选择 |
| DeepSeek · 官方 API | 填写 [DeepSeek API Key](https://platform.deepseek.com/api_keys)，默认 `deepseek-flash`，可按[官方文档](https://api-docs.deepseek.com/)修改模型 ID |
| OpenAI 兼容接口 | 填写服务商的 HTTPS 基础地址、模型 ID 和 API Key。服务需支持 `POST /chat/completions`、Bearer 鉴权及非流式 JSON 回答。自托管测试可用 `http://127.0.0.1:端口/v1` |

![切换已保存的 API 配置，密钥仅显示保存状态](docs/models.png)

1. 给配置取名，如“日常校对”或“长篇复核”。填好模型和密钥后点 **保存并使用**，下次打开照卷会沿用上次选择。旧版用户需要补填一次密钥。
2. 切换时，在 **已保存的 API** 下拉框选择配置，再点 **保存并使用**。修改名称和模型时，密钥留空可以沿用。填入新密钥可以替换原密钥。更换服务地址需要重新输入密钥。
3. 切回 Ollama 或离线规则会保留所有 API 配置。点击 **删除** 并确认可移除所选配置和本机密钥。删除正在使用的配置后会切回离线规则。

点 **测试模型** 可以用虚构的换座片段试运行，无需先保存。选择云端服务时，测试和实际复核都可能计费。**开始核对** 只用离线规则。需要复核时，在某条差异旁点 **本地复核** 或 **API 复核**。API 复核会先展示接收地址、模型、章节信息、差异和附近原文，确认发送后才会提交。

模型只给出建议。支持“有依据”的引句必须出现在提供的附近原文里，否则照卷会改为提示证据不足。指代、隐含因果、复杂倒叙和角色认知仍需作者判断，工具不会自动改稿。

## 数据、备份与 AI 协作

- 书库和备份以明文保存。独立 HTML 版使用浏览器的 IndexedDB，与本机启动版分开。更换浏览器、移动 HTML 或清理浏览数据前请先备份。
- 换电脑时，逐部作品点 **备份 → 导出当前作品备份（JSON）**。在另一台电脑点 **备份 → 从 JSON 备份导入为新作品**。没有自动同步。请先处理重要的待确认提案。
- 配置名称、接口地址、模型 ID 和凭据编号保存在本机书库的设置中。作品备份不含这些设置和密钥。换电脑请在新设备单独配置。不要把密钥写进地址、名称、书稿或 Git 仓库。
- macOS 使用钥匙串，Windows 使用当前用户的 DPAPI 保护密钥，Linux 需要提供 Secret Service 的系统密钥环和 `secret-tool`（Debian / Ubuntu 可安装 `libsecret-tools`）。如果系统要求授权，请确认是自己的照卷操作。如果凭据存储不可用，照卷会提示错误，不会退回明文保存。
- ChatGPT 协作权限独立设置，默认关闭。支持本机插件的客户端可以按授权读取当前作品和投递提案。普通对话可以手动传递请求与结果。发送给 AI 的片段会进入相应的对话。详见 [ChatGPT 接入与试用](./docs/ChatGPT%20接入与试用.md) 和 [使用说明](./docs/使用说明.md)。

## 从源码运行与测试

在项目根目录运行。生成的 HTML 和插件需要的核心脚本已包含在仓库中。

```sh
node build.js
node --test tests/core.cjs tests/ai.cjs tests/portable.cjs
node start.cjs
```

- 修改 `src/` 后执行 `node build.js`，同步 `照卷.html` 和插件的 `core.js`、`assistant.js`。
- macOS 13 及以上安装 Xcode 命令行工具后，运行 `zsh build-mac.sh` 构建本机架构的 `照卷.app`。运行 `node tests/mac.cjs` 验证 WebKit、应用重启、测试钥匙串条目读写与删除、模拟接口和提案流程。加 `--test-model` 可调用已安装的 Ollama 模型。
- 浏览器测试需要 Chrome、Playwright 和 docx。在项目目录执行 `npm install --no-save --package-lock=false playwright docx`，再分别运行 `node tests/browser.cjs` 和 `node tests/settings.cjs`。测试使用示例书、临时书库和模拟接口，无需云端密钥。
- 用本机已安装的模型运行 `node tests/model.cjs 模型名`，检查虚构的座位、年龄和生日案例。

## 自建网页版

网页版与桌面版共用核对规则、设定、时间线、续写资料和手动 AI 协作。网页作品与密钥只保存在当前浏览器中，清理站点数据会将其删除。浏览器使用 IndexedDB 保存作品和加密凭据，在同一个浏览器用户下打开站点仍可使用密钥。换设备前请导出 JSON 作品备份，并在新设备单独配置密钥。

API 复核由浏览器直接请求服务商，兼容接口需支持 HTTPS 和跨域访问。网页版连接本机 Ollama 需要用户主动连接、允许本地网络访问，并在 Ollama 中允许该站点来源。直接使用本机插件时请在桌面版授权。安装说明见 [插件安装](./docs/插件安装.md)。

网站通过只读的 Worker 提供网页和下载包，登录和访问权限由托管平台管理。使用 Git 克隆仓库后，可在项目根目录执行以下命令构建静态网站和 Worker。打包过程需要读取 Git 提交记录。

```sh
git clone https://github.com/h-cl-h/zhaojuan.git
cd zhaojuan
node site/build.cjs
```

## 网站打包

在干净的 Git 检出中使用 Node.js 20+、Python 3.9+ 和 Git。普通构建用 `python3 site/package.py`。在装有 Xcode 命令行工具的 Mac 上，执行以下命令可以同时生成 Apple 芯片和 Intel 通用版 DMG，并在下载页显示它。

```sh
python3 site/package.py --with-mac
node tests/website.cjs
```

构建产物位于 `dist/packages/`，浏览器测试需要 Chrome 和 Playwright。完整 ZIP 的 `public/` 可以单独作为静态站点，`Sites部署包.tar` 适用于 Sites 的 Worker 部署。托管平台的登录控制需要单独设置。打包不会修改线上网站。部署前请检查下载文件和整个站点的访问权限。Mac 镜像中的应用只做本地签名，未公证。

## 许可

照卷源码采用 [MIT 许可证](LICENSE)。书稿、个人书库、API 密钥和模型权重由使用者自行保管。
