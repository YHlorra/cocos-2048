import { Node, Label, Color, Graphics, UITransform, Vec3, UIOpacity, Sprite, tween } from 'cc';
import { WATER_SORT_LAYOUT, WATER_SORT_DESK_LAB } from './WaterSortConstants';
import type { PourFailureReason } from '../core/TubeManager';
import { CAMPAIGN_LEVEL_COUNT } from '../core/data/CampaignLevels';
import type { AnimationController } from './AnimationController';
import { addLabel, addPill } from './WaterSortUIHelpers';

export interface GameplayUICallbacks {
  onUndo: () => void;
  onRestart: () => void;
  onBack: () => void;
  onNextLevel: () => void;
  onExitToMenu: () => void;
}

export class GameplayUI {
  // ---- HUD ----
  private levelLabel: Label | null = null;
  private moveLabel: Label | null = null;
  private emptyLabel: Label | null = null;
  private undoBtn: Node | null = null;
  private restartBtn: Node | null = null;
  private backBtn: Node | null = null;

  // ---- win / deadlock ----
  private winPanel: Node | null = null;
  private winTitle: Label | null = null;
  private winMovesLabel: Label | null = null;
  private winNextBtn: Node | null = null;
  private deadlockBanner: Node | null = null;

  constructor(private readonly callbacks: GameplayUICallbacks) {}

  // HUD

  buildHUD(root: Node): void {
    const cardW = WATER_SORT_DESK_LAB.hudCardSize.width;
    const cardH = WATER_SORT_DESK_LAB.hudCardSize.height;
    const card = new Node('HudCard');
    card.parent = root;
    const t = card.addComponent(UITransform);
    t.setContentSize(cardW, cardH);
    const g = card.addComponent(Graphics);
    g.fillColor = WATER_SORT_DESK_LAB.paperCream;
    g.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, WATER_SORT_DESK_LAB.hudCardCornerRadius);
    g.fill();
    g.strokeColor = WATER_SORT_DESK_LAB.paperShadow;
    g.lineWidth = 2;
    g.stroke();
    card.setPosition(0, WATER_SORT_DESK_LAB.hudTopY, 0);

    this.levelLabel = addLabel(
      card, 'LevelLabel', 160, cardH,
      '实验 1', WATER_SORT_DESK_LAB.hudLabelFontSize,
      WATER_SORT_DESK_LAB.inkPrimary, true,
      new Vec3(-cardW / 2 + 90, 0, 0), WATER_SORT_DESK_LAB.hudLabelFontSize + 6,
    );

    this.moveLabel = addLabel(
      card, 'MoveLabel', 120, cardH,
      '步数 0', WATER_SORT_DESK_LAB.hudValueFontSize,
      WATER_SORT_DESK_LAB.inkPrimary, true,
      new Vec3(-cardW / 2 + 230, 0, 0), WATER_SORT_DESK_LAB.hudValueFontSize + 6,
    );

    this.emptyLabel = addLabel(
      card, 'EmptyLabel', 140, cardH,
      '空器皿 0', WATER_SORT_DESK_LAB.hudLabelFontSize,
      WATER_SORT_DESK_LAB.inkSecondary, false,
      new Vec3(-cardW / 2 + 360, 0, 0), WATER_SORT_DESK_LAB.hudLabelFontSize + 6,
    );

    this.undoBtn = addPill(
      card, 'UndoBtn', 90, 36,
      '撤销', WATER_SORT_DESK_LAB.deskWood,
      new Vec3(cardW / 2 - 260, 0, 0),
    );
    this.undoBtn.on(Node.EventType.TOUCH_END, () => { void this.callbacks.onUndo(); });

    this.restartBtn = addPill(
      card, 'RestartBtn', 90, 36,
      '重开', WATER_SORT_DESK_LAB.warnColor,
      new Vec3(cardW / 2 - 160, 0, 0),
    );
    this.restartBtn.on(Node.EventType.TOUCH_END, () => this.callbacks.onRestart());

    this.backBtn = addPill(
      card, 'BackBtn', 90, 36,
      '选关', WATER_SORT_DESK_LAB.inkSecondary,
      new Vec3(cardW / 2 - 60, 0, 0),
    );
    this.backBtn.on(Node.EventType.TOUCH_END, () => this.callbacks.onBack());
  }

  // win panel

  buildWinPanel(root: Node): void {
    const panel = new Node('WinPanel');
    panel.parent = root;
    const pt = panel.addComponent(UITransform);
    pt.setContentSize(WATER_SORT_DESK_LAB.archiveCardSize.width, WATER_SORT_DESK_LAB.archiveCardSize.height);

    const mask = new Node('Mask');
    mask.parent = panel;
    const mt = mask.addComponent(UITransform);
    mt.setContentSize(WATER_SORT_DESK_LAB.archiveCardSize.width, WATER_SORT_DESK_LAB.archiveCardSize.height);
    const msprite = mask.addComponent(Sprite);
    msprite.sizeMode = Sprite.SizeMode.CUSTOM;
    msprite.spriteFrame = null;
    const mg = mask.addComponent(Graphics);
    mg.fillColor = WATER_SORT_DESK_LAB.paperCream;
    mg.roundRect(
      -WATER_SORT_DESK_LAB.archiveCardSize.width / 2,
      -WATER_SORT_DESK_LAB.archiveCardSize.height / 2,
      WATER_SORT_DESK_LAB.archiveCardSize.width,
      WATER_SORT_DESK_LAB.archiveCardSize.height,
      WATER_SORT_DESK_LAB.archiveCardCornerRadius,
    );
    mg.fill();
    mg.strokeColor = WATER_SORT_DESK_LAB.brassAccent;
    mg.lineWidth = 3;
    mg.stroke();

    const stamp = new Node('Stamp');
    stamp.parent = mask;
    const stt = stamp.addComponent(UITransform);
    stt.setContentSize(140, 40);
    const stg = stamp.addComponent(Graphics);
    stg.fillColor = WATER_SORT_DESK_LAB.warnColor;
    stg.roundRect(-70, -20, 140, 40, 6);
    stg.fill();
    addLabel(
      stamp, 'StampLabel', 140, 40,
      '归档通过', 16,
      WATER_SORT_DESK_LAB.warnInk, true,
      new Vec3(0, 0, 0), 20,
    );
    stamp.setPosition(WATER_SORT_DESK_LAB.archiveCardSize.width / 2 - 100, WATER_SORT_DESK_LAB.archiveCardSize.height / 2 - 40, 0);

    this.winTitle = addLabel(
      mask, 'Title', WATER_SORT_DESK_LAB.archiveCardSize.width - 80, 60,
      '归档通过！', WATER_SORT_DESK_LAB.archiveTitleFontSize,
      WATER_SORT_DESK_LAB.inkPrimary, true,
      new Vec3(0, 80, 0), WATER_SORT_DESK_LAB.archiveTitleFontSize + 8,
    );

    this.winMovesLabel = addLabel(
      mask, 'Moves', WATER_SORT_DESK_LAB.archiveCardSize.width - 80, 40,
      '步数：0', WATER_SORT_DESK_LAB.archiveSubtitleFontSize,
      WATER_SORT_DESK_LAB.inkSecondary, false,
      new Vec3(0, 16, 0), WATER_SORT_DESK_LAB.archiveSubtitleFontSize + 6,
    );

    this.winNextBtn = addPill(
      mask, 'NextBtn', 220, 50,
      '下一组实验', WATER_SORT_DESK_LAB.deskWoodDeep,
      new Vec3(0, -56, 0),
    );
    this.winNextBtn.on(Node.EventType.TOUCH_END, () => { void this.callbacks.onNextLevel(); });

    const menuBtn = addPill(
      mask, 'MenuBtn', 200, 44,
      '← 选关', WATER_SORT_DESK_LAB.inkSecondary,
      new Vec3(0, -120, 0),
    );
    menuBtn.on(Node.EventType.TOUCH_END, () => this.callbacks.onBack());

    const exitBtn = addPill(
      mask, 'ExitToMenuBtn', 200, 44,
      '← 主菜单', WATER_SORT_DESK_LAB.paperShadow,
      new Vec3(0, -176, 0),
    );
    exitBtn.on(Node.EventType.TOUCH_END, () => this.callbacks.onExitToMenu());

    panel.active = false;
    panel.setPosition(0, WATER_SORT_DESK_LAB.archiveVisibleY, 0);
    this.winPanel = panel;
  }

  // deadlock banner

  buildDeadlockBanner(root: Node): void {
    const W = WATER_SORT_DESK_LAB.deadlockBannerSize.width;
    const H = WATER_SORT_DESK_LAB.deadlockBannerSize.height;

    const banner = new Node('DeadlockBanner');
    banner.parent = root;
    const t = banner.addComponent(UITransform);
    t.setContentSize(W, H);
    const g = banner.addComponent(Graphics);
    g.fillColor = WATER_SORT_DESK_LAB.warnColor;
    g.roundRect(-W / 2, -H / 2, W, H, 10);
    g.fill();
    g.strokeColor = WATER_SORT_DESK_LAB.warnInk;
    g.lineWidth = 2;
    g.stroke();

    addLabel(
      banner, 'Label', W - 40, H,
      '本轮实验暂时卡住 · 建议：撤销 / 重开 / 记录问题',
      WATER_SORT_DESK_LAB.deadlockFontSize,
      WATER_SORT_DESK_LAB.warnInk, true,
      new Vec3(0, 0, 0), WATER_SORT_DESK_LAB.deadlockFontSize + 6,
    );

    banner.setPosition(0, WATER_SORT_DESK_LAB.deadlockHiddenY, 0);
    banner.active = false;
    this.deadlockBanner = banner;
  }

  /** Convenience: buildHUD + buildWinPanel + buildDeadlockBanner on the same parent. */
  build(parent: Node): void {
    this.buildHUD(parent);
    this.buildWinPanel(parent);
    this.buildDeadlockBanner(parent);
  }

  /** Expose winPanel so GameScene can access it for refreshAssetBindings / onNextLevel. */
  getWinPanel(): Node | null {
    return this.winPanel;
  }

  // sync

  syncHUD(state: { level: number; moveCount: number; emptyTubes: number; canUndo: boolean }): void {
    if (this.levelLabel) this.levelLabel.string = `实验 ${state.level}`;
    if (this.moveLabel) this.moveLabel.string = `步数 ${state.moveCount}`;
    if (this.emptyLabel) this.emptyLabel.string = `空器皿 ${state.emptyTubes}`;
    if (this.undoBtn) {
      let opacity = this.undoBtn.getComponent(UIOpacity);
      if (!opacity) opacity = this.undoBtn.addComponent(UIOpacity);
      opacity.opacity = state.canUndo ? 255 : 130;
    }
  }

  countEmptyTubes(tubes: ReadonlyArray<ReadonlyArray<unknown>>): number {
    let empty = 0;
    for (const t of tubes) if (t.length === 0) empty++;
    return empty;
  }

  // win panel display

  showWinPanel(currentLevel: number, moves: number, anim: AnimationController): void {
    if (!this.winPanel || !anim) return;
    if (this.winTitle) {
      if (currentLevel >= CAMPAIGN_LEVEL_COUNT) {
        this.winTitle.string = '战役完成！';
        if (this.winNextBtn) this.winNextBtn.active = false;
      } else {
        this.winTitle.string = '归档通过！';
        if (this.winNextBtn) this.winNextBtn.active = true;
      }
    }
    if (this.winMovesLabel) {
      this.winMovesLabel.string = `步数：${moves}`;
    }
    this.winPanel.active = true;
    this.winPanel.setScale(WATER_SORT_DESK_LAB.archiveEnterScale, WATER_SORT_DESK_LAB.archiveEnterScale, 1);
    void anim.fadePanel(this.winPanel, true);
  }

  // deadlock display

  async showDeadlockBanner(anim: AnimationController, tubeNodes: Node[]): Promise<void> {
    if (!this.deadlockBanner || !anim) return;
    this.deadlockBanner.active = true;
    this.deadlockBanner.setPosition(new Vec3(0, WATER_SORT_DESK_LAB.deadlockHiddenY, 0));
    const slideIn = new Promise<void>(resolve => {
      tween(this.deadlockBanner!)
        .to(
          WATER_SORT_DESK_LAB.deadlockSlideIn,
          { position: new Vec3(0, WATER_SORT_DESK_LAB.deadlockVisibleY, 0) },
          { easing: 'quadOut' },
        )
        .call(() => resolve())
        .start();
    });

    await Promise.all([
      slideIn,
      anim.playDeadlockFeedback(tubeNodes),
    ]);
  }

  hideDeadlockBanner(): void {
    if (!this.deadlockBanner) return;
    this.deadlockBanner.active = false;
  }

  // feedback mapping

  mapInvalidPourReason(reason: PourFailureReason | null): 'color_mismatch' | 'target_full' | 'locked' {
    if (reason === 'target_full') return 'target_full';
    return 'color_mismatch';
  }
}
