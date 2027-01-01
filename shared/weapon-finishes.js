// Party-wide quest milestones keep finishes deterministic for every observer.
export const FINISHES=['Factory sand','Pine shadow','Harbor concrete','Cold iron'];
export const finishTier=(stage=0,forged=false)=>forged?3:stage>=8?2:stage>=4?1:0;
