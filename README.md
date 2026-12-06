# sunnylink

Remote management platform for **comma devices running [sunnypilot](https://github.com/sunnypilot/sunnypilot)** - an open-source driver assistance system forked.

## SunnyLink via SunnyConf

Pair each comma device on the same local network through **My Devices → Pair Device**.
Enter its SunnyConf pairing code and, if discovery does not find it, its private IP
or a resolvable `.local` hostname (default port `8765`). The browser stores the
device pairing, not the pairing code. Logto and the SunnyLink cloud are not used.

Run `pnpm install --frozen-lockfile`, then `pnpm dev` for development or
`pnpm build` for a regular static web build. Use local HTTP hosting if the browser
blocks access from an HTTPS page to an HTTP device. Model and map downloads
are initiated by the device and may still require internet access.

默认使用简体中文，可在 **偏好设置 → 语言** 切换。没有译文的设置保留设备原文。

通过 **行车记录** 预览并下载设备录像。需要设备支持 SunnyConf 行车记录接口。

See the [branch maintenance guide](docs/branch-maintenance.md) for the merge order.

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
