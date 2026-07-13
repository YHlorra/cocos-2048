import { _decorator, Component, Node } from 'cc';
const { ccclass } = _decorator;
import { TubeView } from './TubeView';
import { AnimationController } from './AnimationController';

type InputState = 'IDLE' | 'SELECTED' | 'ANIMATING';

/**
 * Input state machine for the Water Sort puzzle.
 *
 * Owns tube-touch wiring and the IDLE / SELECTED / ANIMATING transitions. Does
 * NOT run game logic — when a pour is requested (tap on a different tube while
 * SELECTED) it records the target index in `pourTarget` and fires the tap
 * callback. GameScene consumes the target, drives the pour + animation, then
 * flips state back to IDLE (or SELECTED on invalid pours via `resumeSelection`).
 */
@ccclass('WaterSortInputController')
export class InputController extends Component {
  private tubes: TubeView[] = [];
  private anim: AnimationController | null = null;
  private state: InputState = 'IDLE';
  private selectedIndex: number | null = null;
  private pourTarget: number | null = null;
  private tapCallback: (() => void) | null = null;
  private tubeHandlers: Map<number, () => void> = new Map();

  init(tubes: TubeView[]): void {
    this.cleanupHandlers();
    this.tubes = tubes.slice();
    for (const tube of tubes) {
      const idx = tube.getIndex();
      const handler = () => { this.onTubeTap(idx); };
      this.tubeHandlers.set(idx, handler);
      tube.node.on(Node.EventType.TOUCH_END, handler);
    }
  }

  setAnimController(anim: AnimationController): void {
    this.anim = anim;
  }

  /** Wired by GameScene — fired when a tap produces a pending pour target. */
  setTapCallback(cb: () => void): void {
    this.tapCallback = cb;
  }

  getState(): InputState {
    return this.state;
  }

  getSelectedIndex(): number | null {
    return this.selectedIndex;
  }

  setAnimating(value: boolean): void {
    if (value) {
      this.state = 'ANIMATING';
      return;
    }
    this.state = this.selectedIndex !== null ? 'SELECTED' : 'IDLE';
  }

  /**
   * After an invalid pour, state was forced to IDLE via setAnimating(false);
   * restore SELECTED so the player can keep trying other targets with the
   * same source still highlighted.
   */
  resumeSelection(): void {
    this.state = this.selectedIndex !== null ? 'SELECTED' : 'IDLE';
  }

  /**
   * Clear the current selection without playing the deselect tween.
   * Used after a successful pour and on level restart / back-to-menu.
   */
  clearSelection(): void {
    const idx = this.selectedIndex;
    this.selectedIndex = null;
    this.pourTarget = null;
    if (idx !== null) {
      const tube = this.tubes[idx];
      if (tube) tube.setHighlighted(false);
    }
    this.state = 'IDLE';
  }

  consumePourTarget(): number | null {
    const t = this.pourTarget;
    this.pourTarget = null;
    return t;
  }

  private select(index: number): void {
    this.state = 'SELECTED';
    this.selectedIndex = index;
    const tube = this.tubes[index];
    if (!tube) return;
    tube.setHighlighted(true);
    if (this.anim) void this.anim.playSelectPop(tube.node);
  }

  private deselect(): void {
    const idx = this.selectedIndex;
    this.selectedIndex = null;
    this.state = 'IDLE';
    if (idx === null) return;
    const tube = this.tubes[idx];
    if (!tube) return;
    tube.setHighlighted(false);
    if (this.anim) void this.anim.playDeselect(tube.node);
  }

  private onTubeTap(index: number): void {
    if (this.state === 'ANIMATING') return;
    const tube = this.tubes[index];
    if (!tube) return;

    // Tapping a locked / complete tube uses dedicated locked feedback.
    if (tube.isLocked() || tube.isComplete()) {
      if (this.anim) void this.anim.playInvalidPourFeedback(tube.node, 'locked');
      return;
    }

    if (this.state === 'IDLE') {
      this.select(index);
      return;
    }

    // state === 'SELECTED'
    if (this.selectedIndex === index) {
      this.deselect();
      return;
    }

    // Different tube → record pour target, defer the actual pour to GameScene.
    this.pourTarget = index;
    if (this.tapCallback) this.tapCallback();
  }

  private cleanupHandlers(): void {
    for (const tube of this.tubes) {
      const idx = tube.getIndex();
      const handler = this.tubeHandlers.get(idx);
      if (handler) tube.node.off(Node.EventType.TOUCH_END, handler);
    }
    this.tubeHandlers.clear();
    this.tubes = [];
  }

  onDestroy(): void {
    this.cleanupHandlers();
  }
}
