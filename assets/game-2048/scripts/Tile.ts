import { _decorator, Component, Label, Color, Graphics } from 'cc';
const { ccclass, property } = _decorator;

function hexColor(hex: string): Color {
  const c = new Color();
  c.fromHEX(hex);
  return c;
}

const TILE_BG: Record<number, string> = {
  2:    'eee4da', 4:    'ede0c8', 8:    'f2b179', 16:   'f59563',
  32:   'f67c5f', 64:   'f65e3b', 128:  'edcf72', 256:  'edcc61',
  512:  'edc850', 1024: 'edc53f', 2048: 'edc22e', 4096: '3c3a32',
  8192: '4a4a8a', 16384:'6a1b9a', 32768:'1a237e', 65536:'004d40',
};

function tierStyle(v: number): { fontSize: number; isBold: boolean } {
  if (v < 8)  return { fontSize: 52, isBold: false };
  if (v < 128) return { fontSize: 52, isBold: true };
  if (v < 1024) return { fontSize: 44, isBold: true };
  if (v < 16384) return { fontSize: 36, isBold: true };
  return { fontSize: 28, isBold: true };
}

@ccclass('Tile')
export class Tile extends Component {
  label: Label | null = null;
  graphicsBg: Graphics | null = null;

  private _value = 0;

  setValue(v: number) {
    this._value = v;
    const bgHex = TILE_BG[v] ?? '1a1a1a';
    const isBold = v >= 8;
    const { fontSize } = tierStyle(v);

    if (this.label) {
      this.label.string = v.toString();
      this.label.fontSize = fontSize;
      this.label.lineHeight = fontSize + 10;
      this.label.isBold = isBold;
      this.label.color = hexColor(v < 8 ? '776e65' : 'ffffff');
    }
    if (this.graphicsBg) {
      this.graphicsBg.fillColor = hexColor(bgHex);
      this.graphicsBg.clear();
      const S = 110;
      this.graphicsBg.roundRect(-S / 2, -S / 2, S, S, 6);
      this.graphicsBg.fill();
    }
  }

  getValue() { return this._value; }
}
