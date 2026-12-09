export type WalkStage =
  | 'entrance'
  | 'aisle'
  | 'floating'
  | 'openBook'
  | 'scan'
  | 'home'

export function stageFromProgress(p: number): WalkStage {
  if (p < 0.12) return 'entrance'
  if (p < 0.35) return 'aisle'
  if (p < 0.52) return 'floating'
  if (p < 0.68) return 'openBook'
  if (p < 0.84) return 'scan'
  return 'home'
}
