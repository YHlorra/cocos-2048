import { Node, Label, Color, Graphics, UITransform, Vec3 } from 'cc';
import { WATER_SORT_DESK_LAB } from './WaterSortConstants';

export function addLabel(
  parent: Node, name: string, w: number, h: number,
  text: string, fontSize: number, color: Color, bold: boolean,
  pos: Vec3, lineHeight?: number,
): Label {
  const node = new Node(name);
  node.parent = parent;
  const t = node.addComponent(UITransform);
  t.setContentSize(w, h);
  const label = node.addComponent(Label);
  label.string = text;
  label.fontSize = fontSize;
  label.lineHeight = lineHeight ?? fontSize + 6;
  label.isBold = bold;
  label.color = color;
  label.horizontalAlign = Label.HorizontalAlign.CENTER;
  label.verticalAlign = Label.VerticalAlign.CENTER;
  node.setPosition(pos);
  return label;
}

export function addButton(parent: Node, name: string, w: number, h: number, label: string, bg: Color, pos: Vec3): Node {
  const btn = fillRect(parent, name, w, h, bg, pos, 6);
  addLabel(btn, 'Label', w, h, label, 16, WATER_SORT_DESK_LAB.paperCream, true, new Vec3(0, 0, 0), 20);
  return btn;
}

export function addPill(parent: Node, name: string, w: number, h: number, label: string, bg: Color, pos: Vec3): Node {
  const btn = fillRect(parent, name, w, h, bg, pos, h / 2);
  addLabel(btn, 'Label', w, h, label, 14, WATER_SORT_DESK_LAB.paperCream, true, new Vec3(0, 0, 0), 18);
  return btn;
}

export function fillRect(parent: Node, name: string, w: number, h: number, color: Color, pos: Vec3, cornerRadius: number): Node {
  const node = new Node(name);
  node.parent = parent;
  const t = node.addComponent(UITransform);
  t.setContentSize(w, h);
  const g = node.addComponent(Graphics);
  g.fillColor = color;
  g.roundRect(-w / 2, -h / 2, w, h, cornerRadius);
  g.fill();
  if (pos) node.setPosition(pos);
  return node;
}

export function paintButton(node: Node, color: Color): void {
  const graphics = node.getComponent(Graphics);
  const transform = node.getComponent(UITransform);
  if (!graphics || !transform) return;
  const { width, height } = transform.contentSize;
  graphics.clear();
  graphics.fillColor = color;
  graphics.roundRect(-width / 2, -height / 2, width, height, 6);
  graphics.fill();
}
