/** Contract that every identity verification provider must satisfy. */

export interface AgeAndLivenessResult {
  /** True when liveness passes AND estimatedAge >= MIN_AGE */
  passed: boolean;
  estimatedAge: number;
  ageConfidence: number;
  livenessPassed: boolean;
  livenessConfidence: number;
  /** Human-readable failure reason when passed=false */
  reason?: string;
}

export interface FaceMatchResult {
  /** True when similarity >= configured threshold */
  match: boolean;
  /** 0–1 similarity score */
  score: number;
}

export interface VerificationProvider {
  readonly name: string;

  /**
   * Run age estimation + liveness check on a selfie image.
   * @param imageBuffer  Raw image bytes (JPEG or PNG)
   * @param mimeType     "image/jpeg" | "image/png"
   */
  verifyAgeAndLiveness(
    imageBuffer: Buffer,
    mimeType: string
  ): Promise<AgeAndLivenessResult>;

  /**
   * Compare a known reference face against a new photo.
   * @param referenceBuffer  The selfie captured during onboarding verification
   * @param checkBuffer      A new profile photo to compare against
   */
  compareFace(
    referenceBuffer: Buffer,
    checkBuffer: Buffer
  ): Promise<FaceMatchResult>;
}
