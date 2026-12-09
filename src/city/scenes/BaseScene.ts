export interface BaseScene {
  readonly name: string;
  load(): Promise<void>;
  enter(): void | Promise<void>;
  update(delta: number, elapsed: number, now: number): void;
  exit(): void | Promise<void>;
  dispose(): void;
}
