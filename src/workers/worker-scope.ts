/**
 * Minimal typing of a dedicated worker's global scope. The renderer project uses the DOM lib,
 * which cannot be combined with the WebWorker lib in the same TypeScript program.
 */
export interface WorkerScope {
  onmessage: ((event: MessageEvent) => void) | null;
  postMessage(message: unknown, transfer?: Transferable[]): void;
}
