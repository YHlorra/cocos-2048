import { _decorator, Component, Node, Color, Graphics, UITransform, Vec3, UIOpacity, Sprite } from 'cc';
const { ccclass } = _decorator;
import { GameManager, areTubesEqual, type GameSnapshot } from '../core/GameManager';
import type { TubeState } from '../core/TubeData';
import { CAMPAIGN_LEVEL_COUNT, getCampaignLevel } from '../core/data/CampaignLevels';
import { TubeView } from './TubeView';
import { AnimationController } from './AnimationController';
import { InputController } from './InputController';
import {
  WATER_SORT_LAYOUT,
  WATER_SORT_STORAGE_KEYS,
  WATER_SORT_DESK_LAB,
} from './WaterSortConstants';
import { WaterSortAssets } from './WaterSortAssets';
import { warn } from '../log';
import { addPill } from './WaterSortUIHelpers';
import { LevelSelectUI } from './LevelSelectUI';
import { GameplayUI } from './GameplayUI';

@ccclass('GameScene')
export class GameScene extends Component {
  private gm: GameManager | null = null;
  private currentLevel: number = 1;
  private currentScreen: 'select' | 'playing' = 'select';

  private tubeViews: TubeView[] = [];
  private anim: AnimationController | null = null;
  private input: InputController | null = null;

  private levelSelectRoot: Node | null = null;
  private gameplayRoot: Node | null = null;

  // ---- tube stage ----
  private tubeStageLayer: Node | null = null;

  // ---- tube container ----
  private tubeContainer: Node | null = null;

  // ---- archive / deadlock ----
  private winPanel: Node | null = null;

  private onBackCb: (() => void) | null = null;
  private sceneBusy: boolean = false;

  private levelSelectUI: LevelSelectUI | null = null;
  private gameplayUI: GameplayUI | null = null;

  start(): void {
    this.gm = new GameManager();
    this.buildBackdrop(this.node);
    this.buildForeground(this.node);
    this.buildUI();
    this.showLevelSelect();
    void WaterSortAssets.loadAll().then(() => this.refreshAssetBindings());
  }

  onDestroy(): void {
    if (this.currentScreen !== 'playing') return;
    this.persistSessionForTeardown();
  }

  setOnBack(cb: () => void): void {
    this.onBackCb = cb;
  }

  // ui build

  private buildBackdrop(layer: Node): void {
    const root = new Node('BackdropRoot');
    root.parent = layer;
    const t = root.addComponent(UITransform);
    t.setContentSize(WATER_SORT_LAYOUT.tubeContainerWidth + 200, WATER_SORT_LAYOUT.tubeContainerHeight * 2 + 200);
    root.setPosition(0, 0, 0);

    const fillNode = new Node('BackdropFill');
    fillNode.parent = root;
    const ft = fillNode.addComponent(UITransform);
    ft.setContentSize(WATER_SORT_LAYOUT.tubeContainerWidth + 200, WATER_SORT_LAYOUT.tubeContainerHeight * 2 + 200);
    const fg = fillNode.addComponent(Graphics);
    fg.fillColor = WATER_SORT_DESK_LAB.deskWood;
    fg.rect(-ft.contentSize.width / 2, -ft.contentSize.height / 2, ft.contentSize.width, ft.contentSize.height);
    fg.fill();
    fillNode.setPosition(0, 0, 0);

    const overlayNode = new Node('BackdropOverlay');
    overlayNode.parent = root;
    const ot = overlayNode.addComponent(UITransform);
    ot.setContentSize(WATER_SORT_LAYOUT.tubeContainerWidth + 200, WATER_SORT_LAYOUT.tubeContainerHeight * 2 + 200);
    const og = overlayNode.addComponent(Graphics);
    og.fillColor = new Color(WATER_SORT_DESK_LAB.dimOverlay.r, WATER_SORT_DESK_LAB.dimOverlay.g, WATER_SORT_DESK_LAB.dimOverlay.b, WATER_SORT_DESK_LAB.backdropDarkenOpacity);
    og.rect(-ot.contentSize.width / 2, -ot.contentSize.height / 2, ot.contentSize.width, ot.contentSize.height);
    og.fill();

    // MMX sprite sits on top of fill but below overlay, so paint it after.
    const spriteNode = new Node('BackdropImage');
    spriteNode.parent = root;
    const st = spriteNode.addComponent(UITransform);
    st.setContentSize(WATER_SORT_LAYOUT.tubeContainerWidth + 200, WATER_SORT_LAYOUT.tubeContainerHeight * 2 + 200);
    const sprite = spriteNode.addComponent(Sprite);
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    sprite.spriteFrame = null;
    spriteNode.setPosition(0, 0, 0);
  }

  private buildForeground(layer: Node): void {
    const W = WATER_SORT_DESK_LAB.foregroundCornerSize.width;
    const H = WATER_SORT_DESK_LAB.foregroundCornerSize.height;

    const leftNode = new Node('FgLeft');
    leftNode.parent = layer;
    const lt = leftNode.addComponent(UITransform);
    lt.setContentSize(W, H);
    const ls = leftNode.addComponent(Sprite);
    ls.sizeMode = Sprite.SizeMode.CUSTOM;
    ls.spriteFrame = null;
    leftNode.setPosition(-WATER_SORT_DESK_LAB.foregroundCornerOffset.x, -WATER_SORT_DESK_LAB.foregroundCornerOffset.y, 0);

    const rightNode = new Node('FgRight');
    rightNode.parent = layer;
    const rt = rightNode.addComponent(UITransform);
    rt.setContentSize(W, H);
    const rs = rightNode.addComponent(Sprite);
    rs.sizeMode = Sprite.SizeMode.CUSTOM;
    rs.spriteFrame = null;
    rightNode.setPosition(WATER_SORT_DESK_LAB.foregroundCornerOffset.x, -WATER_SORT_DESK_LAB.foregroundCornerOffset.y, 0);
  }

  private refreshAssetBindings(): void {
    const bg = WaterSortAssets.getCached('water-sort/bg/desk/spriteFrame');
    if (bg) {
      const img = this.node.getChildByName('BackdropRoot')?.getChildByName('BackdropImage');
      if (img) {
        const sprite = img.getComponent(Sprite);
        if (sprite) sprite.spriteFrame = bg;
      }
    }

    const props = WaterSortAssets.getCached('water-sort/props/desk/spriteFrame');
    if (props) {
      for (const name of ['FgLeft', 'FgRight']) {
        const fg = this.node.getChildByName(name);
        if (!fg) continue;
        const sprite = fg.getComponent(Sprite);
        if (sprite) sprite.spriteFrame = props;
      }
    }

    const card = WaterSortAssets.getCached('water-sort/cards/archive/spriteFrame');
    if (card && this.winPanel) {
      const mask = this.winPanel.getChildByName('Mask');
      if (mask) {
        const sprite = mask.getComponent(Sprite);
        if (sprite) sprite.spriteFrame = card;
      }
    }
  }

  private buildUI(): void {
    const root = this.node;

    const globalMenuBtn = addPill(
      root, 'GlobalMenuBtn', 140, 40,
      '← 主菜单', WATER_SORT_DESK_LAB.inkSecondary,
      new Vec3(-560, 340, 0),
    );
    globalMenuBtn.on(Node.EventType.TOUCH_END, () => this.onExitToMenu());

    const levelSelectRoot = new Node('LevelSelectRoot');
    levelSelectRoot.parent = root;
    this.levelSelectRoot = levelSelectRoot;
    this.levelSelectUI = new LevelSelectUI((lvl) => this.onSelectLevel(lvl));
    this.levelSelectUI.build(levelSelectRoot, this.currentLevel, this.loadUnlockedLevel());

    const gameplayRoot = new Node('GameplayRoot');
    gameplayRoot.parent = root;
    gameplayRoot.active = false;
    this.gameplayRoot = gameplayRoot;

    const animNode = new Node('Animator');
    animNode.parent = gameplayRoot;
    this.anim = animNode.addComponent(AnimationController);

    const inputNode = new Node('Input');
    inputNode.parent = gameplayRoot;
    this.input = inputNode.addComponent(InputController);
    this.input.setAnimController(this.anim);
    this.input.setTapCallback(() => { void this.handleTap(); });

    const tubeStageLayer = new Node('TubeStageLayer');
    tubeStageLayer.parent = gameplayRoot;
    this.tubeStageLayer = tubeStageLayer;

    const container = new Node('TubeContainer');
    container.parent = tubeStageLayer;
    container.setPosition(0, WATER_SORT_LAYOUT.tubeContainerOffsetY, 0);
    const ct = container.addComponent(UITransform);
    ct.setContentSize(WATER_SORT_LAYOUT.tubeContainerWidth, WATER_SORT_LAYOUT.tubeContainerHeight);
    this.tubeContainer = container;

    this.gameplayUI = new GameplayUI({
      onUndo: () => { void this.onUndo(); },
      onRestart: () => this.onRestart(),
      onBack: () => this.onBack(),
      onNextLevel: () => { void this.onNextLevel(); },
      onExitToMenu: () => this.onExitToMenu(),
    });
    this.gameplayUI.build(gameplayRoot);
    this.winPanel = this.gameplayUI.getWinPanel();
  }

  // level loading + tube view rebuild

  private loadLevel(level: number): void {
    if (!this.gm) {
      this.gm = new GameManager();
    }

    const requestedLevel = this.clampCampaignLevel(level);
    try {
      this.gm.loadLevel(requestedLevel);
      this.currentLevel = requestedLevel;
    } catch (error) {
      warn(`failed to load level ${requestedLevel}, falling back to level 1`, error);
      this.gm.loadLevel(1);
      this.currentLevel = 1;
    }
    this.rebuildTubeViews();
    this.persistSnapshot();
  }

  private rebuildTubeViews(): void {
    for (const view of this.tubeViews) {
      view.node.destroy();
    }
    this.tubeViews = [];

    if (!this.tubeContainer || !this.gm) return;

    const state = this.gm.getTubes();
    const tubeCount = state.length;
    for (let i = 0; i < tubeCount; i++) {
      const node = new Node(`Tube_${i}`);
      node.parent = this.tubeContainer;
      const view = node.addComponent(TubeView);
      view.init(i);
      this.syncTubeView(view, state[i]);
      this.tubeViews.push(view);
    }

    this.layoutTubes(tubeCount);
    this.input?.init(this.tubeViews);
    this.gameplayUI?.syncHUD({ level: this.currentLevel, moveCount: this.gm!.getMoveCount(), emptyTubes: this.gameplayUI!.countEmptyTubes(this.gm!.getTubes()), canUndo: this.gm!.getHistoryLength() > 0 });
    this.resetTransientSceneState();
  }

  private layoutTubes(tubeCount: number): void {
    if (!this.tubeContainer) return;
    const step = WATER_SORT_LAYOUT.tubeWidth + WATER_SORT_LAYOUT.tubeGap;
    const totalWidth = tubeCount * step;
    const startX = -totalWidth / 2 + step / 2;
    for (let i = 0; i < this.tubeViews.length; i++) {
      this.tubeViews[i].node.setPosition(startX + i * step, 0, 0);
    }
    if (totalWidth > WATER_SORT_LAYOUT.tubeLayoutMaxWidth) {
      const s = WATER_SORT_LAYOUT.tubeLayoutMaxWidth / totalWidth;
      this.tubeContainer.setScale(s, s, 1);
    } else {
      this.tubeContainer.setScale(1, 1, 1);
    }
  }

  private syncView(): void {
    if (!this.gm) return;
    const tubes = this.gm.getTubes();
    for (let i = 0; i < this.tubeViews.length; i++) {
      this.syncTubeView(this.tubeViews[i], tubes[i]);
    }
    this.gameplayUI?.syncHUD({ level: this.currentLevel, moveCount: this.gm!.getMoveCount(), emptyTubes: this.gameplayUI!.countEmptyTubes(this.gm!.getTubes()), canUndo: this.gm!.getHistoryLength() > 0 });
  }

  // input flow

  private async handleTap(): Promise<void> {
    if (!this.input || !this.gm || !this.anim) return;
    if (this.sceneBusy) return;

    let iterations = 0;
    const maxIterations = this.tubeViews.length + 5;
    while (this.input.getState() === 'SELECTED' && iterations < maxIterations) {
      ++iterations;
      const target = this.input.consumePourTarget();
      if (target === null) break;

      const fromIndex = this.input.getSelectedIndex();
      if (fromIndex === null) {
        this.input.clearSelection();
        break;
      }

      let restoreSelection = false;
      this.input.setAnimating(true);
      this.sceneBusy = true;

      try {
        this.gm.select(fromIndex);
        const attempt = this.gm.attemptPourTo(target);
        const record = attempt.record;

        if (record === null) {
          restoreSelection = true;
          await this.anim.playInvalidPourFeedback(
            this.tubeViews[target].node,
            this.gameplayUI!.mapInvalidPourReason(attempt.reason),
          );
          continue;
        }

        await this.anim.playPour(
          this.tubeViews[fromIndex].node,
          this.tubeViews[target].node,
          record.count,
        );

        this.syncTubeView(this.tubeViews[target], this.gm.getTubes()[target]);
        if (this.tubeViews[target].isComplete()) {
          await this.anim.playCompletion(
            this.tubeViews[target].node,
            this.tubeViews[target],
          );
        }

        this.syncTubeView(this.tubeViews[fromIndex], this.gm.getTubes()[fromIndex]);
        this.gameplayUI?.syncHUD({ level: this.currentLevel, moveCount: this.gm!.getMoveCount(), emptyTubes: this.gameplayUI!.countEmptyTubes(this.gm!.getTubes()), canUndo: this.gm!.getHistoryLength() > 0 });
        this.input.clearSelection();

        await this.resolveBoardStateAfterMove();
      } catch (error) {
        warn('handleTap flow failed, recovering input state', error);
        this.syncView();
        restoreSelection = false;
        this.input.clearSelection();
      } finally {
        this.sceneBusy = false;
        if (this.input.getState() === 'ANIMATING') {
          if (restoreSelection && this.input.getSelectedIndex() !== null) {
            this.input.resumeSelection();
          } else {
            this.input.clearSelection();
          }
        }
      }
    }
    if (iterations >= maxIterations) {
      warn('handleTap iteration cap hit — possible state drift, forcing exit');
    }
  }

  private async onUndo(): Promise<void> {
    if (!this.gm || !this.anim || !this.input) return;
    if (this.gm.getHistoryLength() === 0) return;
    if (this.input.getState() === 'ANIMATING' || this.sceneBusy) return;

    this.input.setAnimating(true);
    this.sceneBusy = true;
    this.input.clearSelection();

    try {
      const record = this.gm.undo();
      if (record === null) {
        this.syncView();
        return;
      }

      await this.anim.playPour(
        this.tubeViews[record.to].node,
        this.tubeViews[record.from].node,
        record.count,
      );

      this.tubeViews[record.to].setLocked(false);
      this.commitStableBoardState();
    } catch (error) {
      warn('undo flow failed, resyncing scene state', error);
      this.syncView();
    } finally {
      this.sceneBusy = false;
      this.input?.clearSelection();
    }
  }

  private onRestart(): void {
    if (!this.gm) return;
    if (this.sceneBusy || this.input?.getState() === 'ANIMATING') return;
    this.gm.restart();
    this.commitStableBoardState();
  }

  private onBack(): void {
    if (this.sceneBusy || this.input?.getState() === 'ANIMATING') return;
    if (this.gm?.isWon()) {
      this.markLevelCompleted();
    } else {
      this.persistSnapshot();
    }
    this.showLevelSelect();
  }

  private onExitToMenu(): void {
    if (this.onBackCb) this.onBackCb();
  }

  private onSelectLevel(level: number): void {
    if (level > this.loadUnlockedLevel()) return;
    this.startSelectedLevel(level);
  }

  private startSelectedLevel(level: number): void {
    this.currentLevel = this.clampCampaignLevel(level);
    this.currentScreen = 'playing';
    if (this.levelSelectRoot) this.levelSelectRoot.active = false;
    if (this.gameplayRoot) this.gameplayRoot.active = true;

    if (!this.restoreSavedSession(this.currentLevel)) {
      this.loadLevel(this.currentLevel);
    }
    this.resetTransientSceneState();
    this.gameplayUI?.syncHUD({ level: this.currentLevel, moveCount: this.gm!.getMoveCount(), emptyTubes: this.gameplayUI!.countEmptyTubes(this.gm!.getTubes()), canUndo: this.gm!.getHistoryLength() > 0 });
  }

  private showLevelSelect(): void {
    this.currentScreen = 'select';
    if (this.levelSelectRoot) this.levelSelectRoot.active = true;
    if (this.gameplayRoot) this.gameplayRoot.active = false;
    this.gameplayUI?.hideDeadlockBanner();
    this.input?.clearSelection();
    if (this.winPanel) this.winPanel.active = false;
    this.levelSelectUI?.update(this.currentLevel, this.loadUnlockedLevel());
  }

  private async onNextLevel(): Promise<void> {
    if (!this.anim || !this.winPanel) return;
    if (this.sceneBusy || this.input?.getState() === 'ANIMATING') return;
    this.sceneBusy = true;
    try {
      await this.anim.fadePanel(this.winPanel, false);
      this.winPanel.active = false;
      const next = Math.min(this.currentLevel + 1, CAMPAIGN_LEVEL_COUNT);
      this.startSelectedLevel(next);
    } finally {
      this.sceneBusy = false;
    }
  }

  private syncTubeView(view: TubeView, state: TubeState): void {
    view.setLayers(state);
    view.setLocked(view.isComplete());
  }

  private resetTransientSceneState(): void {
    this.gameplayUI?.hideDeadlockBanner();
    this.input?.clearSelection();
    if (this.winPanel) this.winPanel.active = false;
  }

  private commitStableBoardState(): void {
    this.syncView();
    this.gameplayUI?.hideDeadlockBanner();
    this.input?.clearSelection();
    this.persistSnapshot();
  }

  private async resolveBoardStateAfterMove(): Promise<void> {
    if (!this.gm) return;
    if (this.gm.isWon()) {
      this.markLevelCompleted();
      await new Promise<void>(r => setTimeout(r, 500));
      this.gameplayUI?.showWinPanel(this.currentLevel, this.gm!.getMoveCount(), this.anim!);
      return;
    }

    const deadlocked = this.gm.isDeadlocked();
    this.persistSnapshot();
    if (deadlocked) {
      await this.gameplayUI!.showDeadlockBanner(this.anim!, this.tubeViews.map(v => v.node));
      return;
    }

    this.gameplayUI?.hideDeadlockBanner();
  }

  private markLevelCompleted(): void {
    this.clearSavedSnapshot();
    const unlocked = Math.max(
      this.loadUnlockedLevel(),
      Math.min(this.currentLevel + 1, CAMPAIGN_LEVEL_COUNT),
    );
    this.saveUnlockedLevel(unlocked);
    this.levelSelectUI?.update(this.currentLevel, this.loadUnlockedLevel());
  }

  private persistSessionForTeardown(): void {
    if (!this.gm) return;
    if (this.gm.isWon()) {
      this.markLevelCompleted();
      return;
    }
    this.persistSnapshot();
  }

  private restoreSavedSession(level: number): boolean {
    const snapshot = this.loadSavedSnapshot();
    if (snapshot === null) return false;
    if (!this.gm) {
      this.gm = new GameManager();
    }

    const snapshotLevel = typeof snapshot.level === 'number'
      ? this.clampCampaignLevel(snapshot.level)
      : 1;
    if (snapshotLevel !== level) {
      return false;
    }
    if (!this.isSnapshotCompatibleWithCurrentLevel(snapshot, snapshotLevel)) {
      warn('saved snapshot is incompatible with the current level config, clearing it', {
        level: snapshotLevel,
      });
      this.clearSavedSnapshot();
      return false;
    }

    try {
      const result = this.gm.restoreSnapshot(snapshot);
      this.currentLevel = snapshotLevel;
      this.rebuildTubeViews();
      this.persistSnapshot();

      if (result.degraded) {
        warn('restored snapshot with degraded undo recovery', {
          level: this.currentLevel,
          reason: result.reason,
        });
      }
      return true;
    } catch (error) {
      warn('failed to restore saved snapshot, falling back to a fresh level', error);
      this.clearSavedSnapshot();
      return false;
    }
  }

  private persistSnapshot(): void {
    if (!this.gm) return;

    const snapshot = this.gm.createSnapshot(this.currentLevel);
    try {
      localStorage.setItem(WATER_SORT_STORAGE_KEYS.snapshot, JSON.stringify(snapshot));
    } catch {
      // localStorage can be unavailable in some runtimes.
    }
  }

  private loadSavedSnapshot(): GameSnapshot | null {
    try {
      const raw = localStorage.getItem(WATER_SORT_STORAGE_KEYS.snapshot);
      if (!raw) return null;

      const parsed = JSON.parse(raw) as GameSnapshot;
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Snapshot payload must be an object');
      }

      return parsed;
    } catch (error) {
      warn('saved snapshot is unreadable, clearing it', error);
      this.clearSavedSnapshot();
      return null;
    }
  }

  private clearSavedSnapshot(): void {
    try {
      localStorage.removeItem(WATER_SORT_STORAGE_KEYS.snapshot);
    } catch {
      // ignore
    }
  }

  private saveUnlockedLevel(level: number): void {
    const clamped = this.clampCampaignLevel(level);
    try {
      localStorage.setItem(WATER_SORT_STORAGE_KEYS.progress, clamped.toString());
    } catch {
      // localStorage can be unavailable in some runtimes.
    }
  }

  private loadUnlockedLevel(): number {
    try {
      const raw = localStorage.getItem(WATER_SORT_STORAGE_KEYS.progress);
      const n = raw ? parseInt(raw, 10) : NaN;
      if (Number.isFinite(n)) return this.clampCampaignLevel(n);
    } catch {
      // ignore
    }
    return 1;
  }

  private getOrAddOpacity(node: Node): UIOpacity {
    let opacity = node.getComponent(UIOpacity);
    if (!opacity) opacity = node.addComponent(UIOpacity);
    return opacity;
  }

  private clampCampaignLevel(level: number): number {
    if (!Number.isFinite(level)) return 1;
    return Math.max(1, Math.min(Math.floor(level), CAMPAIGN_LEVEL_COUNT));
  }

  private isSnapshotCompatibleWithCurrentLevel(snapshot: GameSnapshot, level: number): boolean {
    const campaignLevel = getCampaignLevel(level);
    if (campaignLevel === null) return false;
    return areTubesEqual(campaignLevel, snapshot.initialTubes);
  }

}