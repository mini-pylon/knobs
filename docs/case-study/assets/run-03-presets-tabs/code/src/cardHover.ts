// The preview card's rest and hover geometry. The page (App.tsx) and the
// drawer picture (knobs/hover.ts) both read it, so the two cannot drift.

export interface Shadow {
  y: number;
  blur: number;
  alpha: number;
}

export interface CardPose {
  lift: number;
  scale: number;
  shadow: Shadow;
}

export const REST_POSE: CardPose = {
  lift: 0,
  scale: 1,
  shadow: { y: 12, blur: 32, alpha: 0.28 },
};

// The hover shadow drops 0.4 px for every px of blur: 24 px at the default 60.
export function hoverPose(lift: number, scale: number, blur: number): CardPose {
  return { lift, scale, shadow: { y: Math.round(blur * 0.4), blur, alpha: 0.45 } };
}

export function poseTransform(pose: CardPose): string {
  return `translateY(${-pose.lift}px) scale(${pose.scale})`;
}

export function shadowCss({ y, blur, alpha }: Shadow): string {
  return `0 ${y}px ${blur}px rgba(0,0,0,${alpha})`;
}

export function hoverTransition(ms: number): string {
  return `transform ${ms}ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow ${ms}ms ease`;
}
