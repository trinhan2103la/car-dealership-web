/**
 * Chuẩn hóa số điện thoại VN (Normalized_Phone) giống `PhoneNumber.Normalize` ở Core_API: bỏ dấu cách, ".", "-"; phần
 * còn lại phải là 0 | 84 | +84 rồi đúng 9 chữ số ASCII. Kết quả `+84` + 9 chữ số, hoặc `undefined` nếu sai.
 * Test dùng chung `packages/contracts/test-vectors/phone.json`.
 */
export function normalizePhone(input: string): string | undefined {
  const compact = input.replace(/[ .-]/g, '');
  const m = /^(?:\+84|84|0)([0-9]{9})$/.exec(compact);
  return m ? `+84${m[1]}` : undefined;
}