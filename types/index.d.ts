export type Value = string | number;

export interface ControlAction {
  label?: string;
  icon?: 'replay' | 'reset' | string;
  run(store: Store): void;
}

export interface ControlCommon {
  label?: string;
  about?: string;
  source?: string;
  when?: (get: (path: string) => Value) => boolean;
  action?: ControlAction;
}

export interface NumberPreset {
  value: number;
  label?: string;
}

export interface NumberStop {
  value: number;
  label: string;
}

export interface NumberControl extends ControlCommon {
  key: string;
  type: 'number';
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  format?: (value: number, store: Store) => string;
  presets?: readonly (number | NumberPreset)[];
  stops?: readonly (string | NumberStop)[];
  minWith?: string;
  maxWith?: string;
}

export interface TextControl extends ControlCommon {
  key: string;
  type: 'text';
  value: string;
}

export interface ToggleControl extends ControlCommon {
  key: string;
  type: 'toggle';
  value: number;
  labels?: readonly [string, string];
}

export interface ColorControl extends ControlCommon {
  key: string;
  type: 'color';
  value: string;
}

export interface SelectOption {
  value: string;
  label?: string;
  group?: string;
  swatch?: string | readonly [string, string];
  icon?: string;
  preset?: Readonly<Record<string, Value>>;
}

export type SelectDisplay = 'auto' | 'pills' | 'dropdown' | 'grid' | 'swatches' | 'strip';

export interface SelectControl extends ControlCommon {
  key: string;
  type: 'select';
  value: string;
  options: readonly (string | SelectOption)[];
  display?: SelectDisplay;
  columns?: number;
}

export type Control = NumberControl | TextControl | ToggleControl | ColorControl | SelectControl;

export interface SectionItem {
  type: 'section';
  label: string;
  about?: string;
  action?: ControlAction;
  resetPaths?: readonly string[];
  when?: (get: (path: string) => Value) => boolean;
}

export interface ReadoutItem {
  type: 'readout';
  label: string;
  swatch?: (get: (path: string) => Value) => string;
  value: (get: (path: string) => Value) => string;
  copy?: boolean | ((get: (path: string) => Value) => string);
  when?: (get: (path: string) => Value) => boolean;
}

export interface ActionButton {
  label: string;
  copiedLabel?: string;
  about?: string;
  copy?: (store: Store) => string;
  run?: (store: Store) => void;
}

export interface ActionsItem {
  type: 'actions';
  label?: string;
  buttons: readonly ActionButton[];
  reset?: (store: Store) => void;
  resetLabel?: string;
  when?: (get: (path: string) => Value) => boolean;
}

export interface InlinePresetOption {
  id: string;
  label: string;
  values: Readonly<Record<string, Value>>;
}

export interface PresetsItem {
  type: 'presets';
  label: string;
  options: readonly InlinePresetOption[];
  resetPaths?: readonly string[];
  when?: (get: (path: string) => Value) => boolean;
}

export type GroupItem = Control | SectionItem | ReadoutItem | ActionsItem | PresetsItem;

export type PreviewBackdrop = 'auto' | 'dark' | 'light' | 'checker';

export interface PreviewState {
  zoom: number;
  backdrop: 'dark' | 'light' | 'checker';
}

export interface PreviewMountHandle {
  update?(store: Store, state: PreviewState): void;
  destroy?(): void;
}

export interface PreviewSpec {
  render?(store: Store, state: PreviewState): string | Node;
  mount?(container: HTMLElement, store: Store, state: PreviewState): PreviewMountHandle | ((store: Store, state: PreviewState) => void) | void;
  zoom?: boolean;
  height?: 'compact' | 'medium' | 'auto';
  backdrop?: PreviewBackdrop | ((store: Store) => PreviewBackdrop);
  flush?: boolean;
}

export interface Group {
  name: string;
  label?: string;
  about?: string;
  hidden?: boolean;
  preview?: PreviewSpec;
  controls: readonly GroupItem[];
}

// What the store builds from a control: the same fields, its path, group and
// normalized default, frozen. It stays a union on `type`, as the store always
// sets a number's range and a select's options.
type Built<C extends Control> = C extends SelectControl
  ? Readonly<Omit<C, 'options'> & {
      path: string;
      group: string;
      default: C['value'];
      options: readonly string[];
      optionItems: readonly Readonly<SelectOption & { label: string }>[];
    }>
  : C extends Control
    ? Readonly<C & { path: string; group: string; default: C['value'] }>
    : never;

export type BuiltControl = Built<Control>;

export type BuiltGroupItem = BuiltControl | Readonly<(SectionItem | ReadoutItem | ActionsItem | PresetsItem) & { group: string }>;

export interface BuiltGroup {
  readonly name: string;
  readonly label: string;
  readonly about: string;
  readonly hidden: boolean;
  readonly preview: PreviewSpec | null;
  readonly controls: readonly BuiltControl[];
  readonly items: readonly BuiltGroupItem[];
}

export interface Listener {
  (value: Value, path: string): void;
}

export interface Store {
  groups: readonly BuiltGroup[];
  byPath: ReadonlyMap<string, BuiltControl>;
  control(path: string): Value;
  fileValue(path: string): Value;
  onControl(path: string, listener: Listener): () => void;
  subscribe(listener: Listener): () => void;
  set(path: string, value: Value): boolean;
  batch(values: Readonly<Record<string, Value>>): boolean;
  /** Pass paths to preview their original values, or omit to end comparison. */
  compareOriginal(paths?: Iterable<string>): void;
  reset(paths?: readonly string[]): void;
  values(): Record<string, Value>;
  changed(): Record<string, Value>;
  attach(storage: StorageArea, key: string): void;
  detach(): void;
}

export interface StorageArea {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export function defineControls(groups: readonly Group[], fileValues?: Record<string, Value>): Store;

export interface Command {
  usage?: string;
  about?: string;
  run(args: readonly string[]): string | void;
}

export interface FocusState {
  open: boolean;
  groups: readonly string[];
}

export interface Extras {
  get(): Record<string, unknown>;
  set(data: Record<string, unknown>): void;
}

// The drawer calls a panel's update while its page shows. Teardown is the
// page's own destroy; a panel has none.
export interface PagePanel {
  update?(): void;
}

export interface Page {
  name: string;
  label?: string;
  about?: string;
  mount(el: HTMLElement): PagePanel | void;
  show?(): void;
  hide?(): void;
  destroy?(): void;
}

export interface Visual {
  frame(now: number): void;
  destroy?(): void;
}

export type Layout = 'drawer' | 'drawer-bottom' | 'drawer-top' | 'drawer-left' | 'drawer-right' | 'hud';

export type Theme = 'terminal' | 'plank' | 'plank-dark' | 'plank-light' | 'auto' | 'dial' | 'dial-dark' | 'dial-light' | 'dial-auto';

export type Anchor = 'center' | 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

export type Persist = 'local' | 'session' | false;

export type Trigger = boolean | 'corner' | 'pill';

export interface Preset {
  about?: string;
  values: Readonly<Record<string, Value>>;
}

export interface TabsConfig {
  console?: boolean;
  performance?: boolean;
  changes?: boolean;
  presets?: boolean;
  settings?: boolean;
  notes?: boolean;
  debug?: boolean;
}

export interface MountHandle {
  (): void;
  open(): void;
  close(): void;
  toggle(open?: boolean): void;
  setTab(name: string): void;
}

export interface MountOptions {
  name: string;
  layout?: Layout;
  theme?: Theme;
  anchor?: Anchor;
  defaultOpen?: boolean;
  trigger?: Trigger;
  shortcut?: string | false;
  persist?: Persist;
  urlSync?: boolean;
  initialTab?: string;
  font?: string;
  accent?: string;
  copy?: boolean | ((store: Store) => string);
  footer?: boolean | string;
  presets?: Readonly<Record<string, Preset>>;
  tabs?: TabsConfig;
  commands?: Readonly<Record<string, Command>>;
  status?: () => string;
  onFocus?: (state: FocusState) => void;
  extras?: Extras;
  pages?: readonly Page[];
  previews?: Readonly<Record<string, PreviewSpec>>;
  visuals?: Readonly<Record<string, (host: HTMLElement) => Visual>>;
  stats?: () => object;
}

export function mountKnobs(store: Store, options: MountOptions): MountHandle;

export interface Panel {
  x: number;
  w: number;
}

export interface Pen {
  ctx: CanvasRenderingContext2D;
  fg: string;
  dim: string;
  rule: string;
  bg: string;
  font: string;
  width(text: string): number;
  text(text: string, x: number, y: number): void;
  line(x0: number, y0: number, x1: number, y1: number, stroke?: string, width?: number, dash?: readonly number[]): void;
  plot(points: ReadonlyArray<readonly [number, number]>, stroke?: string, width?: number, dash?: readonly number[]): void;
  dot(x: number, y: number, r?: number, fill?: string): void;
  ring(x: number, y: number, r: number, stroke?: string, width?: number): void;
  box(x: number, y: number, w: number, h: number, stroke?: string): void;
  fill(x: number, y: number, w: number, h: number, fill?: string): void;
  panels(total: number, weights: readonly number[], gap?: number): Panel[];
  within(panel: Panel, draw: () => void): void;
  ends(w: number, y: number, left: string, right?: string): void;
  title(w: number, left: string, right?: string): void;
  legend(x: number, y: number, items: readonly { label: string; stroke?: string; dash?: readonly number[] }[], w: number): void;
}

export function makePen(ctx: CanvasRenderingContext2D, el: Element): Pen;

export function canvasVisual(
  label: string,
  make: () => (pen: Pen, width: number, height: number, now: number) => void,
): (host: HTMLElement) => Visual;

export function pixels(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  image: ImageData;
};

export function trace(): {
  add(now: number, ...values: number[]): void;
  draw(
    pen: Pen,
    now: number,
    width: number,
    top: number,
    base: number,
    index: number,
    stroke?: string,
    lineWidth?: number,
    dash?: readonly number[],
  ): void;
};

export function fit(
  bounds: readonly [number, number, number, number],
  width: number,
  top: number,
  base: number,
): { k: number; x(value: number): number; y(value: number): number };

export interface SpecimenContext {
  framed: boolean;
  size?: number;
  zoom: number;
  backdrop: 'dark' | 'light' | 'checker';
}

export interface SpecimenPreviewOptions {
  svg(store: Store, ctx: SpecimenContext): string;
  lockup?: {
    label: string | ((store: Store) => string);
    iconSize?: number | ((store: Store) => number);
  };
  smallSize?: number | false;
  zoom?: boolean;
  backdrop?: PreviewBackdrop | ((store: Store) => PreviewBackdrop);
  height?: 'compact' | 'medium' | 'auto';
}

export interface SwatchPreviewOptions {
  value(store: Store): string;
  badge?: string | false | ((store: Store) => string);
  ink?: 'light' | 'dark' | ((store: Store) => 'light' | 'dark');
  height?: 'compact' | 'medium' | 'auto';
}

export interface CurvePreviewOptions {
  bezier(store: Store): readonly [number, number, number, number];
  onChange?: (pts: readonly [number, number, number, number], store: Store) => void;
  duration?: (store: Store) => number;
  height?: 'compact' | 'medium' | 'auto';
  backdrop?: PreviewBackdrop | ((store: Store) => PreviewBackdrop);
}

export interface TypePreviewOptions {
  text: string | ((store: Store) => string);
  heading?: string | ((store: Store) => string);
  size?: number | string | ((store: Store) => number | string);
  leading?: number | string | ((store: Store) => number | string);
  tracking?: number | string | ((store: Store) => number | string);
  weight?: number | string | ((store: Store) => number | string);
  font?: string | ((store: Store) => string);
  zoom?: boolean;
  height?: 'compact' | 'medium' | 'auto';
  backdrop?: PreviewBackdrop | ((store: Store) => PreviewBackdrop);
}

export function specimenPreview(options: SpecimenPreviewOptions): PreviewSpec;
export function swatchPreview(options: SwatchPreviewOptions): PreviewSpec;
export function curvePreview(options: CurvePreviewOptions): PreviewSpec;
export function typePreview(options: TypePreviewOptions): PreviewSpec;
