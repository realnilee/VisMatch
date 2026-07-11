export const VERIFICATION_CONFIG = {
  /** Minimum legal age required to use the platform */
  MIN_AGE: 18,

  /** Minimum Yoti liveness confidence to consider the check passed (0–1) */
  LIVENESS_THRESHOLD: 0.7,

  /** New profile photos above this face-match score are auto-approved */
  FACE_MATCH_AUTO_APPROVE: 0.75,

  /** New profile photos below this score are flagged for manual admin review */
  FACE_MATCH_REJECT: 0.45,
} as const;
