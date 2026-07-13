import { Node, Label, Color, Graphics, UITransform, Vec3, UIOpacity } from 'cc';
import { WATER_SORT_LAYOUT, WATER_SORT_DESK_LAB } from './WaterSortConstants';
import { CAMPAIGN_LEVEL_COUNT } from '../core/data/CampaignLevels';
import { deriveLabel } from './TubeView';
import { addLabel, addButton, paintButton } from './WaterSortUIHelpers';

export class LevelSelectUI {
  private levelProgressLabel: Label | null = null;
  private levelButtons: Node[] = [];

  constructor(private readonly onSelectLevel: (level: number) => void) {}

  build(parent: Node, _currentLevel: number, unlockedLevel: number): void {
    const W = 720;

    const recordCard = new Node('RecordCard');
    recordCard.parent = parent;
    const rct = recordCard.addComponent(UITransform);
    rct.setContentSize(W, 200);
    const rcg = recordCard.addComponent(Graphics);
    rcg.fillColor = WATER_SORT_DESK_LAB.paperCream;
    rcg.roundRect(-W / 2, -100, W, 200, WATER_SORT_DESK_LAB.recordCardCornerRadius);
    rcg.fill();
    rcg.strokeColor = WATER_SORT_DESK_LAB.paperShadow;
    rcg.lineWidth = 2;
    rcg.stroke();
    recordCard.setPosition(0, 280, 0);

    const ribbon = new Node('Ribbon');
    ribbon.parent = recordCard;
    const rbT = ribbon.addComponent(UITransform);
    rbT.setContentSize(160, 28);
    const rbG = ribbon.addComponent(Graphics);
    rbG.fillColor = WATER_SORT_DESK_LAB.brassAccent;
    rbG.roundRect(-80, -14, 160, 28, 4);
    rbG.fill();
    ribbon.setPosition(-W / 2 + 90, 70, 0);

    addLabel(
      ribbon, 'RibbonLabel', 160, 28,
      '实验档案', 14,
      WATER_SORT_DESK_LAB.paperCream, true,
      new Vec3(0, 0, 0), 18,
    );

    addLabel(
      recordCard, 'Title', W - 80, 56,
      '选择实验组', WATER_SORT_DESK_LAB.titleFontSize,
      WATER_SORT_DESK_LAB.inkPrimary, true,
      new Vec3(0, 24, 0), WATER_SORT_DESK_LAB.titleFontSize + 8,
    );

    this.levelProgressLabel = addLabel(
      recordCard, 'Progress', W - 80, 28,
      `已解锁 ${unlockedLevel} / ${CAMPAIGN_LEVEL_COUNT}`, WATER_SORT_DESK_LAB.subtitleFontSize,
      WATER_SORT_DESK_LAB.inkSecondary, false,
      new Vec3(0, -28, 0), WATER_SORT_DESK_LAB.subtitleFontSize + 6,
    );

    addLabel(
      recordCard, 'Hint', W - 80, 24,
      '已解锁的实验组可重复游玩 · 灰色为未解锁 · 暖棕为已完成',
      12,
      WATER_SORT_DESK_LAB.inkSecondary, false,
      new Vec3(0, -60, 0), 16,
    );

    const cols = WATER_SORT_LAYOUT.levelButtonColumns;
    const buttonW = WATER_SORT_LAYOUT.levelButtonWidth;
    const buttonH = WATER_SORT_LAYOUT.levelButtonHeight;
    const gapX = WATER_SORT_LAYOUT.levelButtonGapX;
    const gapY = WATER_SORT_LAYOUT.levelButtonGapY;
    const rows = Math.ceil(CAMPAIGN_LEVEL_COUNT / cols);
    const totalWidth = cols * buttonW + (cols - 1) * gapX;
    const totalHeight = rows * buttonH + (rows - 1) * gapY;
    const startX = -totalWidth / 2 + buttonW / 2;
    const startY = totalHeight / 2 - buttonH / 2 + 60;

    for (let level = 1; level <= CAMPAIGN_LEVEL_COUNT; level++) {
      const row = Math.floor((level - 1) / cols);
      const col = (level - 1) % cols;
      const pos = new Vec3(
        startX + col * (buttonW + gapX),
        startY - row * (buttonH + gapY),
        0,
      );
      const btn = addButton(
        parent, `LevelBtn_${level}`, buttonW, buttonH,
        this.formatLevelButtonLabel(level), WATER_SORT_DESK_LAB.deskWoodDeep,
        pos,
      );
      btn.on(Node.EventType.TOUCH_END, () => this.onSelectLevel(level));
      this.levelButtons.push(btn);
    }
  }

  formatLevelButtonLabel(level: number): string {
    return deriveLabel(level - 1, '·');
  }

  update(_currentLevel: number, unlockedLevel: number): void {
    if (this.levelProgressLabel) {
      this.levelProgressLabel.string = `已解锁 ${unlockedLevel} / ${CAMPAIGN_LEVEL_COUNT}`;
    }

    for (let i = 0; i < this.levelButtons.length; i++) {
      const level = i + 1;
      const button = this.levelButtons[i];
      const locked = level > unlockedLevel;
      const completed = level < unlockedLevel;
      const color = locked
        ? WATER_SORT_DESK_LAB.paperShadow
        : completed
          ? WATER_SORT_DESK_LAB.deskWood
          : WATER_SORT_DESK_LAB.deskWoodDeep;
      paintButton(button, color);
      const label = button.getChildByName('Label');
      if (label) {
        const l = label.getComponent(Label);
        if (l) {
          l.color = locked ? WATER_SORT_DESK_LAB.inkSecondary : WATER_SORT_DESK_LAB.paperCream;
        }
      }
      let opacity = button.getComponent(UIOpacity);
      if (!opacity) opacity = button.addComponent(UIOpacity);
      opacity.opacity = locked ? 130 : 255;
    }
  }
}
