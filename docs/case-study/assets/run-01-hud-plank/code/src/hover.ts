// The preview card's two poses. The page turns a pose into CSS and the
// drawer's picture draws the same pose, so the two cannot drift.
export interface CardPose {
  lift: number;
  scale: number;
  blur: number;
  drop: number;
  alpha: number;
}

export interface HoverValues {
  lift: number;
  scale: number;
  shadow: number;
  shadowAlpha: number;
}

// The shadow's drop as a share of its blur.
const DROP = 0.4;

export const REST: CardPose = { lift: 0, scale: 1, blur: 32, drop: 12, alpha: 0.28 };

export function hoverPose({ lift, scale, shadow, shadowAlpha }: HoverValues): CardPose {
  return { lift, scale, blur: shadow, drop: shadow * DROP, alpha: shadowAlpha };
}

export function poseStyle(pose: CardPose): { transform: string; boxShadow: string } {
  return {
    transform: `translateY(${-pose.lift}px) scale(${pose.scale})`,
    boxShadow: `0 ${pose.drop}px ${pose.blur}px rgba(0,0,0,${pose.alpha})`,
  };
}
