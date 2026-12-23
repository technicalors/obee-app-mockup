/** Dữ liệu mẫu tham chiếu lẫn nhau, thiếu bản ghi là lỗi dữ liệu nên dừng ngay. */
export function required<T>(value: null | T | undefined): T {
  if (value === null || value === undefined)
    throw new Error('Missing mockup reference');
  return value;
}
