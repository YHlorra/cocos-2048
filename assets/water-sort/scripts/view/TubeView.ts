import { _decorator, Component, Node, Color, UITransform, Graphics, Label, Vec3 } from 'cc';
const { ccclass } = _decorator;

import { type Color as TubeColor, COLOR_HEX } from '../core/ColorType';
import { isComplete, type TubeState, TUBE_CAPACITY } from '../core/TubeData';
import { TUBE_VIEW_STYLE, WATER_SORT_DESK_LAB } from './WaterSortConstants';

const TUBE_LABEL_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];

export function deriveLabel(index: number, divider = ''): string {
  if (index < 0) return '';
  const bucket = Math.floor(index / 2);
  const side = index % 2 === 0 ? '1' : '2';
  const letter = TUBE_LABEL_LETTERS[bucket] ?? `T${bucket}`;
  return `${letter}${divider}${side}`;
}

/**
 * Visual representation of a single tube. Built entirely in code — no .prefab,
 * no scene-editor nodes. Mount under any parent (typically a layout root) and
 * call `init(index)` once after attachment.
 *
 * Layers are drawn bottom-up: layer 0 at the bottom, layer N-1 at the top.
 * Sync direction is view ← model: caller mutates TubeState then calls
 * `setLayers(state)` to push the new state onto the graphics.
 *
 * Visual model: glass vessel — semi-transparent shell + left highlight + base
 * rectangle + bottom label "A1 / A2 / B1 …". Locked state changes stroke color
 * only; glass body stays intact.
 */
@ccclass('TubeView')
export class TubeView extends Component {
  // ----- model state -----
  private tubeIndex: number = -1;
  private layers: TubeState = [];
  private locked: boolean = false;

  // ----- view nodes -----
  private shellNode: Node | null = null;
  private shellGraphics: Graphics | null = null;
  private highlightNode: Node | null = null;
  private highlightGraphics: Graphics | null = null;
  private baseNode: Node | null = null;
  private baseGraphics: Graphics | null = null;
  private labelNode: Label | null = null;
  private waterLayerNodes: Node[] = [];
  private selectionNode: Node | null = null;

  // lifecycle

  onLoad() {
    this.ensureTouchTarget();
    this.buildBase();
    this.buildShell();
    this.buildHighlight();
    this.buildLabel();
    this.buildWaterLayers();
    this.buildSelection();
  }

  // build

  private ensureTouchTarget(): void {
    let transform = this.node.getComponent(UITransform);
    if (!transform) {
      transform = this.node.addComponent(UITransform);
    }

    transform.setContentSize(
      TUBE_VIEW_STYLE.width + WATER_SORT_DESK_LAB.tubeHighlightPadding,
      TUBE_VIEW_STYLE.height
        + WATER_SORT_DESK_LAB.tubeBaseHeight
        + WATER_SORT_DESK_LAB.tubeHighlightPadding,
    );
  }

  private buildBase(): void {
    const W = TUBE_VIEW_STYLE.width - WATER_SORT_DESK_LAB.tubeBaseInsetX * 2;
    const H = WATER_SORT_DESK_LAB.tubeBaseHeight;

    const node = new Node('TubeBase');
    node.parent = this.node;
    const t = node.addComponent(UITransform);
    t.setContentSize(W, H);

    const g = node.addComponent(Graphics);
    g.fillColor = WATER_SORT_DESK_LAB.glassBaseFill;
    g.roundRect(-W / 2, -H / 2, W, H, 3);
    g.fill();
    g.strokeColor = WATER_SORT_DESK_LAB.glassBaseStroke;
    g.lineWidth = 1.5;
    g.stroke();

    node.setPosition(0, -TUBE_VIEW_STYLE.height / 2 - H / 2 + 1, 0);
    this.baseNode = node;
    this.baseGraphics = g;
  }

  private buildShell(): void {
    const W = TUBE_VIEW_STYLE.width;
    const H = TUBE_VIEW_STYLE.height;
    const R = TUBE_VIEW_STYLE.bodyCornerRadius;

    const node = new Node('TubeShell');
    node.parent = this.node;
    const t = node.addComponent(UITransform);
    t.setContentSize(W, H);

    const g = node.addComponent(Graphics);
    g.fillColor = WATER_SORT_DESK_LAB.glassFill;
    g.roundRect(-W / 2, -H / 2, W, H, R);
    g.fill();
    g.strokeColor = WATER_SORT_DESK_LAB.glassStroke;
    g.lineWidth = WATER_SORT_DESK_LAB.tubeStrokeWidth;
    g.stroke();

    this.shellNode = node;
    this.shellGraphics = g;
  }

  private buildHighlight(): void {
    const W = WATER_SORT_DESK_LAB.tubeHighlightWidth;
    const H = TUBE_VIEW_STYLE.height * WATER_SORT_DESK_LAB.tubeHighlightHeightRatio;

    const node = new Node('TubeHighlight');
    node.parent = this.node;
    const t = node.addComponent(UITransform);
    t.setContentSize(W, H);

    const g = node.addComponent(Graphics);
    g.fillColor = WATER_SORT_DESK_LAB.glassHighlight;
    g.roundRect(-W / 2, -H / 2, W, H, 2);
    g.fill();

    node.setPosition(WATER_SORT_DESK_LAB.tubeHighlightOffsetX, 0, 0);
    this.highlightNode = node;
    this.highlightGraphics = g;
  }

  private buildLabel(): void {
    const node = new Node('TubeLabel');
    node.parent = this.node;
    const W = TUBE_VIEW_STYLE.width;
    const H = 18;
    const t = node.addComponent(UITransform);
    t.setContentSize(W, H);

    const label = node.addComponent(Label);
    label.string = '';
    label.fontSize = WATER_SORT_DESK_LAB.tubeLabelFontSize;
    label.lineHeight = H;
    label.isBold = true;
    label.color = WATER_SORT_DESK_LAB.inkSecondary;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;

    const baseY = -TUBE_VIEW_STYLE.height / 2 - WATER_SORT_DESK_LAB.tubeBaseHeight / 2;
    node.setPosition(new Vec3(0, baseY + WATER_SORT_DESK_LAB.tubeLabelOffsetY, 0));
    this.labelNode = label;
  }

  private buildWaterLayers(): void {
    const W = TUBE_VIEW_STYLE.width - TUBE_VIEW_STYLE.layerInsetX;
    const H = TUBE_VIEW_STYLE.layerHeight;

    for (let i = 0; i < TUBE_CAPACITY; i++) {
      const layer = new Node(`WaterLayer_${i}`);
      layer.parent = this.node;

      const t = layer.addComponent(UITransform);
      t.setContentSize(W, H);

      const g = layer.addComponent(Graphics);
      g.fillColor = new Color(255, 255, 255, 255); // overwritten on first setLayers
      g.roundRect(-W / 2, -H / 2, W, H, TUBE_VIEW_STYLE.layerFillCornerRadius);
      g.fill();

      // y = -TUBE_HEIGHT/2 + (i + 0.5) * LAYER_HEIGHT  → bottom-up stacking
      const y = -TUBE_VIEW_STYLE.height / 2 + (i + 0.5) * TUBE_VIEW_STYLE.layerHeight;
      layer.setPosition(0, y, 0);
      layer.active = false;

      this.waterLayerNodes.push(layer);
    }
  }

  private buildSelection(): void {
    const pad = WATER_SORT_DESK_LAB.tubeHighlightPadding;
    const W = TUBE_VIEW_STYLE.width + pad;
    const H = TUBE_VIEW_STYLE.height + WATER_SORT_DESK_LAB.tubeBaseHeight + pad;
    const R = TUBE_VIEW_STYLE.bodyCornerRadius + 2;

    const node = new Node('Selection');
    node.parent = this.node;
    const t = node.addComponent(UITransform);
    t.setContentSize(W, H);

    const g = node.addComponent(Graphics);
    g.fillColor = WATER_SORT_DESK_LAB.selectionFill;
    g.roundRect(-W / 2, -H / 2, W, H, R);
    g.fill();
    g.strokeColor = WATER_SORT_DESK_LAB.selectionStroke;
    g.lineWidth = 2;
    g.stroke();

    node.active = false;
    this.selectionNode = node;
  }

  // public API

  init(index: number): void {
    this.tubeIndex = index;
    this.layers = [];
    this.locked = false;
    this.applyLayers();
    this.applyLockedStyle();
    this.applySelectionStyle(false);
    this.refreshLabel();
  }

  /**
   * Push a new model state onto the view. Slots with `null` or beyond
   * `state.length` are hidden. Caller owns `state` — we copy the reference,
   * not the array.
   */
  setLayers(state: TubeState): void {
    this.layers = state;
    this.applyLayers();
  }

  getIndex(): number {
    return this.tubeIndex;
  }

  isComplete(): boolean {
    return isComplete(this.layers);
  }

  setLocked(locked: boolean): void {
    if (this.locked === locked) return;
    this.locked = locked;
    this.applyLockedStyle();
  }

  isLocked(): boolean {
    return this.locked;
  }

  /** Programmatic selection highlight (separate from locked styling). */
  setHighlighted(active: boolean): void {
    this.applySelectionStyle(active);
  }

  /** External hook used by AnimationController.playCompletion() flash. */
  flashCompletion(): void {
    this.paintShell(
      WATER_SORT_DESK_LAB.completionFlashColor,
      WATER_SORT_DESK_LAB.completionStrokeBoostWidth,
    );
  }

  // internals

  private applyLayers(): void {
    const W = TUBE_VIEW_STYLE.width - TUBE_VIEW_STYLE.layerInsetX;
    const unitHeight = TUBE_VIEW_STYLE.height / TUBE_CAPACITY;
    const segments = this.collectSegments();

    for (let i = 0; i < this.waterLayerNodes.length; i++) {
      const node = this.waterLayerNodes[i];
      const segment = segments[i];
      if (!node || !segment) {
        if (node) node.active = false;
        continue;
      }

      node.active = true;
      const height = segment.count * unitHeight - TUBE_VIEW_STYLE.layerInsetY;
      const centerY = -TUBE_VIEW_STYLE.height / 2 + (segment.start + segment.count / 2) * unitHeight;
      const transform = node.getComponent(UITransform);
      if (transform) {
        transform.setContentSize(W, height);
      }
      node.setPosition(0, centerY, 0);

      const g = node.getComponent(Graphics);
      if (g) {
        g.clear();
        g.fillColor = new Color().fromHEX(COLOR_HEX[segment.color]);
        g.roundRect(-W / 2, -height / 2, W, height, TUBE_VIEW_STYLE.layerFillCornerRadius);
        g.fill();
      }
    }
  }

  private collectSegments(): Array<{ color: TubeColor; start: number; count: number }> {
    const segments: Array<{ color: TubeColor; start: number; count: number }> = [];
    let index = 0;

    while (index < this.layers.length) {
      const color = this.layers[index];
      if (color === undefined) {
        index++;
        continue;
      }

      let count = 1;
      while (index + count < this.layers.length && this.layers[index + count] === color) {
        count++;
      }

      segments.push({
        color: color as TubeColor,
        start: index,
        count,
      });
      index += count;
    }

    return segments;
  }

  private applyLockedStyle(): void {
    this.paintShell(
      this.locked
        ? WATER_SORT_DESK_LAB.lockedStroke
        : WATER_SORT_DESK_LAB.glassStroke,
      this.locked
        ? WATER_SORT_DESK_LAB.tubeStrokeWidth + 1
        : WATER_SORT_DESK_LAB.tubeStrokeWidth,
    );
  }

  private paintShell(strokeColor: Color, lineWidth: number): void {
    if (!this.shellGraphics) return;
    const g = this.shellGraphics;
    g.clear();
    g.fillColor = WATER_SORT_DESK_LAB.glassFill;
    g.roundRect(-TUBE_VIEW_STYLE.width / 2, -TUBE_VIEW_STYLE.height / 2, TUBE_VIEW_STYLE.width, TUBE_VIEW_STYLE.height, TUBE_VIEW_STYLE.bodyCornerRadius);
    g.fill();
    g.strokeColor = strokeColor;
    g.lineWidth = lineWidth;
    g.stroke();
  }

  private applySelectionStyle(active: boolean): void {
    if (this.selectionNode) this.selectionNode.active = active;
  }

  private refreshLabel(): void {
    if (!this.labelNode) return;
    this.labelNode.string = this.deriveLabelText(this.tubeIndex);
  }

  private deriveLabelText(index: number): string {
    return deriveLabel(index);
  }
}