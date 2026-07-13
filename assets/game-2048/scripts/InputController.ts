import { _decorator, Component, Node, EventKeyboard, KeyCode, input, Input } from 'cc';
const { ccclass } = _decorator;

export type Direction = 'up' | 'down' | 'left' | 'right';
export type MoveCallback = (dir: Direction) => void;

@ccclass('InputController')
export class InputController extends Component {
  private callback: MoveCallback | null = null;
  private keyMap: Map<KeyCode, Direction> = new Map([
    [KeyCode.ARROW_UP, 'up'],
    [KeyCode.ARROW_DOWN, 'down'],
    [KeyCode.ARROW_LEFT, 'left'],
    [KeyCode.ARROW_RIGHT, 'right'],
    [KeyCode.KEY_W, 'up'],
    [KeyCode.KEY_S, 'down'],
    [KeyCode.KEY_A, 'left'],
    [KeyCode.KEY_D, 'right'],
  ]);

  onMove(cb: MoveCallback) { this.callback = cb; }

  onEnable() {
    input.on(Input.EventType.KEY_DOWN, this.onKey, this);
  }

  onDisable() {
    input.off(Input.EventType.KEY_DOWN, this.onKey, this);
  }

  private onKey(event: EventKeyboard) {
    const dir = this.keyMap.get(event.keyCode);
    if (dir && this.callback) this.callback(dir);
  }
}
