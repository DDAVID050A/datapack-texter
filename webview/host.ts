import type { FromTextWebview } from '../src/text/protocol.ts';

declare function acquireVsCodeApi(): { postMessage(message: FromTextWebview): void };

/** The extension. It can be acquired only once. */
export const vscode = acquireVsCodeApi();
