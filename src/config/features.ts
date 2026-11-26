/**
 * Global Feature Flags for Thabat (ثبات)
 *
 * Single point of control for optional app capabilities.
 */

/**
 * Controls whether high-resolution scanned Mushaf page image mode («صورة المصحف») is enabled.
 * When false, the feature is cleanly hidden from toolbar, More menu, download settings, and UI.
 * Default: true
 */
export const ENABLE_SCANNED_IMAGE_MODE: boolean = false;

/**
 * Controls whether verse audio recitation streaming is enabled.
 * When false, audio recitation controls and player bar are cleanly hidden.
 * Default: true
 */
export const ENABLE_VERSE_AUDIO: boolean = true;
