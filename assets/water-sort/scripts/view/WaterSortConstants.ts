import { Color, Vec2, Size } from 'cc';

export const WATER_SORT_LAYOUT = {
  tubeWidth: 60,
  tubeGap: 18,
  tubeLayoutMaxWidth: 820,
  tubeContainerWidth: 900,
  tubeContainerHeight: 280,
  tubeContainerOffsetY: -20,
  levelButtonWidth: 120,
  levelButtonHeight: 70,
  levelButtonGapX: 20,
  levelButtonGapY: 18,
  levelButtonColumns: 5,
} as const;

export const WATER_SORT_STORAGE_KEYS = {
  progress: 'water_sort_level',
  snapshot: 'water_sort_snapshot',
} as const;

export const TUBE_VIEW_STYLE = {
  width: WATER_SORT_LAYOUT.tubeWidth,
  height: 200,
  layerHeight: 50,
  bodyCornerRadius: 6,
  layerCornerRadius: 4,
  layerFillCornerRadius: 3,
  layerInsetX: 4,
  layerInsetY: 2,
  strokeWidth: 2,
  highlightPadding: 8,
} as const;

export const WATER_SORT_ANIMATION = {
  deselectPop: 0.1,
  pour: 0.35,
  pourStagger: 0.06,
  panelFadeIn: 0.25,
  invalidShake: 0.3,
  invalidBump: 0.18,
  deadlockStagger: 0.03,
  selectLiftOffsetY: 8,
  selectScalePeak: 1.08,
  selectScaleSettle: 1.05,
  selectRisePhase: 0.1,
  selectSettlePhase: 0.05,
  pourSourceScaleY: 0.8,
  pourTargetScaleY: 1.05,
  completionPause: 0.1,
  completionScalePeak: 1.12,
  completionRisePhase: 0.2,
  completionSettlePhase: 0.1,
  panelFadeOut: 0.15,
  panelHiddenScale: 0.85,
  invalidFullScaleX: 1.07,
  invalidFullScaleY: 0.92,
  invalidFullSettleScaleX: 0.98,
  invalidFullSettleScaleY: 1.02,
  lockedShakeAmplitude: 8,
  invalidShakeAmplitude: 10,
  deadlockShakeAmplitude: 12,
  deadlockShakeExtraDuration: 0.04,
  // ponytail: lift + stream + drop + settle = 0.32 < WATER_SORT_ANIMATION.pour (0.35) known upper bound
  pourLiftDuration: 0.08,
  pourStreamDuration: 0.07,
  pourDropDuration: 0.08,
  pourSettleDuration: 0.09,
  pourSelectionLiftOffsetY: 6,
  pourSelectionTiltDegrees: 8,
} as const;

export const WATER_SORT_DESK_LAB = {
  // ---------- 主色 ----------
  deskWood: new Color(214, 184, 142, 255),
  deskWoodDeep: new Color(166, 130, 86, 255),
  paperCream: new Color(244, 234, 214, 255),
  paperShadow: new Color(220, 204, 178, 255),
  inkPrimary: new Color(70, 56, 44, 255),
  inkSecondary: new Color(120, 96, 76, 255),
  brassAccent: new Color(184, 144, 72, 255),
  glassFill: new Color(220, 224, 222, 50),
  glassStroke: new Color(160, 156, 148, 180),
  glassHighlight: new Color(255, 255, 255, 110),
  glassBaseFill: new Color(180, 158, 122, 255),
  glassBaseStroke: new Color(120, 96, 64, 255),
  lockedStroke: new Color(80, 132, 80, 255),
  selectionFill: new Color(255, 240, 200, 90),
  selectionStroke: new Color(196, 156, 80, 220),
  warnColor: new Color(196, 116, 60, 235),
  warnInk: new Color(255, 246, 232, 255),
  dimOverlay: new Color(40, 28, 16, 80),

  // ---------- 卡片尺寸 ----------
  hudCardSize: new Size(960, 60),
  hudCardCornerRadius: 10,
  archiveCardSize: new Size(520, 360),
  archiveCardCornerRadius: 14,
  recordCardSize: new Size(420, 64),
  recordCardCornerRadius: 10,
  deadlockBannerSize: new Size(440, 64),

  // ---------- 字号 ----------
  titleFontSize: 40,
  subtitleFontSize: 18,
  hudLabelFontSize: 18,
  hudValueFontSize: 24,
  archiveTitleFontSize: 38,
  archiveSubtitleFontSize: 18,
  tubeLabelFontSize: 12,
  deadlockFontSize: 18,

  // ---------- 间距 / 位置 ----------
  hudTopY: 320,
  hudBottomY: -340,
  hudSideMargin: 32,
  archiveEnterScale: 0.92,
  archiveVisibleY: 0,
  foregroundCornerOffset: new Vec2(420, 220),
  foregroundCornerSize: new Size(220, 200),
  backdropDarkenOpacity: 64,
  deadlockHiddenY: 400,
  deadlockVisibleY: 230,
  deadlockSlideIn: 0.28,

  // ---------- 试管器皿参数 ----------
  tubeBaseHeight: 12,
  tubeBaseInsetX: 2,
  tubeHighlightWidth: 4,
  tubeHighlightOffsetX: -14,
  tubeHighlightHeightRatio: 0.62,
  tubeStrokeWidth: 2,
  tubeLabelOffsetY: -8,
  tubeHighlightPadding: 8,

  // ---------- 归档盖章 ----------
  completionFlashDuration: 0.18,
  completionFlashColor: new Color(255, 230, 160, 220),
  completionStrokeBoostWidth: 4,
} as const;

Object.freeze(WATER_SORT_DESK_LAB);

export const WATER_SORT_ASSET_PATHS = {
  deskBackground: 'water-sort/bg/desk/spriteFrame',
  deskProps: 'water-sort/props/desk/spriteFrame',
  archiveCard: 'water-sort/cards/archive/spriteFrame',
} as const;
