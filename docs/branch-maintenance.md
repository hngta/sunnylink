# 分支维护顺序

`main` 只镜像 `sunnypilot/sunnylink-frontend:main`。上游更新只从 `main` 向下游流动，不把派生分支合回 `main`。

```mermaid
sequenceDiagram
    participant U as upstream/main
    participant M as main
    participant S as sunnyconf
    participant C as cn
    participant R as monitor
    participant H as hunt
    participant O as offline

    U->>M: 1. 快进到上游提交
    M->>S: 2a. 合入上游，验证局域网配对
    M->>C: 2b. 合入上游，验证汉化和原版 Logto 登录
    S->>R: 3a. 合入 SunnyConf
    C->>R: 3b. 合入汉化，验证录像预览和下载
    R->>H: 4. 合入 monitor，验证完整 Web 功能
    H->>O: 5. 合入 hunt，验证单文件构建和发布
```

| 分支 | 维护范围 |
| --- | --- |
| `main` | 与上游同一提交，不放 fork 改动。 |
| `sunnyconf` | 移除 Logto，负责 SunnyConf 发现、配对、重连、设备 API 和设置适配。不放中文词库和离线打包。 |
| `cn` | 简体中文词库、语言切换、设置名称和描述、中文搜索；单独运行时仍使用上游 Logto 和 SunnyLink API。 |
| `monitor` | 合入 `sunnyconf` 和 `cn`，在此维护行车记录列表、预览、下载及其翻译。 |
| `hunt` | Web 集成分支。由于 `monitor` 已包含 `sunnyconf` 和 `cn`，只需把经过验证的 `monitor` 合入 `hunt`。 |
| `offline` | 在 `hunt` 上维护单文件导出、免扫描的默认地址、内嵌资源和自动发布，不在此维护通用功能。 |

## 同步上游

本地首次配置时运行 `git remote add upstream https://github.com/sunnypilot/sunnylink-frontend.git`（已有同名远端则跳过）。以工作区干净为前提：

```sh
git fetch upstream main
git switch main
git merge --ff-only upstream/main

git switch sunnyconf
git merge main
git switch cn
git merge main

git switch monitor
git merge sunnyconf
git merge cn

git switch hunt
git merge monitor

git switch offline
git merge hunt
```

单一功能更新从归属分支开始，只执行其后受影响的合并。例如，仅更新翻译时走
`cn → monitor → hunt → offline`，不要把 `cn` 合进 `sunnyconf`。
发生冲突时，保留目标分支特有的行为：例如在 `monitor` 同时保留配对入口和翻译，
在 `offline` 同时保留新版 Web 功能和离线默认地址。

## 验证

- `cn`：使用上游配置的 `PUBLIC_LOGTO_ENDPOINT` 和 `PUBLIC_LOGTO_APP_ID` 运行
  `pnpm check`、`pnpm build`，检查语言切换、搜索和登录回调。
- `sunnyconf` / `monitor` / `hunt`：运行 `pnpm check`、`pnpm build` 和对应的 Vitest
  测试。浏览器使用同一局域网设备验证配对和设置读写；在 `monitor` 及后续分支验证录像预览、下载。
- `offline`：运行 `pnpm build:offline`，检查生成的
  `build-offline/SunnyLink-Offline.html`。分别验证直接打开文件、局域网 HTTP 托管和配对。
  推送到远端 `offline` 会触发 GitHub Actions 构建并发布 Release。
