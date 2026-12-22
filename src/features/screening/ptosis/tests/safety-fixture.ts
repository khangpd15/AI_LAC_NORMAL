import type { MeasurementPayload } from '../types/api-contracts';

/** Synthetic contract data for UI tests only; not the result of an inference. */
export function validSafetyPayload(): MeasurementPayload {
  const eye = (x: number, marginY: number) => ({
    mrd1_px: 100-marginY, mrd1_mm: (100-marginY)*.1,
    mrd1_estimated_range: `${(100-marginY)*.1-.5} - ${(100-marginY)*.1+.5} mm`,
    pfh_px: 140-marginY, pfh_mm: (140-marginY)*.1,
    reference_point_used: 'CORNEAL_LIGHT_REFLEX' as const,
    reference_coordinates: { x, y: 100 }, eyelid_margin_point: { x, y: marginY },
    status: 'VALID' as const, confidence_score: .95, warning_flags: [],
    reflex_visibility: 'VISIBLE' as const, fallback_type: 'NONE' as const,
  });
  const annotation = (x: number, marginY: number) => ({
    corneal_reflex: [x,100] as [number,number], pupil_center: [x,100] as [number,number],
    iris_limbus_contour: [[x-58.55,100],[x+58.55,100]] as [number,number][],
    upper_eyelid_contour: [[x-60,marginY+10],[x,marginY],[x+60,marginY+10]] as [number,number][],
    lower_eyelid_contour: [[x-60,130],[x,140],[x+60,130]] as [number,number][],
  });
  return {
    session_id: 'qa-synthetic-valid', timestamp: '2026-11-02T00:00:00Z',
    image_quality_audit: { passed: true, pose: { yaw:0,pitch:0,roll:0 }, sharpness_score:100, mean_illumination:128 },
    scale_reference: { method:'HVID_WTW_POPULATION_AVERAGE', assumed_corneal_diameter_mm:11.71,
      hvid_pixels:{right_eye:117.1,left_eye:117.1}, scale_factor_mm_per_px:{right_eye:.1,left_eye:.1} },
    measurements:{right_eye_od:eye(100,60),left_eye_os:eye(300,70)},
    bilateral_comparison:{delta_mrd1_mm:1,signed_delta_mrd1_mm:-1,asymmetry_classification:'PHYSIOLOGICAL_SYMMETRY',delta_brow_px:0},
    annotated_overlay_coordinates:{right_eye:annotation(100,60),left_eye:annotation(300,70)},
    triage_result:{tier:'TIER_A',trigger_reasons:['PHYSIOLOGICAL_NORMAL'],description_vi:'Dữ liệu giả lập dùng để kiểm tra giao diện.',
      recommendation_vi:'Không sử dụng dữ liệu QA để sàng lọc.',safety_disclaimer_vi:'Đây là ca kiểm thử giả lập.',
      is_bilateral_severe_triggered:false,flags:{is_bilateral_severe_triggered:false,is_brow_compensation_detected:false,is_pupil_fallback_used:false}},
  };
}
