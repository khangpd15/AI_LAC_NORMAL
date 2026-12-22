/**
 * Hook kiểm tra hợp lệ phía Client trước khi gửi ảnh lên Backend (Client Pre-validation).
 * Kiểm tra MIME type, đuôi tệp và dung lượng trong giới hạn cho phép:
 * - Ảnh chụp toàn mặt (fullface): 50KB - 15MB
 * - Ảnh cận cảnh hai mắt (eye_crop): 10KB - 15MB
 * Tuân thủ G4: Tuyệt đối không dùng từ ngữ thuộc danh mục cấm.
 */

import { useCallback } from 'react';
import type { ImageType } from '../types/api-contracts';

export const MIN_FILE_SIZE_BYTES = 50 * 1024; // 50 KB (mặc định cho fullface)
export const MIN_FILE_SIZE_EYE_CROP_BYTES = 10 * 1024; // 10 KB (cho eye_crop)
export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

export const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];

export interface PreValidationResult {
  isValid: boolean;
  errorMessage: string | null;
}

/**
 * Hàm kiểm tra hợp lệ tệp ảnh độc lập, có thể kiểm thử đơn vị trực tiếp.
 * @param file Tệp ảnh cần kiểm tra
 * @param imageType Chế độ ảnh ('fullface' hoặc 'eye_crop'), mặc định 'fullface'
 */
export function validateImageFile(file: File, imageType: ImageType = 'fullface'): PreValidationResult {
  // 1. Kiểm tra định dạng tệp (MIME type và extension)
  const fileExtension = '.' + (file.name.split('.').pop()?.toLowerCase() || '');
  const isMimeValid = ALLOWED_MIME_TYPES.includes(file.type.toLowerCase());
  const isExtensionValid = ALLOWED_EXTENSIONS.includes(fileExtension);

  if (!isMimeValid && !isExtensionValid) {
    return {
      isValid: false,
      errorMessage: 'Định dạng tệp không được hỗ trợ. Vui lòng chỉ tải lên tệp ảnh (JPEG, PNG, WebP hoặc HEIC).',
    };
  }

  // 2. Kiểm tra dung lượng tối thiểu (10KB cho eye_crop, 50KB cho fullface)
  const isEyeCrop = imageType === 'eye_crop';
  const minBytes = isEyeCrop ? MIN_FILE_SIZE_EYE_CROP_BYTES : MIN_FILE_SIZE_BYTES;
  const minKbText = isEyeCrop ? '10KB' : '50KB';

  if (file.size < minBytes) {
    return {
      isValid: false,
      errorMessage: `Dung lượng tệp quá nhỏ (< ${minKbText}). Vui lòng chọn ảnh chụp có độ phân giải và chất lượng tốt hơn.`,
    };
  }

  // 3. Kiểm tra dung lượng tối đa (15MB)
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      isValid: false,
      errorMessage: 'Dung lượng tệp vượt quá giới hạn 15MB. Vui lòng tối ưu kích thước ảnh trước khi tải lên.',
    };
  }

  return {
    isValid: true,
    errorMessage: null,
  };
}

/**
 * Lấy kích thước và tỉ lệ khung hình (width / height) của tệp ảnh trên trình duyệt.
 */
export function getImageDimensions(file: File): Promise<{ width: number; height: number; aspectRatio: number } | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    if (!file.type.startsWith('image/')) {
      resolve(null);
      return;
    }
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      const timer = setTimeout(() => {
        try { URL.revokeObjectURL(url); } catch {}
        resolve(null);
      }, 1500);

      img.onload = () => {
        clearTimeout(timer);
        try { URL.revokeObjectURL(url); } catch {}
        const width = img.naturalWidth;
        const height = img.naturalHeight;
        const aspectRatio = height > 0 ? width / height : 1;
        resolve({ width, height, aspectRatio });
      };
      img.onerror = () => {
        clearTimeout(timer);
        try { URL.revokeObjectURL(url); } catch {}
        resolve(null);
      };
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

export function useImagePreValidation(defaultImageType: ImageType = 'fullface') {
  const validateFile = useCallback((file: File, imageType?: ImageType): PreValidationResult => {
    return validateImageFile(file, imageType ?? defaultImageType);
  }, [defaultImageType]);

  return {
    validateFile,
    getImageDimensions,
    MIN_FILE_SIZE_BYTES,
    MIN_FILE_SIZE_EYE_CROP_BYTES,
    MAX_FILE_SIZE_BYTES,
    ALLOWED_MIME_TYPES,
  };
}
