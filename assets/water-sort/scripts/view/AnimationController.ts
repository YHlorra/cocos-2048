import { _decorator, Component, Node, Vec3, tween, UIOpacity } from 'cc';
import type { TweenEasing } from 'cc';
const { ccclass } = _decorator;
import { WATER_SORT_ANIMATION } from './WaterSortConstants';
import type { TubeView } from './TubeView';

export type InvalidFeedbackKind = 'color_mismatch' | 'target_full' | 'locked';

/**
 * Promise-wrapped tween helpers for the Water Sort puzzle.
 *
 * All animations resolve a Promise when the final step completes so callers
 * can `await` chained motion (e.g. wait for a pour to settle before playing
 * the completion celebration). Timing constants mirror the animation-system
 * spec — change them in one place and every consumer picks up the new value.
 */
@ccclass('AnimationController')
export class AnimationController extends Component {
  // helpers

  /**
   * Run one or more tween steps on a single node; resolve when the final
   * step completes.
   */
  private tweenAsync(
    node: Node,
    steps: Array<{ duration: number; target: Record<string, unknown>; easing?: TweenEasing }>,
  ): Promise<void> {
    return new Promise<void>(resolve => {
      let chain = tween(node);
      steps.forEach((step, i) => {
        const opts: Record<string, unknown> = { easing: step.easing ?? 'linear' };
        if (i === steps.length - 1) opts.onComplete = () => resolve();
        chain = chain.to(step.duration, step.target, opts);
      });
      chain.start();
    });
  }

  private sleep(seconds: number): Promise<void> {
    return new Promise<void>(resolve => setTimeout(resolve, seconds * 1000));
  }

  private buildHorizontalShakeSteps(
    origin: Vec3,
    amplitude: number,
    oscillations: number,
    duration: number,
  ): Array<{ duration: number; target: Record<string, unknown>; easing?: TweenEasing }> {
    const stepDuration = duration / (oscillations * 2 + 1);
    const steps: Array<{ duration: number; target: Record<string, unknown>; easing?: TweenEasing }> = [];

    for (let i = 0; i < oscillations * 2; i++) {
      const direction = i % 2 === 0 ? 1 : -1;
      const cycle = Math.floor(i / 2);
      const damp = 1 - cycle * 0.18;
      steps.push({
        duration: stepDuration,
        target: {
          position: new Vec3(origin.x + amplitude * damp * direction, origin.y, origin.z),
        },
        easing: 'quadInOut',
      });
    }

    steps.push({
      duration: stepDuration,
      target: { position: new Vec3(origin.x, origin.y, origin.z) },
      easing: 'quadOut',
    });

    return steps;
  }

  private async playHorizontalShake(
    node: Node,
    amplitude: number,
    oscillations: number,
    duration: number,
  ): Promise<void> {
    const origin = node.getPosition();
    await this.tweenAsync(
      node,
      this.buildHorizontalShakeSteps(origin, amplitude, oscillations, duration),
    );
  }

  // tube selection

  /** Selection pop: scale 1.0→1.08→1.05 + lift y by -8 over 0.15s. */
  async playSelectPop(node: Node): Promise<void> {
    const orig = node.getPosition();
    const lifted = new Vec3(orig.x, orig.y - WATER_SORT_ANIMATION.selectLiftOffsetY, orig.z);
    const scaleUp = new Vec3(
      WATER_SORT_ANIMATION.selectScalePeak,
      WATER_SORT_ANIMATION.selectScalePeak,
      WATER_SORT_ANIMATION.selectScalePeak,
    );
    const scaleMid = new Vec3(
      WATER_SORT_ANIMATION.selectScaleSettle,
      WATER_SORT_ANIMATION.selectScaleSettle,
      WATER_SORT_ANIMATION.selectScaleSettle,
    );

    await this.tweenAsync(node, [
      { duration: WATER_SORT_ANIMATION.selectRisePhase, target: { scale: scaleUp, position: lifted }, easing: 'quadOut' },
      { duration: WATER_SORT_ANIMATION.selectSettlePhase, target: { scale: scaleMid, position: orig }, easing: 'quadOut' },
    ]);
  }

  /** Deselect: scale back to 1.0, y back to original. */
  async playDeselect(node: Node): Promise<void> {
    const orig = node.getPosition();
    await this.tweenAsync(node, [
      {
        duration: WATER_SORT_ANIMATION.deselectPop,
        target: { scale: new Vec3(1, 1, 1), position: orig },
        easing: 'quadInOut',
      },
    ]);
  }

  // pour

  /**
   * Visual pour, 4-stage sequence:
   *   lift  → source lifts + tilts (so it reads as "about to pour")
   *   stream → source settles at the tilt while destination receives scale grow
   *   drop  → source returns toward origin, destination peaks
   *   settle → both recover to identity
   *
   * Each stage has a dedicated duration in `WATER_SORT_ANIMATION` so the
   * whole motion stays inside the original `pour` budget.
   */
  async playPour(srcNode: Node, dstNode: Node, count: number): Promise<void> {
    const lift = WATER_SORT_ANIMATION.pourLiftDuration;
    const stream = WATER_SORT_ANIMATION.pourStreamDuration;
    const drop = WATER_SORT_ANIMATION.pourDropDuration;
    const settle = WATER_SORT_ANIMATION.pourSettleDuration;
    const stagger = WATER_SORT_ANIMATION.pourStagger;

    const srcOrigin = srcNode.getPosition();
    const srcScaleOrigin = srcNode.getScale();
    const srcTilt = WATER_SORT_ANIMATION.pourSelectionTiltDegrees;
    const liftOffsetY = WATER_SORT_ANIMATION.pourSelectionLiftOffsetY;
    const streamTargetScale = new Vec3(
      srcScaleOrigin.x * WATER_SORT_ANIMATION.pourSourceScaleY,
      srcScaleOrigin.y * WATER_SORT_ANIMATION.pourSourceScaleY,
      srcScaleOrigin.z,
    );
    const liftPosition = new Vec3(srcOrigin.x, srcOrigin.y + liftOffsetY, srcOrigin.z);
    const dropPosition = new Vec3(srcOrigin.x, srcOrigin.y + liftOffsetY * 0.5, srcOrigin.z);
    const tiltRad = (srcTilt * Math.PI) / 180;

    const dstOrigin = dstNode.getPosition();
    const dstScaleOrigin = dstNode.getScale();
    const dstPeakScale = new Vec3(
      dstScaleOrigin.x * WATER_SORT_ANIMATION.pourTargetScaleY,
      dstScaleOrigin.y * WATER_SORT_ANIMATION.pourTargetScaleY,
      dstScaleOrigin.z,
    );
    const dstSettleScale = new Vec3(
      dstScaleOrigin.x * 0.99,
      dstScaleOrigin.y * 0.99,
      dstScaleOrigin.z,
    );

    const perLayer = async (index: number): Promise<void> => {
      const delay = index * stagger;
      if (delay > 0) await this.sleep(delay);

      // source: lift (tilt + raise + shrink) → stream (hold tilt) → drop → settle
      await this.tweenAsync(srcNode, [
        { duration: lift, target: { position: liftPosition, scale: streamTargetScale, angle: tiltRad }, easing: 'quadOut' },
        { duration: stream, target: { position: dropPosition, angle: 0 }, easing: 'quadInOut' },
        { duration: drop, target: { position: srcOrigin, scale: srcScaleOrigin }, easing: 'quadIn' },
        { duration: settle, target: { angle: 0 }, easing: 'quadOut' },
      ]);

      // destination: receives each layer with grow → settle, lead by half beat
      await this.tweenAsync(dstNode, [
        { duration: lift, target: { scale: dstPeakScale }, easing: 'quadOut' },
        { duration: stream + drop, target: { scale: dstSettleScale }, easing: 'quadInOut' },
        { duration: settle, target: { scale: dstScaleOrigin }, easing: 'quadOut' },
      ]);
    };

    const promises: Promise<void>[] = [];
    for (let i = 0; i < count; i++) {
      promises.push(perLayer(i));
    }
    await Promise.all(promises);
  }

  // completion

  /**
   * Completion celebration: pause → scale 1→1.12 → 1.0. Tube stays visible
   * and in place — no float, no fade-out. Caller is responsible for setting
   * the sustained soft-glow look after this resolves.
   *
   * If `view` is supplied, the glass shell flashes a one-shot bright stroke
   * ("归档盖章" cue) and then recovers to its locked stroke.
   */
  async playCompletion(node: Node, view?: TubeView): Promise<void> {
    await this.sleep(WATER_SORT_ANIMATION.completionPause);
    await this.tweenAsync(node, [
      {
        duration: WATER_SORT_ANIMATION.completionRisePhase,
        target: {
          scale: new Vec3(
            WATER_SORT_ANIMATION.completionScalePeak,
            WATER_SORT_ANIMATION.completionScalePeak,
            WATER_SORT_ANIMATION.completionScalePeak,
          ),
        },
        easing: 'quadOut',
      },
      {
        duration: WATER_SORT_ANIMATION.completionSettlePhase,
        target: { scale: new Vec3(1.0, 1.0, 1.0) },
        easing: 'quadIn',
      },
    ]);

    if (view) {
      view.flashCompletion();
      await this.sleep(0.05);
      view.setLocked(true);
    }
  }

  // panels

  /**
   * Fade + scale a panel in (inside=true) or out (inside=false). UIOpacity
   * is added lazily — safe to call on nodes that don't have one yet.
   * The opacity tween runs on the UIOpacity component; the scale tween runs
   * on the panel node itself.
   */
  async fadePanel(panel: Node, inside: boolean): Promise<void> {
    let opacityComp = panel.getComponent(UIOpacity);
    if (!opacityComp) opacityComp = panel.addComponent(UIOpacity);

    const opacityTween = (from: number, to: number, dur: number, easing: TweenEasing): Promise<void> =>
      new Promise<void>(resolve => {
        opacityComp!.opacity = from;
        tween(opacityComp!)
          .to(dur, { opacity: to }, { easing, onComplete: () => resolve() })
          .start();
      });

    if (inside) {
      opacityComp.opacity = 0;
      panel.setScale(
        new Vec3(
          WATER_SORT_ANIMATION.panelHiddenScale,
          WATER_SORT_ANIMATION.panelHiddenScale,
          WATER_SORT_ANIMATION.panelHiddenScale,
        ),
      );
      await Promise.all([
        opacityTween(0, 255, WATER_SORT_ANIMATION.panelFadeIn, 'quadOut'),
        this.tweenAsync(panel, [
          { duration: WATER_SORT_ANIMATION.panelFadeIn, target: { scale: new Vec3(1.0, 1.0, 1.0) }, easing: 'quadOut' },
        ]),
      ]);
    } else {
      await Promise.all([
        opacityTween(opacityComp.opacity, 0, WATER_SORT_ANIMATION.panelFadeOut, 'quadIn'),
        this.tweenAsync(panel, [
          {
            duration: WATER_SORT_ANIMATION.panelFadeOut,
            target: {
              scale: new Vec3(
                WATER_SORT_ANIMATION.panelHiddenScale,
                WATER_SORT_ANIMATION.panelHiddenScale,
                WATER_SORT_ANIMATION.panelHiddenScale,
              ),
            },
            easing: 'quadIn',
          },
        ]),
      ]);
    }
  }

  // feedback

  async playInvalidPourFeedback(node: Node, kind: InvalidFeedbackKind): Promise<void> {
    if (kind === 'target_full') {
      const origin = node.getScale();
      const squash = new Vec3(
        origin.x * WATER_SORT_ANIMATION.invalidFullScaleX,
        origin.y * WATER_SORT_ANIMATION.invalidFullScaleY,
        origin.z,
      );
      const settle = new Vec3(
        origin.x * WATER_SORT_ANIMATION.invalidFullSettleScaleX,
        origin.y * WATER_SORT_ANIMATION.invalidFullSettleScaleY,
        origin.z,
      );
      await this.tweenAsync(node, [
        {
          duration: WATER_SORT_ANIMATION.invalidBump * 0.45,
          target: { scale: squash },
          easing: 'quadOut',
        },
        {
          duration: WATER_SORT_ANIMATION.invalidBump * 0.25,
          target: { scale: settle },
          easing: 'quadInOut',
        },
        {
          duration: WATER_SORT_ANIMATION.invalidBump * 0.30,
          target: { scale: new Vec3(origin.x, origin.y, origin.z) },
          easing: 'quadOut',
        },
      ]);
      return;
    }

    const amplitude = kind === 'locked'
      ? WATER_SORT_ANIMATION.lockedShakeAmplitude
      : WATER_SORT_ANIMATION.invalidShakeAmplitude;
    await this.playHorizontalShake(
      node,
      amplitude,
      3,
      WATER_SORT_ANIMATION.invalidShake,
    );
  }

  async playDeadlockFeedback(nodes: Node[]): Promise<void> {
    const promises = nodes.map((node, index) => (async () => {
      if (!node?.isValid) return;
      if (index > 0) {
        await this.sleep(index * WATER_SORT_ANIMATION.deadlockStagger);
      }
      await this.playHorizontalShake(
        node,
        WATER_SORT_ANIMATION.deadlockShakeAmplitude,
        3,
        WATER_SORT_ANIMATION.invalidShake + WATER_SORT_ANIMATION.deadlockShakeExtraDuration,
      );
    })());

    await Promise.all(promises);
  }
}
