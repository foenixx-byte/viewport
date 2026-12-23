# Viewport

Preview localhost dev servers (Vite, Next.js, etc.) and static HTML files inside realistic mobile, tablet, foldable, and watch frames directly inside **VS Code** and **Antigravity**.

## Features

- **Categorized Latest Device Presets (35 devices)**:
  - **iPhone (8):** iPhone 17 Pro, 17 Pro Max, iPhone Air, 16 Pro, 16 Pro Max, 16, 16e, SE (3rd Gen)
  - **Android (8):** Galaxy S25 Ultra, S25, S24, Pixel 10 Pro, Pixel 9 Pro XL, Pixel 9, OnePlus 13, Xiaomi 15 Pro
  - **Flip & Fold (7):** Galaxy Z Flip 6 (Unfolded & Cover), Galaxy Z Fold 6 (Inner & Cover), Pixel 9 Pro Fold (Inner), Motorola Razr 50 Ultra (Unfolded & Cover)
  - **Tablets (6):** iPad Mini (7th Gen), iPad Air 11", iPad Pro 11", iPad Pro 13", Galaxy Tab S10 Ultra, Pixel Tablet
  - **Watches (5):** Apple Watch Ultra 2, Series 10 (46mm & 42mm), Pixel Watch 3 (45mm), Galaxy Watch 7 (44mm)
  - **Custom:** Editable `W × H` (`150`–`2560 px`)
- **Responsive Controls**:
  - URL bar (auto-prefixes `http://` when omitted) + Reload button
  - Portrait ↔ Landscape rotation toggle
  - Zoom controls (`Fit`, `50%`, `75%`, `100%`, `125%`) with automatic pane-fit resizing
  - State persistence across editor restarts
- **Built-in Static Server + Live Reload**:
  - Zero-dependency local HTTP server bound to `127.0.0.1` for `.html`/`.htm` files
  - Automatically reloads when workspace files are saved (configurable via `viewport.liveReload`)

## Commands

- **Viewport: Open Preview** — opens Viewport beside your active editor
- **Viewport: Preview Current HTML File** — serves the active HTML file in a device frame (also available as an editor title button on `.html` files)
- **Viewport: Open URL in Preview** — prompts for a URL and opens it in the frame

## Installing the `.vsix`

Build the extension package:

```bash
npm install
npm run package
```

Install in VS Code:

```bash
code --install-extension viewport-0.2.0.vsix
```

Install in Antigravity:

Open the Extensions view → `...` menu → **Install from VSIX...** → select `viewport-0.2.0.vsix`.

## Configuration

| Setting | Default | Description |
| --- | --- | --- |
| `viewport.defaultUrl` | `http://localhost:3000` | Default URL opened when launching Viewport |
| `viewport.defaultDevice` | `iphone-16-pro` | Default device preset selected |
| `viewport.liveReload` | `true` | Auto-reload static HTML previews on file save |
