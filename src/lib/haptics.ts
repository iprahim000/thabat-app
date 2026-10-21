// Standard Web Vibration API haptic feedback utilities for Smart Misbaha

const STORAGE_KEY_HAPTIC = 'thabat_haptic_feedback_enabled_v1';

export function isHapticSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function getHapticEnabled(): boolean {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_HAPTIC);
    if (saved !== null) {
      return saved === 'true';
    }
  } catch {
    // ignore
  }
  return true; // Enabled by default
}

export function setHapticEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY_HAPTIC, String(enabled));
  } catch {
    // ignore
  }
}

/**
 * Triggers subtle vibration for a normal tasbeeh tap
 */
export function triggerHapticTap(): void {
  if (!getHapticEnabled() || !isHapticSupported()) return;
  try {
    navigator.vibrate(18);
  } catch {
    // ignore errors in unsupported webviews
  }
}

/**
 * Triggers a distinct vibration pattern when reaching milestone counts (e.g., 33, 100, or target)
 * Distinct double-pulse or rhythmic buzz so user knows without looking at the screen
 */
export function triggerHapticMilestone(isTargetReached: boolean = false): void {
  if (!getHapticEnabled() || !isHapticSupported()) return;
  try {
    if (isTargetReached) {
      // Celebratory triple pulse pattern for completing entire target
      navigator.vibrate([60, 50, 70, 50, 120]);
    } else {
      // Distinct double pulse for intermediate milestones (33, 100, etc.)
      navigator.vibrate([45, 60, 70]);
    }
  } catch {
    // ignore
  }
}

export function triggerSuccessHaptic(): void {
  if (!getHapticEnabled() || !isHapticSupported()) return;
  try {
    navigator.vibrate([40, 50, 80]);
  } catch {
    // ignore
  }
}

export function triggerSelectionHaptic(): void {
  if (!getHapticEnabled() || !isHapticSupported()) return;
  try {
    navigator.vibrate(15);
  } catch {
    // ignore
  }
}
