# sunnylink

Remote management platform for **comma devices running [sunnypilot](https://github.com/sunnypilot/sunnypilot)** - an open-source driver assistance system forked.

## SunnyLink via SunnyConf

Pair each comma device on the same local network through **My Devices → Pair Device**.
Enter its SunnyConf pairing code and, if discovery does not find it, its private IP
or a resolvable `.local` hostname (default port `8765`). The browser stores the
device pairing, not the pairing code. Logto and the SunnyLink cloud are not used.

Run `pnpm install --frozen-lockfile`, then `pnpm dev` for development or
`pnpm build:web` for a regular static web build. Use local HTTP hosting if the browser
blocks access from an HTTPS page to an HTTP device. Model and map downloads
are initiated by the device and may still require internet access.

默认使用简体中文，可在 **偏好设置 → 语言** 切换。没有译文的设置保留设备原文。

通过 **行车记录** 预览并下载设备录像。需要设备支持 SunnyConf 行车记录接口。

本仓库的 `main` 保留上游版本，`dev` 基于参考仓库的 `hunt`，并提供下述单文件构建。
参考仓库的分支关系见[分支维护指南](docs/branch-maintenance.md)。

## Cloudflare 自动构建（dev-cf）

在 Cloudflare 连接 GitHub 仓库 `hngta/sunnylink`，生产分支选择 `dev-cf`，
根目录使用仓库根目录，构建命令为 `pnpm build`。构建只发布 `build-cf/index.html`，
不要将中间目录 `build` 作为发布目录。

- Workers Builds：Worker 名称为 `sunnylink`（与 `wrangler.jsonc` 一致），部署命令为 `npx wrangler deploy`。
- Pages：框架预设选 None，输出目录为 `build-cf`，无需 Workers 部署命令。

启用自动部署后，推送到 `dev-cf` 才会更新生产站点；`dev` 不会自动合入。
Cloudflare 只托管网页，不代理设备。配对时手动填写局域网地址；若浏览器阻止
HTTPS 网页访问 HTTP 设备，请改用局域网 HTTP 托管。

## Offline single-file build

1. Install Node.js 22.12+ and run `pnpm install --frozen-lockfile`.
2. Run `pnpm build:offline`. Open `build-offline/SunnyLink-Offline.html` in your browser.
3. Open **My Devices → Pair Device**. Enter your comma's private IP or a resolvable `.local` hostname (port `8765` by default) and its SunnyConf pairing code.

1. 安装 Node.js 22.12 或更新版本，然后运行 `pnpm install --frozen-lockfile`。
2. 运行 `pnpm build:offline`，用浏览器打开 `build-offline/SunnyLink-Offline.html`。
3. 打开 **我的设备 → 配对设备**，输入局域网 IP 或可解析的 `.local` 主机名（默认端口 `8765`），以及设备上设置的 SunnyConf 配对码。

The browser and comma device must share a local network. If your browser refuses LAN access from a local file, serve a copy named `index.html` with a local HTTP server and open that server's root URL. When a local web server serves the offline page, the pairing dialog suggests the page hostname with SunnyConf port 8765 without scanning the network. If the page is opened from a file or the server is on a different device, enter the SunnyConf address manually. The regular web build retains automatic discovery. Successful pairings are saved in this browser so that a device can be selected and reconnected without typing the code again. The pairing code is never saved.

浏览器与 comma 必须处于同一局域网。若浏览器限制本地文件访问局域网，可将 HTML 的副本命名为 `index.html`，用本机 HTTP 服务打开根地址。从局域网网页服务器打开离线版时，配对弹窗自动填入当前网页的主机名和 SunnyConf 默认端口 8765，无需扫描网络。如果直接打开文件，或网页服务器和 SunnyConf 不在同一台设备上，请手动填写 SunnyConf 地址。常规网页版本仍支持自动发现。配对成功后，当前浏览器会保存设备地址和配对令牌，下次可直接选择设备连接。配对码不会被保存。

The single file contains the application and map region labels. Model and map data downloads are initiated by the comma device and may require internet access there. Availability of device details and operations depends on the installed [SunnyConf daemon](https://github.com/Falseclock/sunnyconf). The region labels come from the [mapd catalogs](https://github.com/pfeiferj/openpilot-mapd).

单文件包含应用与地图地区名称。设备端实际下载模型和地图数据时可能需要互联网。设备详情与操作以已安装的 SunnyConf 服务所提供的接口为准。地区名称来自原地图页使用的 mapd 目录。

### 作为 openpilot 构建子模块

在 `sp-dev` 中可将本仓库作为 Git 子模块并固定到 `dev` 的一个提交。CI 检出子模块后，
在宿主机上进入子模块目录执行 `pnpm install --frozen-lockfile` 和 `pnpm build:offline`。
不要读取浮动的 `dev` 分支头或下载 latest Release；由父仓库的 Git 子模块指针决定构建版本。

发布包只需从 SunnyLink 拷贝生成的 `build-offline/SunnyLink-Offline.html`，不需要前端源码、
`node_modules` 或设备上的 Node.js。openpilot 的发布脚本递归复制 Git 跟踪文件，接入时应从该
复制步骤中排除 SunnyLink 子模块目录，并显式拷贝和验证上述未跟踪的 HTML 产物。
例如，可将其作为设备静态服务的 `index.html`，通过 `http://设备IP:8766/` 访问：
网页会默认连接同一主机的 SunnyConf API（`8765`），仍需配对码。静态服务由设备侧提供，
不属于这个前端子模块。

## Upstream project reference

## What It Is

sunnylink is a web-based control center that allows you to remotely manage comma devices running sunnypilot from anywhere in the world. Configure settings, switch driving models, monitor device status, and backup configurations through a secure, modern interface.

## Technology Stack

- **Framework**: SvelteKit with Svelte 5 (runes)
- **Language**: TypeScript with strict mode
- **Styling**: Tailwind CSS + DaisyUI components
- **Authentication**: Logto SSO integration
- **API**: OpenAPI-generated TypeScript clients
- **PWA**: Progressive Web App with service worker

## Key Features

### Device Management

- Multi-device support with online/offline status monitoring
- Custom device aliasing and organization
- Real-time device communication via websockets
- Device registration, deregistration, and migration

### Remote Settings Configuration

- **Configurable parameters** across 7 categories:
  - **Device**: Core settings (language, units, recording)
  - **Toggles**: Feature switches and experimental modes
  - **Steering**: Advanced steering control (MADS, torque, neural control)
  - **Cruise**: Speed control and adaptive cruise settings
  - **Visuals**: UI customization and display preferences
  - **Developer**: Advanced debugging and development tools
  - **Other**: Navigation, maps, and system settings

### Model Management

- Browse and switch between driving models
- Model metadata display (runner, generation, build time)
- Offroad mode enforcement for safety
- Force offroad option with warnings

### Backup & Migration

- Complete device settings backup as JSON
- Settings migration between devices
- Progress tracking for all operations

## Quick Start

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build

# Run type checking
pnpm check

# Run tests
pnpm test

# Run tests with coverage
pnpm test:coverage
```

## Code Coverage

This project uses Vitest for code coverage reporting. Coverage is automatically generated in all GitHub Actions workflows:

- **Pull Requests**: Coverage reports are posted as PR comments and added to the Actions summary
- **Main Branch**: Coverage reports are included in the deployment workflow
- **Local Development**: Run `pnpm test:coverage` to generate coverage locally

Coverage reports include:

- Percentage summary (statements, branches, functions, lines)
- Per-file/module breakdown (download artifacts from GitHub Actions)
- HTML report for detailed analysis (available in `coverage/index.html` after running locally)

The coverage tool is configured to be non-blocking by default (0% thresholds), but can be adjusted in `vite.config.ts` if stricter requirements are needed.

## Project Structure

```
src/
├── routes/           # SvelteKit pages and layouts
├── components/       # Reusable UI components
├── lib/
│   ├── api/         # OpenAPI client wrappers and device functions
│   ├── stores/      # Svelte reactive state
│   ├── types/       # TypeScript type definitions
│   └── utils/       # Utility functions
└── sunnylink/       # API schemas (v0, v1)
```

## Development

- Uses Svelte 5 runes (`$state`, `$derived`, `$effect`) for reactive state management
- OpenAPI schemas in `sunnylink/` directory with custom client wrappers
- Prettier with tabs, single quotes, 100 char width
- Dark theme with responsive design for mobile and desktop
