import { _decorator, Component, Node, Label, UITransform, Vec3, Color, Camera, Graphics, tween, Tween } from 'cc';
const { ccclass } = _decorator;
import { Board, TileData } from '../../game-2048/scripts/Board';
import { Tile } from '../../game-2048/scripts/Tile';
import { InputController, Direction } from '../../game-2048/scripts/InputController';
import { GameScene } from '../../water-sort/scripts/view/GameScene';

type AppState = 'menu' | 'game2048' | 'waterSort';

@ccclass('GameApp')
export class GameApp extends Component {
  private static readonly CELL_SIZE = 110;
  private static readonly GAP = 12;
  private static readonly BOARD_SIZE = 500;
  private static readonly BEST_SCORE_KEY = '2048_best_score';

  private inputCtrl: InputController | null = null;
  private currentState: AppState = 'menu';
  private stateRoot: Node | null = null;

  private board = new Board();
  private tileNodes: Map<number, Node> = new Map();
  private score = 0;
  private bestScore = 0;
  private busy = false;
  private scoreLabel: Label | null = null;
  private bestScoreLabel: Label | null = null;
  private gameOverPanel: Node | null = null;
  private finalScoreLabel: Label | null = null;

  onLoad() {
    const saved = localStorage.getItem(GameApp.BEST_SCORE_KEY);
    this.bestScore = saved ? parseInt(saved, 10) || 0 : 0;

    this.hideLegacySceneUI();

    // Fallback to a runtime-created input component if the scene wiring is missing.
    this.inputCtrl = this.node.getComponent(InputController);
    if (!this.inputCtrl) {
      this.inputCtrl = this.node.addComponent(InputController);
    }
    if (this.inputCtrl) {
      this.inputCtrl.onMove((dir) => this.onMove(dir));
    }

    const cameraNode = this.node.getChildByName('Camera');
    if (cameraNode) {
      const cam = cameraNode.getComponent(Camera);
      if (cam) cam.clearColor = new Color(250, 248, 239, 255);
    }

    this.showMenu();
  }

  private hideLegacySceneUI() {
    const names = ['ScoreLabel', 'BestScoreLabel', 'GridContainer'];
    const root = this.findSceneRoot();
    if (!root) return;
    for (const child of root.children) {
      for (const name of names) {
        const found = child.getChildByName(name);
        if (found) found.active = false;
      }
    }
  }

  private findSceneRoot(): Node | null {
    let cur: Node | null = this.node;
    while (cur && cur.getParent()) cur = cur.getParent();
    return cur;
  }

  // 状态管理

  private clearStateRoot() {
    if (this.stateRoot) {
      Tween.stopAllByTarget(this.stateRoot);
      for (const [, node] of this.tileNodes) {
        Tween.stopAllByTarget(node);
      }
      this.stateRoot.destroy();
    }
    this.stateRoot = new Node('StateRoot');
    this.stateRoot.parent = this.node;
    this.stateRoot.setPosition(0, 0, 0);

    this.tileNodes.clear();
    this.scoreLabel = null;
    this.bestScoreLabel = null;
    this.gameOverPanel = null;
    this.finalScoreLabel = null;
  }

  showMenu() {
    this.currentState = 'menu';
    this.clearStateRoot();
    this.createMenuUI();
  }

  startGame2048() {
    this.currentState = 'game2048';
    this.clearStateRoot();
    this.board.init();
    this.createGridBackground();
    this.createHeader();
    this.createGameOverPanel();
    this.createBackButton();
    this.restart();
  }

  showWaterSort() {
    this.currentState = 'waterSort';
    this.clearStateRoot();
    const scene = this.stateRoot!.addComponent(GameScene);
    scene.setOnBack(() => this.exitWaterSortToMenu());
  }

  // 主菜单 UI

  private createMenuUI() {
    const root = this.stateRoot!;

    // 大标题
    this.addLabel(root, 'MenuTitle', 500, 80, '迷你游戏', 56, new Color(119, 110, 101, 255), true, new Vec3(0, 160, 0), 64);

    // 副标题
    this.addLabel(root, 'MenuSubtitle', 400, 30, '选择一个游戏开始', 18, new Color(143, 132, 122, 255), false, new Vec3(0, 100, 0), 24);

    // 2048 按钮
    const btnW = 200;
    const btnH = 120;
    const btnGap = 30;
    const btn2048 = this.createMenuButton(root, 'Btn2048', btnW, btnH, '2048', '合成数字方块', new Color(237, 194, 46, 255), new Vec3(-btnW / 2 - btnGap / 2, -40, 0));
    btn2048.on(Node.EventType.TOUCH_END, () => this.startGame2048());

    // 杯子倒水按钮（正式进入倒水玩法）
    const btnWater = this.createMenuButton(root, 'BtnWater', btnW, btnH, '杯子倒水', '开始', new Color(77, 182, 172, 255), new Vec3(btnW / 2 + btnGap / 2, -40, 0));
    btnWater.on(Node.EventType.TOUCH_END, () => this.showWaterSort());

    // 底部提示
    this.addLabel(root, 'MenuHint', 400, 25, '点击选择游戏', 14, new Color(167, 160, 151, 255), false, new Vec3(0, -160, 0), 20);
  }

  private createMenuButton(parent: Node, name: string, w: number, h: number, title: string, subtitle: string, bg: Color, pos: Vec3): Node {
    const btn = this.fillRect(parent, name, w, h, bg, pos);
    this.addLabel(btn, 'Title', w, 40, title, 32, Color.WHITE, true, new Vec3(0, 18, 0), 38);
    this.addLabel(btn, 'Sub', w, 22, subtitle, 14, new Color(255, 255, 255, 200), false, new Vec3(0, -20, 0), 18);
    return btn;
  }

  // 返回按钮

  private exitWaterSortToMenu() {
    this.showMenu();
  }

  private exitToMenu() {
    this.showMenu();
  }

  private createBackButton() {
    const root = this.stateRoot!;
    const w = 120;
    const h = 40;
    const btn = this.fillRect(root, 'BackBtn', w, h, new Color(143, 122, 102, 255), new Vec3(-560, 320, 0));
    this.addLabel(btn, 'Label', w, h, '← 主菜单', 16, Color.WHITE, true, new Vec3(0, 0, 0), 20);
    btn.on(Node.EventType.TOUCH_END, () => this.exitToMenu());
  }

  // 2048 游戏逻辑

  restart() {
    this.busy = false;
    this.board.init();
    for (const [, node] of this.tileNodes) {
      Tween.stopAllByTarget(node);
      node.destroy();
    }
    this.tileNodes.clear();
    this.score = 0;
    if (this.scoreLabel) this.scoreLabel.string = '0';
    if (this.gameOverPanel) this.gameOverPanel.active = false;

    this.board.spawnRandomTile();
    this.board.spawnRandomTile();
    this.renderAll();
  }

  onMove(direction: Direction) {
    if (this.currentState !== 'game2048') return;
    if (this.busy) return;
    this.busy = true;

    const result = this.board.move(direction);
    if (!result.moved) {
      this.busy = false;
      return;
    }

    this.score += result.score;
    if (this.scoreLabel) this.scoreLabel.string = this.score.toString();

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem(GameApp.BEST_SCORE_KEY, this.bestScore.toString());
      if (this.bestScoreLabel) this.bestScoreLabel.string = this.bestScore.toString();
    }

    this.renderAll();

    const grid = this.board.getGrid();
    for (const m of result.merged) {
      const td = grid[m.row][m.col];
      if (td) {
        const node = this.tileNodes.get(td.id);
        if (node) {
          tween(node)
            .to(0.08, { scale: new Vec3(1.15, 1.15, 1.15) })
            .to(0.08, { scale: new Vec3(1, 1, 1) })
            .start();
        }
      }
    }

    const newTile = this.board.spawnRandomTile();
    if (newTile) this.renderTile(newTile);

    if (!this.board.canMove()) this.gameOver();

    setTimeout(() => { this.busy = false; }, 200);
  }

  private renderAll() {
    const grid = this.board.getGrid();
    const size = this.board.getSize();
    const aliveIds = new Set<number>();

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const td = grid[r][c];
        if (td) {
          aliveIds.add(td.id);
          this.renderTile(td);
        }
      }
    }

    for (const [id, node] of this.tileNodes) {
      if (!aliveIds.has(id)) {
        Tween.stopAllByTarget(node);
        node.destroy();
        this.tileNodes.delete(id);
      }
    }
  }

  private createTileNode(): Node {
    const S = GameApp.CELL_SIZE;
    const node = new Node('Tile');
    const t = node.addComponent(UITransform);
    t.setContentSize(S, S);

    const g = node.addComponent(Graphics);
    g.fillColor = new Color(238, 228, 218, 255);
    g.roundRect(-S / 2, -S / 2, S, S, 6);
    g.fill();

    const tileComp = node.addComponent(Tile);
    tileComp.graphicsBg = g;

    const labelNode = new Node('Label');
    labelNode.parent = node;
    const lt = labelNode.addComponent(UITransform);
    lt.setContentSize(S, S);
    const label = labelNode.addComponent(Label);
    label.fontSize = 48;
    label.lineHeight = 58;
    label.color = new Color(119, 110, 101, 255);
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;

    tileComp.label = label;
    return node;
  }

  private renderTile(td: TileData) {
    let node = this.tileNodes.get(td.id);
    const isNew = !node;
    if (isNew) {
      if (!this.stateRoot) return;
      node = this.createTileNode();
      this.stateRoot.addChild(node);
      this.tileNodes.set(td.id, node);
    }

    const S = GameApp.CELL_SIZE;
    const G = GameApp.GAP;
    const BS = GameApp.BOARD_SIZE;
    const step = S + G;
    const startX = -(BS / 2 - G - S / 2);
    const startY = BS / 2 - G - S / 2;

    const x = startX + td.col * step;
    const y = startY - td.row * step;

    if (isNew) {
      node.setPosition(new Vec3(x, y, 0));
      node.setScale(new Vec3(0, 0, 0));
      tween(node)
        .to(0.15, { scale: new Vec3(1, 1, 1) })
        .start();
    } else {
      tween(node)
        .to(0.1, { position: new Vec3(x, y, 0) })
        .start();
    }

    const tileComp = node.getComponent(Tile);
    if (tileComp) tileComp.setValue(td.value);
  }

  private createGridBackground() {
    if (!this.stateRoot) return;

    const S = GameApp.CELL_SIZE;
    const G = GameApp.GAP;
    const BS = GameApp.BOARD_SIZE;
    const step = S + G;
    const startX = -(BS / 2 - G - S / 2);
    const startY = BS / 2 - G - S / 2;

    this.fillRect(this.stateRoot, 'GridBg', BS, BS, new Color(187, 173, 160, 255), new Vec3(0, 0, 0));

    const cellBg = new Color(205, 193, 180, 255);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        this.fillRect(
          this.stateRoot,
          `Cell_${r}_${c}`,
          S, S,
          cellBg,
          new Vec3(startX + c * step, startY - r * step, 0)
        );
      }
    }
  }

  private createHeader() {
    if (!this.stateRoot) return;

    const BS = GameApp.BOARD_SIZE;
    const topY = BS / 2 + 60;
    const scoreBg = new Color(187, 173, 160, 255);
    const scoreTitleColor = new Color(238, 228, 218, 255);
    const scoreValueColor = new Color(255, 255, 255, 255);
    const btnBg = new Color(143, 122, 102, 255);

    const titleNode = new Node('GameTitle');
    titleNode.parent = this.stateRoot;
    const titleT = titleNode.addComponent(UITransform);
    titleT.setContentSize(180, 70);
    const titleLabel = titleNode.addComponent(Label);
    titleLabel.string = '2048';
    titleLabel.fontSize = 60;
    titleLabel.lineHeight = 68;
    titleLabel.isBold = true;
    titleLabel.color = new Color(119, 110, 101, 255);
    titleLabel.horizontalAlign = Label.HorizontalAlign.LEFT;
    titleLabel.verticalAlign = Label.VerticalAlign.CENTER;
    titleNode.setPosition(new Vec3(-BS / 2 + 90, topY, 0));

    const boxW = 100;
    const boxH = 62;
    const scoreBoxX = BS / 2 - boxW / 2;
    const bestBoxX = scoreBoxX - boxW - 8;

    const scoreBox = this.createScoreBox('ScoreBox', boxW, boxH, '分数', '0', scoreBg, scoreTitleColor, scoreValueColor);
    scoreBox.parent = this.stateRoot;
    scoreBox.setPosition(new Vec3(scoreBoxX, topY, 0));
    this.scoreLabel = scoreBox.getChildByName('Value')?.getComponent(Label) ?? null;

    const bestBox = this.createScoreBox('BestBox', boxW, boxH, '最高分', this.bestScore.toString(), scoreBg, scoreTitleColor, scoreValueColor);
    bestBox.parent = this.stateRoot;
    bestBox.setPosition(new Vec3(bestBoxX, topY, 0));
    this.bestScoreLabel = bestBox.getChildByName('Value')?.getComponent(Label) ?? null;

    const btnW = 120;
    const btnH = 42;
    // 放在棋盘外右上角，远离棋盘。Canvas 设计分辨率 1280×720，stateRoot 中心 (0,0)
    // 棋盘右边缘 x=250，按钮左边缘放到 x=320（留 70px 间隙），中心 x=380
    const newGameBtn = this.fillRect(this.stateRoot, 'NewGameBtn', btnW, btnH, new Color(99, 173, 91, 255), new Vec3(380, BS / 2 - btnH / 2, 0));
    this.addLabel(newGameBtn, 'Label', btnW, btnH, '新游戏', 18, Color.WHITE, true, new Vec3(0, 0, 0), 22);
    newGameBtn.on(Node.EventType.TOUCH_END, () => this.restart());

    const hintY = -(BS / 2 + 40);
    this.addLabel(this.stateRoot, 'Hint', 440, 28, '方向键 / WASD 移动方块，相同数字合并', 14, new Color(143, 132, 122, 255), false, new Vec3(0, hintY, 0), 20);
  }

  private createScoreBox(name: string, w: number, h: number, title: string, value: string, bg: Color, titleColor: Color, valueColor: Color): Node {
    const box = new Node(name);
    const t = box.addComponent(UITransform);
    t.setContentSize(w, h);
    const g = box.addComponent(Graphics);
    g.fillColor = bg;
    g.roundRect(-w / 2, -h / 2, w, h, 4);
    g.fill();

    this.addLabel(box, 'Title', w, 16, title, 12, titleColor, false, new Vec3(0, 15, 0), 14);
    this.addLabel(box, 'Value', w, 30, value, 26, valueColor, true, new Vec3(0, -12, 0), 28);
    return box;
  }

  private createGameOverPanel() {
    if (!this.stateRoot) return;

    const BS = GameApp.BOARD_SIZE;
    const panel = new Node('GameOverPanel');
    panel.parent = this.stateRoot;
    const panelT = panel.addComponent(UITransform);
    panelT.setContentSize(BS, BS);

    const mask = new Node('Mask');
    mask.parent = panel;
    const mt = mask.addComponent(UITransform);
    mt.setContentSize(BS, BS);
    const mg = mask.addComponent(Graphics);
    mg.fillColor = new Color(238, 228, 218, 210);
    mg.roundRect(-BS / 2, -BS / 2, BS, BS, 6);
    mg.fill();

    this.addLabel(panel, 'Title', 400, 60, '游戏结束！', 52, new Color(119, 110, 101, 255), true, new Vec3(0, 55, 0), 60);
    this.finalScoreLabel = this.addLabel(panel, 'FinalScore', 400, 40, '最终分数：0', 26, new Color(119, 110, 101, 255), false, new Vec3(0, -5, 0), 32);

    const btnW = 170;
    const btnH = 52;
    const btn = this.fillRect(panel, 'RestartBtn', btnW, btnH, new Color(143, 122, 102, 255), new Vec3(0, -85, 0));
    this.addLabel(btn, 'Label', btnW, btnH, '再来一局', 24, Color.WHITE, true, new Vec3(0, 0, 0), 30);
    btn.on(Node.EventType.TOUCH_END, () => this.restart());

    const exitBtn = this.fillRect(panel, 'ExitToMenuBtn', btnW, btnH, new Color(187, 173, 160, 255), new Vec3(0, -150, 0));
    this.addLabel(exitBtn, 'Label', btnW, btnH, '返回主菜单', 22, new Color(119, 110, 101, 255), true, new Vec3(0, 0, 0), 28);
    exitBtn.on(Node.EventType.TOUCH_END, () => this.exitToMenu());

    panel.active = false;
    this.gameOverPanel = panel;
  }

  private gameOver() {
    if (this.finalScoreLabel) this.finalScoreLabel.string = `最终分数：${this.score}`;
    if (this.gameOverPanel && this.stateRoot) {
      this.gameOverPanel.active = true;
      this.gameOverPanel.setSiblingIndex(this.stateRoot.children.length - 1);
    }
  }

  // 通用 UI 工具

  private fillRect(parent: Node, name: string, w: number, h: number, color: Color, pos?: Vec3): Node {
    const node = new Node(name);
    node.parent = parent;
    const t = node.addComponent(UITransform);
    t.setContentSize(w, h);
    const g = node.addComponent(Graphics);
    g.fillColor = color;
    g.roundRect(-w / 2, -h / 2, w, h, 4);
    g.fill();
    if (pos) node.setPosition(pos);
    return node;
  }

  private addLabel(parent: Node, name: string, w: number, h: number, text: string, fontSize: number, color: Color, bold: boolean, pos: Vec3, lineHeight?: number): Label {
    const node = new Node(name);
    node.parent = parent;
    const t = node.addComponent(UITransform);
    t.setContentSize(w, h);
    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = lineHeight ?? fontSize + 8;
    label.isBold = bold;
    label.color = color;
    label.horizontalAlign = Label.HorizontalAlign.CENTER;
    label.verticalAlign = Label.VerticalAlign.CENTER;
    node.setPosition(pos);
    return label;
  }
}
