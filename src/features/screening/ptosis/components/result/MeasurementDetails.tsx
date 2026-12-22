/**
 * Accordion Chi tiết Các Chỉ số Đo lường Bán định lượng (Module M8 / FR-017, FR-018, FR-031).
 * Công bố dung sai kỹ thuật số +-0.5 mm, hệ số quy đổi HVID và các tham số đối xứng hai bên.
 * Tuân thủ tuyệt đối G4: Không dùng từ ngữ thuộc danh mục cấm.
 */

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Activity,
  Layers,
  Camera,
  CheckCircle,
  AlertCircle,
  Info,
} from 'lucide-react';
import { isEligibleEye, isFiniteNumber } from '../../utils/screening-eligibility';
import type { MeasurementPayload, SingleEyeMeasurement } from '../../types/api-contracts';

interface MeasurementDetailsProps {
  payload: MeasurementPayload;
}

const WARNING_FLAG_LABELS: Record<string, { label: string; description: string }> = {
  REFLEX_FALLBACK_TO_PUPIL: {
    label: 'Dự phòng tâm đồng tử',
    description: 'Không có phản xạ đèn rõ nét; hệ thống dùng tâm đồng tử ước lượng làm mốc thay thế.',
  },
  REFLEX_FALLBACK_TO_IRIS_CENTER: {
    label: 'Dự phòng tâm mống mắt',
    description: 'Sử dụng tâm mống mắt hình học do điều kiện ánh sáng hạn chế.',
  },
  HVID_ASYMMETRY_EXCEEDED: {
    label: 'Chênh lệch kích thước mống mắt',
    description: 'Độ chênh lệch đường kính ngang mống mắt hai bên vượt quá 15%; số đo có thể bị ảnh hưởng bởi góc chụp nghiêng.',
  },
  AMBIGUOUS_MULTI_REFLECTION: {
    label: 'Đa phản xạ ánh sáng',
    description: 'Môi trường có nhiều nguồn sáng phản chiếu cùng lúc lên bề mặt mắt.',
  },
  SCALE_FACTOR_OUTSIDE_EXPECTED_RANGE: {
    label: 'Tỷ lệ quy đổi bất thường',
    description: 'Hệ số mm/px nằm ngoài dải dự kiến, hãy kiểm tra lại khoảng cách chụp.',
  },
};

export const MeasurementDetails: React.FC<MeasurementDetailsProps> = ({ payload }) => {
  const [isOpen, setIsOpen] = useState<boolean>(true);

  const { measurements, bilateral_comparison, scale_reference, image_quality_audit } = payload;
  const od = measurements.right_eye_od;
  const os = measurements.left_eye_os;

  const allWarningFlags = Array.from(
    new Set([...(od.warning_flags || []), ...(os.warning_flags || [])])
  );

  const getReferencePointLabel = (eye: SingleEyeMeasurement) => {
    if (eye.reference_point_used === 'CORNEAL_LIGHT_REFLEX') {
      return 'Phản quang giác mạc Purkinje';
    }
    if (eye.reference_point_used === 'NONE') {
      return 'Không có mốc hợp lệ';
    }
    if (eye.fallback_type === 'PUPIL_DETECTOR') {
      return 'Tâm đồng tử dự phòng (OpenCV)';
    }
    if (eye.fallback_type === 'IRIS_CENTER') {
      return 'Tâm mống mắt dự phòng (Hình học)';
    }
    return 'Tâm đồng tử dự phòng';
  };

  const canCompare = isEligibleEye(od) && isEligibleEye(os) && isFiniteNumber(bilateral_comparison.delta_mrd1_mm);

  const getStatusBadge = (eye: SingleEyeMeasurement) => (
    isEligibleEye(eye)
      ? <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 text-[11px] font-semibold"
          title="Điểm kỹ thuật của thuật toán không phải xác suất chẩn đoán.">Đủ điều kiện đo</span>
      : <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 text-[11px] font-semibold">Không đủ dữ liệu MRD1</span>
  );

  const getAsymmetryBadge = (classification: string) => {
    if (!canCompare) return <span className="text-[#267A78]">Chưa xác định</span>;
    const labels: Record<string, string> = {
      PHYSIOLOGICAL_SYMMETRY: 'Chênh lệch nhỏ (< 1.5 mm)',
      BORDERLINE_ASYMMETRY: 'Bất đối xứng ranh giới (1.5 đến < 2.0 mm)',
      SIGNIFICANT_ASYMMETRY: 'Bất đối xứng đáng chú ý (≥ 2.0 mm)',
    };
    return <span className="text-[11px] font-semibold">{labels[classification] || 'Chưa xác định'}</span>;
  };

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-[#0D2327] border border-[#B8E8DF] dark:border-[#1A3F45] overflow-hidden shadow-remi-card dark:shadow-remi-card-dark transition-colors duration-250">
      {/* Nút bấm tiêu đề mở rộng Accordion */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-6 py-4.5 flex items-center justify-between text-left bg-white dark:bg-[#0D2327] hover:bg-[#E1F4F0]/40 dark:hover:bg-[#122D32]/50 transition cursor-pointer select-none"
      >
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-[#E1F4F0] dark:bg-[#122D32] border border-[#B8E8DF] dark:border-[#1A3F45] flex items-center justify-center text-[#00AB9B]">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#00545D] dark:text-[#F9F8F2]">
              Thông Số Đo Lường Bán Định Lượng & Dung Sai Kỹ Thuật Số
            </h4>
            <p className="text-xs text-[#267A78] dark:text-[#6FB4AF] mt-0.5">
              Quy đổi theo HVID giả định; không phải hiệu chuẩn kích thước mắt cá nhân
            </p>
          </div>
        </div>

        <div className="text-[#267A78] dark:text-[#6FB4AF]">
          {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
      </button>

      {/* Nội dung chi tiết các bảng đo lường */}
      {isOpen && (
        <div className="px-6 pb-6 pt-2 border-t border-[#B8E8DF] dark:border-[#1A3F45] space-y-6 text-xs">
          {/* 1. Thẻ so sánh từng mắt OD & OS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Mắt Phải (OD) */}
            <div className="p-4 rounded-xl bg-[#E1F4F0]/40 dark:bg-[#122D32]/40 border border-[#B8E8DF] dark:border-[#1A3F45] space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#00545D] dark:text-[#F9F8F2]">Mắt Phải (OD)</span>
                {getStatusBadge(od)}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-lg bg-white dark:bg-[#071619] border border-black/5 dark:border-white/5">
                  <div className="text-[#267A78] dark:text-[#6FB4AF] text-[11px]">Khoảng MRD1 ước lượng</div>
                  <div className="text-base font-bold text-[#00545D] dark:text-[#F9F8F2] mt-0.5">
                    {isEligibleEye(od) ? od.mrd1_estimated_range || '--' : '--'}
                  </div>
                  <div className="text-[10px] text-[#267A78] dark:text-[#6FB4AF]">
                    Chỉ số: {isEligibleEye(od) ? `${od.mrd1_mm.toFixed(2)} mm` : '--'}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-white dark:bg-[#071619] border border-black/5 dark:border-white/5">
                  <div className="text-[#267A78] dark:text-[#6FB4AF] text-[11px]">Chiều cao khe mi (PFH)</div>
                  <div className="text-base font-bold text-[#00545D] dark:text-[#F9F8F2] mt-0.5">
                    {isFiniteNumber(od.pfh_mm) ? `${od.pfh_mm.toFixed(1)} mm` : '--'}
                  </div>
                  <div className="text-[10px] text-[#267A78] dark:text-[#6FB4AF]">
                    {isFiniteNumber(od.pfh_px) ? `${od.pfh_px.toFixed(1)} px` : '--'}
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-[#267A78] dark:text-[#6FB4AF] pt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  Mốc quang học:{' '}
                  <span className="font-semibold text-[#00545D] dark:text-[#F9F8F2]">
                    {getReferencePointLabel(od)}
                  </span>
                </span>
                {od.pupil_diameter_px && (
                  <span className="text-[10px] text-[#267A78] dark:text-[#6FB4AF]">
                    • Đường kính đồng tử: {od.pupil_diameter_px.toFixed(1)} px
                  </span>
                )}
              </div>
            </div>

            {/* Mắt Trái (OS) */}
            <div className="p-4 rounded-xl bg-[#E1F4F0]/40 dark:bg-[#122D32]/40 border border-[#B8E8DF] dark:border-[#1A3F45] space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#00545D] dark:text-[#F9F8F2]">Mắt Trái (OS)</span>
                {getStatusBadge(os)}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-lg bg-white dark:bg-[#071619] border border-black/5 dark:border-white/5">
                  <div className="text-[#267A78] dark:text-[#6FB4AF] text-[11px]">Khoảng MRD1 ước lượng</div>
                  <div className="text-base font-bold text-[#00545D] dark:text-[#F9F8F2] mt-0.5">
                    {isEligibleEye(os) ? os.mrd1_estimated_range || '--' : '--'}
                  </div>
                  <div className="text-[10px] text-[#267A78] dark:text-[#6FB4AF]">
                    Chỉ số: {isEligibleEye(os) ? `${os.mrd1_mm.toFixed(2)} mm` : '--'}
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-white dark:bg-[#071619] border border-black/5 dark:border-white/5">
                  <div className="text-[#267A78] dark:text-[#6FB4AF] text-[11px]">Chiều cao khe mi (PFH)</div>
                  <div className="text-base font-bold text-[#00545D] dark:text-[#F9F8F2] mt-0.5">
                    {isFiniteNumber(os.pfh_mm) ? `${os.pfh_mm.toFixed(1)} mm` : '--'}
                  </div>
                  <div className="text-[10px] text-[#267A78] dark:text-[#6FB4AF]">
                    {isFiniteNumber(os.pfh_px) ? `${os.pfh_px.toFixed(1)} px` : '--'}
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-[#267A78] dark:text-[#6FB4AF] pt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  Mốc quang học:{' '}
                  <span className="font-semibold text-[#00545D] dark:text-[#F9F8F2]">
                    {getReferencePointLabel(os)}
                  </span>
                </span>
                {os.pupil_diameter_px && (
                  <span className="text-[10px] text-[#267A78] dark:text-[#6FB4AF]">
                    • Đường kính đồng tử: {os.pupil_diameter_px.toFixed(1)} px
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 2. So sánh bất đối xứng hai bên (Bilateral Comparison) */}
          <div className="p-4 rounded-xl bg-white dark:bg-[#071619] border border-[#B8E8DF] dark:border-[#1A3F45] space-y-3">
            <div className="flex items-center space-x-2 text-[#00545D] dark:text-[#F9F8F2] font-bold">
              <Layers className="w-4 h-4 text-[#00AB9B]" />
              <span>Chỉ Số Tương Quan & Bất Đối Xứng Hai Bên</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-[#E1F4F0]/30 dark:bg-[#122D32]/30 border border-black/5 dark:border-white/5">
                <div className="text-[11px] text-[#267A78] dark:text-[#6FB4AF]">Chênh lệch |ΔMRD1|</div>
                <div className="text-lg font-bold text-[#00545D] dark:text-[#F9F8F2] mt-0.5">
                  {canCompare
                    ? `${bilateral_comparison.delta_mrd1_mm.toFixed(2)} mm`
                    : '--'}
                </div>
                <div className="mt-1">{getAsymmetryBadge(bilateral_comparison.asymmetry_classification)}</div>
                <p className="text-[10px] mt-1">Phân nhóm theo số đo chưa làm tròn.</p>
              </div>

              <div className="p-3 rounded-lg bg-[#E1F4F0]/30 dark:bg-[#122D32]/30 border border-black/5 dark:border-white/5">
                <div className="text-[11px] text-[#267A78] dark:text-[#6FB4AF]">Chênh lệch cung mày (ΔBrow)</div>
                <div className="text-lg font-bold text-[#00545D] dark:text-[#F9F8F2] mt-0.5">
                  {isFiniteNumber(bilateral_comparison.delta_brow_px)
                    ? `${bilateral_comparison.delta_brow_px.toFixed(1)} px`
                    : 'Chưa xác định'}
                </div>
                <div className="text-[10px] text-[#267A78] dark:text-[#6FB4AF] mt-1">
                  {!isFiniteNumber(bilateral_comparison.delta_brow_px)
                    ? 'Không đủ thông tin cung mày'
                    : bilateral_comparison.delta_brow_px > 8.0
                    ? 'Có dấu hiệu nhướng mày nâng mi'
                    : 'Đối xứng cung mày bình thường'}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#E1F4F0]/30 dark:bg-[#122D32]/30 border border-black/5 dark:border-white/5">
                <div className="text-[11px] text-[#267A78] dark:text-[#6FB4AF]">Mốc HVID giả định</div>
                <div className="text-lg font-bold text-[#00545D] dark:text-[#F9F8F2] mt-0.5">
                  {scale_reference.assumed_corneal_diameter_mm.toFixed(2)} mm
                </div>
                <div className="text-[10px] text-[#267A78] dark:text-[#6FB4AF] mt-1">
                  OD: {scale_reference.hvid_pixels.right_eye.toFixed(0)} px • OS:{' '}
                  {scale_reference.hvid_pixels.left_eye.toFixed(0)} px
                </div>
              </div>
            </div>
          </div>

          {/* Cảnh báo thuật toán & Ghi chú xử lý (Warning Flags) */}
          {allWarningFlags.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-500/10 dark:bg-amber-500/5 border border-amber-500/30 space-y-2.5">
              <div className="flex items-center space-x-2 text-amber-800 dark:text-amber-300 font-bold">
                <Info className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Ghi Chú Kỹ Thuật & Cảnh Báo Thuật Toán</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {allWarningFlags.map((flag) => {
                  const meta = WARNING_FLAG_LABELS[flag] || {
                    label: flag,
                    description: 'Cảnh báo xử lý quang học từ hệ thống phân tích.',
                  };
                  return (
                    <div
                      key={flag}
                      className="p-2.5 rounded-lg bg-white/80 dark:bg-[#071619]/80 border border-amber-500/20"
                    >
                      <div className="font-semibold text-amber-900 dark:text-amber-200 text-[11px]">
                        {meta.label}
                      </div>
                      <div className="text-[10px] text-[#267A78] dark:text-[#6FB4AF] mt-0.5 leading-relaxed">
                        {meta.description}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Kiểm định chất lượng ảnh (Quality Audit Summary) */}
          <div className="p-3.5 rounded-xl bg-[#E1F4F0]/20 dark:bg-[#122D32]/20 border border-[#B8E8DF]/60 dark:border-[#1A3F45]/60 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#267A78] dark:text-[#6FB4AF]">
            <div className="flex items-center space-x-2">
              <Camera className="w-3.5 h-3.5 text-[#00AB9B]" />
              <span className="font-medium text-[#00545D] dark:text-[#F9F8F2]">Kiểm định quang học:</span>
              <span>Độ sắc nét: {image_quality_audit.sharpness_score.toFixed(0)}</span>
              <span>•</span>
              <span>Độ sáng: {image_quality_audit.mean_illumination.toFixed(0)}/255</span>
            </div>

            <div className="flex items-center space-x-2">
              <span>Góc xoay đầu:</span>
              <span>Yaw {image_quality_audit.pose.yaw.toFixed(1)}°</span>
              <span>•</span>
              <span>Pitch {image_quality_audit.pose.pitch.toFixed(1)}°</span>
              <span>•</span>
              <span>Roll {image_quality_audit.pose.roll.toFixed(1)}°</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MeasurementDetails;
