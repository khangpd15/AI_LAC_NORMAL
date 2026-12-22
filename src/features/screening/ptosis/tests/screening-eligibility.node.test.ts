import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isEligiblePayload, isQualityRejection, hasValidOverlay } from '../utils/screening-eligibility.ts';
import { validSafetyPayload } from './safety-fixture.ts';

test('accept complete reflex-based bilateral response', () => assert.equal(isEligiblePayload(validSafetyPayload()), true));
test('nullable eyebrow remains unknown without invalidating MRD1', () => {
  const data=validSafetyPayload(); data.bilateral_comparison.delta_brow_px=null;
  assert.equal(isEligiblePayload(data),true);
});
test('missing MRD1 cannot carry a tier', () => {
  const data=validSafetyPayload(); data.measurements.right_eye_od.mrd1_mm=null;
  data.triage_result!.tier='TIER_C'; assert.equal(isEligiblePayload(data),false);
});
for (const status of ['LOW_CONFIDENCE','INVALID','MEASUREMENT_UNAVAILABLE','INDETERMINATE'] as const) {
  test(`reject ${status}`, () => { const data=validSafetyPayload();data.measurements.left_eye_os.status=status;assert.equal(isEligiblePayload(data),false); });
}
test('reject substitute reference', () => {
  const data=validSafetyPayload();data.measurements.right_eye_od.reference_point_used='PUPIL_CENTER_FALLBACK';assert.equal(isEligiblePayload(data),false);
});
test('reject unknown comparison', () => {
  const data=validSafetyPayload();data.bilateral_comparison.asymmetry_classification='UNKNOWN';assert.equal(isEligiblePayload(data),false);
});
test('reject null delta', () => {const data=validSafetyPayload();data.bilateral_comparison.delta_mrd1_mm=null;assert.equal(isEligiblePayload(data),false);});
for(const value of [NaN,Infinity,-Infinity]) {
  test(`reject nonfinite ${value}`, () => {const data=validSafetyPayload();data.measurements.right_eye_od.mrd1_mm=value;assert.equal(isEligiblePayload(data),false);});
}
test('reject nonpositive scale', () => {const data=validSafetyPayload();data.scale_reference.scale_factor_mm_per_px.left_eye=0;assert.equal(isEligiblePayload(data),false);});
test('reject missing reflex in overlay', () => {const data=validSafetyPayload();data.annotated_overlay_coordinates.left_eye.corneal_reflex=null;assert.equal(isEligiblePayload(data),false);});
test('reject invalid image audit', () => {const data=validSafetyPayload();data.image_quality_audit.passed=false;assert.equal(isEligiblePayload(data),false);});
test('reject legacy inferred occlusion severity', () => {const data=validSafetyPayload();data.triage_result!.trigger_reasons=['REFLEX_OCCLUDED_SEVERE'];assert.equal(isEligiblePayload(data),false);});
test('reject malformed success and unsafe geometry', () => {assert.equal(isEligiblePayload({}),false);assert.equal(hasValidOverlay({right_eye:{},left_eye:{}}),false);});
test('accept structured root/nested rejection data only', () => {
  assert.equal(isQualityRejection({error_code:'QUALITY_GATE_REJECTED',rejection_reason:'REFLEX_UNDETERMINED',rejection_message_vi:'Chưa thể đo.'}),true);
  assert.equal(isQualityRejection([{type:'missing'}]),false);
});
