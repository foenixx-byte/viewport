import * as vscode from 'vscode';
import { normalizeUrl } from './devices';
import { PreviewPanel } from './previewPanel';
import { StaticServer } from './staticServer';

export function activate(context: vscode.ExtensionContext): void {
  const staticServer = new StaticServer();
  const previewPanel = new PreviewPanel(context);

  const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBarItem.text = '$(device-mobile) Viewport';
  statusBarItem.tooltip = 'Open Viewport';
  statusBarItem.command = 'viewport.open';
  statusBarItem.show();

  const openCmd = vscode.commands.registerCommand('viewport.open', () => {
    previewPanel.open();
  });

  const openCurrentFileCmd = vscode.commands.registerCommand(
    'viewport.openCurrentFile',
    async (uri?: vscode.Uri) => {
      const targetUri = uri ?? vscode.window.activeTextEditor?.document.uri;
      if (!targetUri || targetUri.scheme !== 'file') {
        void vscode.window.showWarningMessage(
          'Open a local HTML file first to preview it in Viewport.'
        );
        return;
      }

      const workspaceFolder = vscode.workspace.getWorkspaceFolder(targetUri);
      const liveReload = vscode.workspace
        .getConfiguration('viewport')
        .get<boolean>('liveReload', true);

      try {
        const url = await staticServer.getUrlForFile(
          targetUri.fsPath,
          workspaceFolder?.uri.fsPath ?? null,
          liveReload
        );
        previewPanel.open(url);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        void vscode.window.showErrorMessage(`Viewport: Failed to start server (${message})`);
      }
    }
  );

  const openUrlCmd = vscode.commands.registerCommand('viewport.openUrl', async () => {
    const defaultUrl = vscode.workspace
      .getConfiguration('viewport')
      .get<string>('defaultUrl', 'http://localhost:3000');

    const input = await vscode.window.showInputBox({
      title: 'Viewport: Open URL',
      prompt: 'Enter a localhost dev server URL or web address to preview',
      value: defaultUrl,
      placeHolder: 'http://localhost:5173',
    });

    if (input !== undefined) {
      previewPanel.open(normalizeUrl(input));
    }
  });

  const saveWatcher = vscode.workspace.onDidSaveTextDocument((doc) => {
    const liveReload = vscode.workspace
      .getConfiguration('viewport')
      .get<boolean>('liveReload', true);
    staticServer.setLiveReload(liveReload);

    if (!liveReload) {
      return;
    }

    const rootDir = staticServer.getRootDir();
    if (!rootDir) {
      return;
    }

    if (doc.uri.scheme === 'file' && doc.uri.fsPath.toLowerCase().startsWith(rootDir.toLowerCase())) {
      staticServer.notifyReload();
    }
  });

  context.subscriptions.push(
    statusBarItem,
    openCmd,
    openCurrentFileCmd,
    openUrlCmd,
    saveWatcher,
    previewPanel,
    {
      dispose: () => {
        void staticServer.dispose();
      },
    }
  );
}

export function deactivate(): void {
  // Cleanup is handled by context.subscriptions disposables.
}
