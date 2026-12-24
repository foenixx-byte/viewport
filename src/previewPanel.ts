import * as crypto from 'node:crypto';
import * as vscode from 'vscode';
import { DEVICE_PRESETS, getDeviceById, type PreviewState } from './devices';

const STATE_KEY = 'viewport.lastState';

interface WebviewMessage {
  type: 'saveState' | 'showError' | 'ready';
  state?: PreviewState;
  message?: string;
}

export class PreviewPanel implements vscode.Disposable {
  public static readonly viewType = 'viewport.panel';

  private panel: vscode.WebviewPanel | null = null;
  private pendingUrl: string | null = null;
  private disposables: vscode.Disposable[] = [];

  constructor(private readonly context: vscode.ExtensionContext) {}

  public open(initialUrl?: string): void {
    const config = vscode.workspace.getConfiguration('viewport');
    const configuredUrl = config.get<string>('defaultUrl', 'http://localhost:3000');
    const configuredDevice = config.get<string>('defaultDevice', 'iphone-16-pro');

    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Beside);
      if (initialUrl) {
        void this.panel.webview.postMessage({ type: 'setUrl', url: initialUrl });
      }
      return;
    }

    this.pendingUrl = initialUrl ?? null;

    this.panel = vscode.window.createWebviewPanel(
      PreviewPanel.viewType,
      'Viewport',
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, 'media')],
      }
    );

    this.panel.iconPath = vscode.Uri.joinPath(this.context.extensionUri, 'media', 'icon.png');
    this.panel.webview.html = this.getHtml(this.panel.webview);

    this.panel.onDidDispose(
      () => {
        this.panel = null;
        while (this.disposables.length > 0) {
          this.disposables.pop()?.dispose();
        }
      },
      null,
      this.disposables
    );

    this.panel.webview.onDidReceiveMessage(
      (msg: WebviewMessage) => {
        if (msg.type === 'ready') {
          const saved = this.context.workspaceState.get<PreviewState>(STATE_KEY);
          const defaultState: PreviewState = {
            url: this.pendingUrl ?? saved?.url ?? configuredUrl,
            deviceId: getDeviceById(saved?.deviceId ?? configuredDevice).id,
            orientation: saved?.orientation ?? 'portrait',
            zoom: saved?.zoom ?? 'fit',
            customWidth: saved?.customWidth ?? 390,
            customHeight: saved?.customHeight ?? 844,
          };
          this.pendingUrl = null;
          void this.panel?.webview.postMessage({
            type: 'init',
            presets: DEVICE_PRESETS,
            state: defaultState,
          });
        } else if (msg.type === 'saveState' && msg.state) {
          void this.context.workspaceState.update(STATE_KEY, msg.state);
        } else if (msg.type === 'showError' && msg.message) {
          void vscode.window.showErrorMessage(`Viewport: ${msg.message}`);
        }
      },
      null,
      this.disposables
    );
  }

  public reload(): void {
    void this.panel?.webview.postMessage({ type: 'reload' });
  }

  public isOpen(): boolean {
    return this.panel !== null;
  }

  public dispose(): void {
    this.panel?.dispose();
    this.panel = null;
    while (this.disposables.length > 0) {
      this.disposables.pop()?.dispose();
    }
  }

  private getHtml(webview: vscode.Webview): string {
    const nonce = crypto.randomBytes(16).toString('base64');
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, 'media', 'webview.css')
    );
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, 'media', 'webview.js')
    );

    const csp = [
      "default-src 'none'",
      `style-src ${webview.cspSource} 'unsafe-inline'`,
      `script-src 'nonce-${nonce}'`,
      `img-src ${webview.cspSource} data:`,
      'frame-src http: https:',
    ].join('; ');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="${csp}" />
  <link rel="stylesheet" href="${styleUri}" />
  <title>Viewport</title>
</head>
<body>
  <header class="toolbar">
    <form class="url-form" id="urlForm" autocomplete="off">
      <input
        id="urlInput"
        class="url-input"
        type="text"
        placeholder="http://localhost:3000"
        aria-label="Preview URL"
      />
      <button type="submit" class="btn btn-icon" title="Load URL" aria-label="Load URL">Go</button>
    </form>

    <div class="controls">
      <select id="categorySelect" class="select select-cat" aria-label="Device category" title="Device category"></select>
      <select id="deviceSelect" class="select" aria-label="Device preset" title="Device preset"></select>

      <div id="customDims" class="custom-dims hidden">
        <input id="customWidth" class="dim-input" type="number" min="150" max="2560" aria-label="Custom width" title="Width (px)" />
        <span class="dim-sep">&times;</span>
        <input id="customHeight" class="dim-input" type="number" min="150" max="2560" aria-label="Custom height" title="Height (px)" />
      </div>

      <button id="rotateBtn" type="button" class="btn" title="Rotate device (Portrait / Landscape)" aria-label="Rotate device">
        &#8635; Rotate
      </button>

      <select id="zoomSelect" class="select select-sm" aria-label="Zoom level" title="Zoom level">
        <option value="fit">Fit</option>
        <option value="0.5">50%</option>
        <option value="0.75">75%</option>
        <option value="1">100%</option>
        <option value="1.25">125%</option>
      </select>

      <button id="reloadBtn" type="button" class="btn" title="Reload preview" aria-label="Reload preview">
        &#10227;
      </button>
    </div>
  </header>

  <main class="stage" id="stage">
    <div class="device-scale-wrapper" id="scaleWrapper">
      <div class="device-frame" id="deviceFrame" data-style="dynamic-island" data-orientation="portrait">
        <div class="device-notch" aria-hidden="true"></div>
        <div class="device-crown" aria-hidden="true"></div>
        <div class="device-crease" aria-hidden="true"></div>
        <div class="device-screen" id="deviceScreen">
          <iframe
            id="previewFrame"
            class="preview-iframe"
            title="Viewport Preview Frame"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads"
          ></iframe>
        </div>
        <div class="device-home-bar" aria-hidden="true"></div>
        <div class="device-home-button" aria-hidden="true"></div>
      </div>
    </div>
  </main>

  <footer class="statusbar">
    <span id="deviceLabel">iPhone 16 Pro</span>
    <span id="viewportBadge">393 &times; 852 &middot; 100%</span>
  </footer>

  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}
