// The preview card's hover maths. The page styles the card with it and the
// drawer's picture draws from it, so the two cannot drift apart.

export interface HoverFeel {
  /** How far the card rises on hover, in px. */
  lift: number;
  /** How much the card grows on hover. */
  scale: number;
  /** Blur of the hover shadow, in px. */
  shadow: number;
}

export interface CardPose {
  lift: number;
  scale: number;
  shadowY: number;
  shadowBlur: number;
  shadowAlpha: number;
}

const REST: CardPose = { lift: 0, scale: 1, shadowY: 12, shadowBlur: 32, shadowAlpha: 0.28 };

// The hover shadow drops 0.4 px for each px of blur: 24 px at a blur of 60.
const SHADOW_DROP = 0.4;
const HOVER_SHADOW_ALPHA = 0.45;

export function cardPose(hovered: boolean, feel: HoverFeel): CardPose {
  if (!hovered) return REST;
  return {
    lift: feel.lift,
    scale: feel.scale,
    shadowY: feel.shadow * SHADOW_DROP,
    shadowBlur: feel.shadow,
    shadowAlpha: HOVER_SHADOW_ALPHA,
  };
}

export function cardStyle(pose: CardPose): { transform: string; boxShadow: string } {
  return {
    transform: `translateY(${-pose.lift}px) scale(${pose.scale})`,
    boxShadow: `0 ${pose.shadowY}px ${pose.shadowBlur}px rgba(0,0,0,${pose.shadowAlpha})`,
  };
}
