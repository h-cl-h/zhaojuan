# 照卷 · 小说写作助手

照卷把正文编辑、AI 写作和前文核对放在同一个界面里。可以在电脑上离线写作，也可以选中一段正文，让模型润色或接着写。内置 AI 写作的回复由作者决定是否采用。

**3.0.4 源码更新**　启动时先进入开始页，按书名搜索，点作品卡片回到上次打开的章节或草稿。可以新建作品、导入书稿或恢复备份。写作时点左上角的小房子返回。可直接[下载当前源码中的离线版](https://raw.githubusercontent.com/h-cl-h/zhaojuan/main/照卷.html)并保存为 HTML 文件试用。下方安装包仍为已发布的 3.0.3。

**3.0.3 更新**　打开「全书核对」，点「一键核对所有章节」。有细节提示时，点「细节疑点」可单独查看人物标记、物件交接、刻字、方位和专名写法。点击「去核对」可定位到原文。规则在本机运行，不会自动修改书稿。

## 下载照卷 3.0.3

**按电脑系统点下面的链接，下载一个文件就能开始。** 三种安装包都已带上运行所需的程序。日常核对无需注册、联网或填写 API Key。

| 电脑 | 下载 | 安装后怎么打开 |
| --- | --- | --- |
| Windows 10 / 11，64 位 Intel 或 AMD | [下载安装程序 (.exe)](https://github.com/h-cl-h/zhaojuan/releases/download/v3.0.3/ZhaoJuan-3.0.3-Windows-x64-Setup.exe) | 双击安装，打开桌面或开始菜单中的「照卷」 |
| macOS 13 及以上，Apple 芯片或 Intel | [下载 Mac 版 (.dmg)](https://github.com/h-cl-h/zhaojuan/releases/download/v3.0.3/ZhaoJuan-3.0.3-macOS.dmg) | 打开磁盘映像，将「照卷」拖入「应用程序」，从那里双击启动 |
| Ubuntu / Debian，64 位 Intel 或 AMD | [下载 Linux 版 (.deb)](https://github.com/h-cl-h/zhaojuan/releases/download/v3.0.3/ZhaoJuan-3.0.3-Linux-amd64.deb) | 用系统的软件安装器打开，安装后在应用菜单搜索「照卷」 |
| 想先试用，或无法安装 | [下载免安装离线版 (.html)](https://github.com/h-cl-h/zhaojuan/releases/download/v3.0.3/ZhaoJuan-3.0.3-Offline.html) | 保存在固定位置，双击用浏览器打开，支持检索、核对和时间线 |

Mac 版使用独立窗口。Windows 和 Linux 版会自动打开本机浏览器，写作时请保留启动窗口。看到「已保存到本机」后，回到启动窗口按 Ctrl+C 退出。

Windows 安装程序未签名，Mac 版仅有本地签名，未经 Apple 公证。若系统阻止打开，可先用离线版。离线版不调用模型，作品保存在当前浏览器，换版本或移动文件前请导出 JSON 备份。

[全部下载与校验值](https://github.com/h-cl-h/zhaojuan/releases/tag/v3.0.3) · [使用说明](https://github.com/h-cl-h/zhaojuan/blob/main/docs/使用说明.md) · [下载可选的本机插件 3.0.3](https://github.com/h-cl-h/zhaojuan/releases/download/v3.0.3/zhaojuan-plugin-3.0.3.zip) · [插件安装](https://github.com/h-cl-h/zhaojuan/blob/main/docs/插件安装.md)

## 先试用

- **写作**　左侧选章节，中间写正文。点左上角可折叠目录。拖动标题栏或边角自由摆放窗口，双击标题栏放大。点顶部「恢复默认窗口」可回到原来的双栏布局。
- **AI 写作**　在「模型设置」选好本机 Ollama、DeepSeek 或兼容接口，再点左侧「AI 写作」。可以续写、润色选段、构思或提问。先预览材料并确认发送，收到回复后可追加、替换选区、记入便签或撤销采用。独立 HTML 版支持手动复制请求和粘贴回复。
- **核对**　从 AI 写作窗口点「返回核对」或直接点右上角「开始核对」。支持给人物设定变化指定生效的章节和段落。

![在照卷内续写示例小说，左侧选择章节，右侧查看候选段落](docs/writing.png)

长篇写到第六章，沈知夏从第三排靠窗换到了第二排。照卷会列出两处原文和出处。若剧情里确实换过座，可以把新座位记到时间线上，指定从哪一章、哪一段生效，以后核对时保留从前的座位记录。

例如前文分别说药铺在戏楼东边、书局在药铺东边，后文却出现了「戏楼西边的书局」。照卷会提示核对，点出处和「另见」可查看两条依据。它也能识别部分需要结合前文限制和后文动作的疑点。遇到省略、同名地点、倒叙或特殊世界观时可能漏报或误报，需由作者判断。

**日常核对不需要账号、API Key 或模型。** 需要第二种判断时，可以让本机 Ollama、DeepSeek 或其他兼容接口复核一处差异。

![照卷核对示例，左侧为新稿，右侧可查看座位、职业和生日的前文依据](docs/editor.png)

首次打开会看到虚构示例《潮汐来信》。点一条疑点查看出处，点「记为变化」记录有依据的剧情变化。点「新建作品」开始写自己的书。可以导入 TXT、Markdown、DOCX，检查全书或新稿，设置人物别名、故事日期和变化，按字符上限生成续写资料。

[ChatGPT 协作指南](docs/ChatGPT%20接入与试用.md) 介绍了手动传递内容和使用本机插件的方式。本机插件由外部客户端启动，需单独安装 [Node.js](https://nodejs.org/) 20 或更高版本。

## 其他启动方式与书库位置

开发者也可以[下载源码](https://github.com/h-cl-h/zhaojuan/archive/refs/heads/main.zip)，安装 Node.js 20 或更高版本，在解压后的项目文件夹里启动。运行时无需安装 npm 包。

| 系统 | 启动方法 | 本机书库目录 |
| --- | --- | --- |
| Windows | 双击 `启动照卷.cmd` | `%APPDATA%\ZhaoJuan` |
| macOS | 双击 `启动照卷.command`，也可在终端执行 `node start.cjs` | `~/Library/Application Support/ZhaoJuan` |
| Linux | 执行 `node start.cjs` | `$XDG_DATA_HOME/ZhaoJuan`，默认 `~/.local/share/ZhaoJuan` |

启动程序会在本机随机端口打开浏览器。没有自动打开时可复制终端显示的本机网址。写作时保留终端窗口，看到“已保存到本机”后再按 Ctrl+C 退出。macOS 也可以按下方步骤构建原生窗口版，与启动程序共用本机书库。请避免同时在两个窗口编辑。

## 选择写作和复核模型

点击右上角的 **模型设置**，也可以从「协作与提案」进入。点 **新增 API** 可以为不同账号或模型分别保存配置。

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

点 **测试模型** 可以用虚构的换座片段试运行，无需先保存。选择云端服务时，测试、写作和复核都可能计费。**开始核对** 只用离线规则。需要复核时，在某条差异旁点 **本地复核** 或 **API 复核**。API 复核会先展示接收地址、模型、章节信息、差异和附近原文，确认发送后才会提交。

模型只给出建议。支持“有依据”的引句必须出现在提供的附近原文里，否则照卷会改为提示证据不足。指代、隐含因果、复杂倒叙和角色认知仍需作者判断，工具不会自动改稿。

## 数据、备份与 AI 协作

- 书库和备份以明文保存，包含便签、写作对话和未发出的写作要求。独立 HTML 版使用浏览器的 IndexedDB，与本机启动版分开。更换浏览器、移动 HTML 或清理浏览数据前请先备份。
- 换电脑时，逐部作品点 **备份 → 导出当前作品备份（JSON）**。在另一台电脑点 **备份 → 从 JSON 备份导入为新作品**。没有自动同步。请先处理重要的待确认提案。
- 配置名称、接口地址、模型 ID 和凭据编号保存在本机书库的设置中。作品备份不含这些设置和密钥。换电脑请在新设备单独配置。不要把密钥写进地址、名称、书稿或 Git 仓库。
- macOS 使用钥匙串，Windows 使用当前用户的 DPAPI 保护密钥，Linux 需要提供 Secret Service 的系统密钥环和 `secret-tool`（Debian / Ubuntu 可安装 `libsecret-tools`）。如果系统要求授权，请确认是自己的照卷操作。如果凭据存储不可用，照卷会提示错误，不会退回明文保存。
- ChatGPT 协作权限独立设置，默认关闭。支持本机插件的客户端可以按授权读取当前作品、投递提案或直接修改并保存。普通对话可以手动传递请求与结果。发送给 AI 的片段会进入相应的对话。详见 [ChatGPT 接入与试用](./docs/ChatGPT%20接入与试用.md) 和 [使用说明](./docs/使用说明.md)。

## 从哪里读代码

改界面可以先看 [页面框架](src/index.html)、[交互与界面](src/app.js) 和 [样式](src/style.css)。章节、窗口和核对结果会随操作变化，JavaScript 会生成对应的 HTML。运行 `node build.js` 会把页面、样式和脚本装进离线文件 `照卷.html`，直接改这个文件会在下次构建时被覆盖。

| 文件 | 用途 |
| --- | --- |
| `src/*.js`、`server/*.cjs` | JavaScript 负责正文编辑、窗口布局、AI 写作、核对和本机服务 |
| `src/*.html`、`src/*.css` | HTML 提供页面结构，CSS 设置字体、排版和窗口外观 |
| `mac/*.swift` | Mac 独立窗口、系统菜单、文件操作和钥匙串 |
| `packaging/*.py`、`site/package.py` | Python 制作安装包与网站包 |
| `packaging/windows.nsi` | NSIS 创建 Windows 安装和卸载程序 |
| `*.sh`、`*.command`、`*.cmd` | Shell 和 Windows 批处理脚本负责构建或双击启动 |

## 从源码运行与测试

版本号使用三段数字。构建时会检查 Mac 版本和插件版本是否一致。

在项目根目录运行。生成的 HTML 和插件需要的核心脚本已包含在仓库中。

```sh
node build.js
node --test tests/core.cjs tests/ai.cjs tests/portable.cjs tests/autonomy.cjs tests/inference.cjs tests/details.cjs
node start.cjs
```

- 修改 `src/` 后执行 `node build.js`，同步 `照卷.html` 和插件的 `core.js`、`assistant.js`。
- macOS 13 及以上安装 Xcode 命令行工具后，运行 `zsh build-mac.sh` 构建本机架构的 `照卷.app`。运行 `node tests/mac.cjs` 验证 WebKit、应用重启、测试钥匙串条目读写与删除、模拟接口和提案流程。加 `--test-model` 可调用已安装的 Ollama 模型。
- 浏览器测试需要 Chrome、Playwright 和 docx。在项目目录执行 `npm install --no-save --package-lock=false playwright docx`，再分别运行 `node tests/browser.cjs`、`node tests/save.cjs`、`node tests/desktop.cjs`、`node tests/collaboration.cjs`、`node tests/settings.cjs` 和 `node --test tests/regressions.cjs`。测试使用示例书、临时书库和模拟接口，无需云端密钥。
- 长篇核对规则见 [隐含疑点](src/inference.js) 和 [细节比对](src/details.js)。可用本地简体版《红楼梦》120 回纯文本复现长篇实验，执行 `node tests/long-details.cjs /路径/简体底本.txt`，加 `--second` 切换补测组。脚本只在内存中改动副本，分别输出底本、对照稿和改动稿的命中位置。不同底本可能产生不同结果。
- 用本机已安装的模型运行 `node tests/model.cjs 模型名`，检查虚构的座位、年龄和生日案例。

## 构建 Windows 与 Linux 安装包

在 macOS 上安装 Xcode 命令行工具、Node.js、Python 3.9+、Pillow 与 NSIS 3，确认 `makensis` 可用。从仓库根目录运行 `python3 packaging/desktop.py`。输出位于 `dist/installers/`，可以用 `--only windows` 或 `--only linux` 单独构建。构建脚本从 Node.js 官方站下载目标平台的运行环境，并校验固定的 SHA-256 值。可用 `--cache 目录` 指定存放原始归档的路径。

Mac 通用安装包使用 `zsh mac/package.sh`，输出到 `dist/zhaojuan-mac.dmg`。使用 `node site/build.cjs` 可生成 `dist/public/files/` 下的插件和离线版。

## 自建网页版

网页版与桌面版共用核对规则、设定、时间线、续写资料和 AI 写作。网页作品与密钥只保存在当前浏览器中，清理站点数据会将其删除。浏览器使用 IndexedDB 保存作品和加密凭据，在同一个浏览器用户下打开站点仍可使用密钥。换设备前请导出 JSON 作品备份，并在新设备单独配置密钥。

使用 API 写作或复核时，浏览器直接请求服务商，兼容接口需支持 HTTPS 和跨域访问。网页版连接本机 Ollama 需要用户主动连接、允许本地网络访问，并在 Ollama 中允许该站点来源。直接使用本机插件时请在桌面版授权。安装说明见 [插件安装](./docs/插件安装.md)。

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
