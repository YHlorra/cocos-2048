import { _decorator, Component, Node, director } from 'cc';
const { ccclass } = _decorator;
import { GameScene } from './view/GameScene';
import { warn } from './log';

/**
 * Legacy/debug entry point mounted by `water-sort.scene`.
 *
 * The formal game entry lives in `assets/common/scripts/GameApp.ts`.
 * This component remains as a standalone bridge so the dedicated scene can
 * still preview the game and return to the shared main menu scene.
 */
@ccclass('WaterSortApp')
export class WaterSortApp extends Component {
  private static readonly MAIN_MENU_SCENE = 'scene';

  start(): void {
    this.node.getChildByName('StateRoot')?.destroy();
    const stateRoot = new Node('StateRoot');
    stateRoot.parent = this.node;
    const gameScene = stateRoot.addComponent(GameScene);
    gameScene.setOnBack(() => this.backToMenu());
  }

  private backToMenu(): void {
    director.loadScene(WaterSortApp.MAIN_MENU_SCENE, (error) => {
      if (error) {
        warn('failed to load main menu scene', error);
      }
    });
  }
}
