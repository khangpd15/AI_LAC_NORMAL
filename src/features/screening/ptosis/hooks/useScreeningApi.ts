/**
 * Hook kết nối giao thức mạng với Backend FastAPI phục vụ gửi ảnh và phân tích.
 * Tuân thủ G5: Kiểm soát cấu trúc trả về theo MeasurementPayload và QualityRejection.
 * Tuân thủ G4: Tuyệt đối không dùng từ ngữ thuộc danh mục cấm.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { isEligiblePayload, isQualityRejection, unsafePayloadRejection } from '../utils/screening-eligibility';
import type {
  MeasurementPayload,
  ImageType,
  QualityRejection,
  ScreeningThresholds,
} from '../types/api-contracts';

export interface UseScreeningApiResult {
  isLoading: boolean;
  analyzeImage: (file: File, imageType?: ImageType) => Promise<MeasurementPayload>;
  fetchThresholds: () => Promise<ScreeningThresholds>;
  cancelAnalysis: () => void;
}

const API_BASE_URL = (import.meta.env.VITE_PTOSIS_BACKEND_URL || import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function useScreeningApi(): UseScreeningApiResult {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => () => activeRequest.current?.abort(), []);

  const cancelAnalysis = useCallback(() => {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setIsLoading(false);
  }, []);

  const analyzeImage = useCallback(async (file: File, imageType: ImageType = 'fullface'): Promise<MeasurementPayload> => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('image_type', imageType);
      formData.append('client_timestamp', new Date().toISOString());

      const response = await fetch(`${API_BASE_URL}/api/v1/screening/analyze`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      if (response.ok) {
        const payload: unknown = await response.json();
        if (controller.signal.aborted) throw new DOMException('Analysis cancelled', 'AbortError');
        if (!isEligiblePayload(payload)) {
          const rejection = unsafePayloadRejection();
          throw Object.assign(new Error(rejection.rejection_message_vi), { rejection });
        }
        return payload;
      }

      if (response.status === 422) {
        const errorData = await response.json();
        const rejection: unknown = errorData.detail || errorData;
        if (!isQualityRejection(rejection)) throw new Error('Máy chủ chưa trả về lý do từ chối hợp lệ. Vui lòng thử lại.');
        const err = new Error(rejection.rejection_message_vi || 'Hình ảnh không đạt tiêu chuẩn sàng lọc.');
        (err as unknown as { rejection: QualityRejection }).rejection = rejection;
        throw err;
      }

      if (response.status === 400) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Không thể giải mã dữ liệu ảnh gửi lên.');
      }

      throw new Error(`Máy chủ phản hồi với mã trạng thái ${response.status}. Vui lòng thử lại sau.`);
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setIsLoading(false);
      }
    }
  }, []);

  const fetchThresholds = useCallback(async (): Promise<ScreeningThresholds> => {
    const response = await fetch(`${API_BASE_URL}/api/v1/config/thresholds`);
    if (!response.ok) {
      throw new Error('Không thể tải bảng thông số cấu hình ngưỡng.');
    }
    return response.json();
  }, []);

  return { isLoading, analyzeImage, fetchThresholds, cancelAnalysis };
}
