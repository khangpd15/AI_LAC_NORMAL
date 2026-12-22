import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateImageFile } from '../hooks/useImagePreValidation.ts';

test('TC-1.1: accept valid JPEG 500KB for fullface', () => {
  const file = new File([new Uint8Array(500 * 1024)], 'test_face.jpg', { type: 'image/jpeg' });
  const result = validateImageFile(file, 'fullface');
  assert.equal(result.isValid, true);
  assert.equal(result.errorMessage, null);
});

test('TC-1.2: reject PDF 1MB', () => {
  const file = new File([new Uint8Array(1024 * 1024)], 'document.pdf', { type: 'application/pdf' });
  const result = validateImageFile(file, 'fullface');
  assert.equal(result.isValid, false);
  assert.match(result.errorMessage || '', /Định dạng tệp không được hỗ trợ/);
});

test('TC-1.3: reject image > 15MB', () => {
  const file = new File([new Uint8Array(20 * 1024 * 1024)], 'huge_photo.jpg', { type: 'image/jpeg' });
  const result = validateImageFile(file, 'fullface');
  assert.equal(result.isValid, false);
  assert.match(result.errorMessage || '', /vượt quá giới hạn 15MB/);
});

test('TC-1.4: reject fullface < 50KB (e.g. 45KB sample)', () => {
  const file = new File([new Uint8Array(45 * 1024)], 'sample_45kb.jpg', { type: 'image/jpeg' });
  const result = validateImageFile(file, 'fullface');
  assert.equal(result.isValid, false);
  assert.match(result.errorMessage || '', /quá nhỏ \(< 50KB\)/);
});

test('TC-1.5: accept eye_crop 45KB (>= 10KB)', () => {
  const file = new File([new Uint8Array(45 * 1024)], 'sample_45kb.jpg', { type: 'image/jpeg' });
  const result = validateImageFile(file, 'eye_crop');
  assert.equal(result.isValid, true);
  assert.equal(result.errorMessage, null);
});

test('TC-1.6: accept eye_crop exactly at 10KB boundary', () => {
  const file = new File([new Uint8Array(10 * 1024)], 'border_10kb.jpg', { type: 'image/jpeg' });
  const result = validateImageFile(file, 'eye_crop');
  assert.equal(result.isValid, true);
  assert.equal(result.errorMessage, null);
});

test('TC-1.7: reject eye_crop < 10KB', () => {
  const file = new File([new Uint8Array(9 * 1024)], 'tiny_9kb.jpg', { type: 'image/jpeg' });
  const result = validateImageFile(file, 'eye_crop');
  assert.equal(result.isValid, false);
  assert.match(result.errorMessage || '', /quá nhỏ \(< 10KB\)/);
});

