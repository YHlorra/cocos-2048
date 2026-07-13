import { resources, SpriteFrame, type Asset } from 'cc';
import { WATER_SORT_ASSET_PATHS } from './WaterSortConstants';
import { warn } from '../log';

export class WaterSortAssets {
  private static cache: Map<string, SpriteFrame | null> = new Map();

  static async loadAll(): Promise<void> {
    await Promise.all([
      WaterSortAssets.loadDeskBackground(),
      WaterSortAssets.loadDeskProps(),
      WaterSortAssets.loadArchiveCard(),
    ]);
  }

  static async loadDeskBackground(): Promise<SpriteFrame | null> {
    return WaterSortAssets.loadSpriteFrame(
      WATER_SORT_ASSET_PATHS.deskBackground,
      'desk background',
    );
  }

  static async loadDeskProps(): Promise<SpriteFrame | null> {
    return WaterSortAssets.loadSpriteFrame(
      WATER_SORT_ASSET_PATHS.deskProps,
      'desk props',
    );
  }

  static async loadArchiveCard(): Promise<SpriteFrame | null> {
    return WaterSortAssets.loadSpriteFrame(
      WATER_SORT_ASSET_PATHS.archiveCard,
      'archive card',
    );
  }

  static getCached(path: string): SpriteFrame | null {
    const cached = WaterSortAssets.cache.get(path);
    return cached === undefined ? null : cached;
  }

  private static async loadSpriteFrame(path: string, label: string): Promise<SpriteFrame | null> {
    if (WaterSortAssets.cache.has(path)) {
      return WaterSortAssets.cache.get(path) ?? null;
    }

    try {
      const asset = await new Promise<Asset | null>((resolve, reject) => {
        resources.load(path, (err, loaded) => {
          if (err) {
            reject(err);
            return;
          }
          resolve(loaded as Asset | null);
        });
      });
      const frame = asset instanceof SpriteFrame ? asset : null;
      if (frame === null) {
        warn(`asset ${label} missing, fallback to code-drawn`);
      }
      WaterSortAssets.cache.set(path, frame);
      return frame;
    } catch (error) {
      warn(`asset ${label} missing, fallback to code-drawn`, error);
      WaterSortAssets.cache.set(path, null);
      return null;
    }
  }
}