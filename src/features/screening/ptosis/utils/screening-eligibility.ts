import type { MeasurementPayload, QualityRejection, SingleEyeMeasurement } from '../types/api-contracts';

export const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const point = (value: unknown): boolean =>
  Array.isArray(value) && value.length === 2 && value.every(isFiniteNumber);

const contour = (value: unknown): boolean =>
  Array.isArray(value) && value.length >= 2 && value.every(point);

const coordinates = (value: unknown): boolean =>
  record(value) && isFiniteNumber(value.x) && isFiniteNumber(value.y);

export function isEligibleEye(value: unknown): value is SingleEyeMeasurement {
  if (!record(value)) return false;
  return value.status === 'VALID'
    && value.reference_point_used === 'CORNEAL_LIGHT_REFLEX'
    && value.reflex_visibility === 'VISIBLE'
    && (value.fallback_type == null || value.fallback_type === 'NONE')
    && isFiniteNumber(value.mrd1_mm) && value.mrd1_mm >= 0
    && isFiniteNumber(value.mrd1_px) && value.mrd1_px >= 0
    && isFiniteNumber(value.confidence_score) && value.confidence_score >= 0 && value.confidence_score <= 1
    && coordinates(value.reference_coordinates) && coordinates(value.eyelid_margin_point)
    && (value.mrd1_estimated_range == null || typeof value.mrd1_estimated_range === 'string')
    && ['pfh_px', 'pfh_mm', 'pupil_diameter_px', 'glint_aspect_ratio'].every(key => value[key] == null || isFiniteNumber(value[key]))
    && Array.isArray(value.warning_flags) && value.warning_flags.every(flag => typeof flag === 'string')
    && !value.warning_flags.some(flag => [
      'REFLEX_FALLBACK_TO_PUPIL', 'REFLEX_FALLBACK_TO_IRIS_CENTER',
      'REFLEX_OCCLUDED_BY_UPPER_LID', 'REFLEX_OCCLUDED_BY_LID',
      'ANATOMICAL_NEGATIVE_SUSPECTED', 'MEASUREMENT_GEOMETRY_INCONSISTENT',
    ].includes(flag));
}

const pair = (value: unknown): boolean => record(value)
  && isFiniteNumber(value.right_eye) && value.right_eye > 0
  && isFiniteNumber(value.left_eye) && value.left_eye > 0;

const annotation = (value: unknown): boolean => record(value)
  && point(value.corneal_reflex)
  && (value.pupil_center == null || point(value.pupil_center))
  && contour(value.iris_limbus_contour) && contour(value.upper_eyelid_contour)
  && (value.lower_eyelid_contour == null || contour(value.lower_eyelid_contour));

export const hasValidOverlay = (value: unknown): boolean => record(value)
  && annotation(value.right_eye) && annotation(value.left_eye);

export const isQualityRejection = (value: unknown): value is QualityRejection => record(value)
  && typeof value.error_code === 'string' && typeof value.rejection_reason === 'string'
  && typeof value.rejection_message_vi === 'string';

/** Check the public contract and measurement availability, without redoing clinical triage. */
export function isEligiblePayload(value: unknown): value is MeasurementPayload {
  if (!record(value)) return false;
  const { image_quality_audit: audit, measurements, bilateral_comparison: comparison,
    scale_reference: scale, annotated_overlay_coordinates: overlay, triage_result: triage } = value;
  if (!record(audit) || !record(measurements) || !record(comparison)
    || !record(scale) || !record(overlay) || !record(triage)) return false;
  return typeof value.session_id === 'string' && value.session_id.length > 0
    && typeof value.timestamp === 'string' && Number.isFinite(Date.parse(value.timestamp))
    && audit.passed === true && record(audit.pose)
    && [audit.pose.yaw, audit.pose.pitch, audit.pose.roll, audit.sharpness_score, audit.mean_illumination].every(isFiniteNumber)
    && isEligibleEye(measurements.right_eye_od) && isEligibleEye(measurements.left_eye_os)
    && isFiniteNumber(comparison.delta_mrd1_mm) && comparison.delta_mrd1_mm >= 0
    && isFiniteNumber(comparison.signed_delta_mrd1_mm)
    && ['PHYSIOLOGICAL_SYMMETRY', 'BORDERLINE_ASYMMETRY', 'SIGNIFICANT_ASYMMETRY'].includes(String(comparison.asymmetry_classification))
    && (comparison.delta_brow_px == null || isFiniteNumber(comparison.delta_brow_px))
    && typeof scale.method === 'string'
    && isFiniteNumber(scale.assumed_corneal_diameter_mm) && scale.assumed_corneal_diameter_mm > 0
    && pair(scale.hvid_pixels) && pair(scale.scale_factor_mm_per_px)
    && annotation(overlay.right_eye) && annotation(overlay.left_eye)
    && ['TIER_A', 'TIER_B', 'TIER_C'].includes(String(triage.tier))
    && ['description_vi', 'recommendation_vi', 'safety_disclaimer_vi'].every(key => typeof triage[key] === 'string' && String(triage[key]).length > 0)
    && Array.isArray(triage.trigger_reasons) && triage.trigger_reasons.every(reason => typeof reason === 'string')
    && !triage.trigger_reasons.includes('REFLEX_OCCLUDED_SEVERE')
    && typeof triage.is_bilateral_severe_triggered === 'boolean'
    && (triage.flags == null || (record(triage.flags) && triage.flags.is_pupil_fallback_used !== true
      && ['is_pupil_fallback_used', 'is_brow_compensation_detected', 'is_bilateral_severe_triggered']
        .every(key => triage.flags[key] === undefined || typeof triage.flags[key] === 'boolean')));
}

export function unsafePayloadRejection(): QualityRejection {
  return {
    error_code: 'CLIENT_RESPONSE_REJECTED',
    rejection_reason: 'INVALID_SCREENING_RESPONSE',
    rejection_message_vi: 'Phản hồi phân tích chưa đủ dữ liệu hợp lệ để hiển thị MRD1 và khuyến cáo. Vui lòng thử lại.',
  };
}
