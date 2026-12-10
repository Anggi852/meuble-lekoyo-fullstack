// Garis tahap dari status yang sudah dicatat sistem (tanpa tahap produksi tambahan).
export const ORDER_STEPS = ['Pesanan Masuk', 'Harga Disepakati', 'Dikerjakan', 'Selesai'];

export function stepIndexOf(displayStatus, isLocked) {
  if (displayStatus === 'Selesai') return 3;
  if (displayStatus === 'Diproses') return 2;
  if (isLocked) return 1;
  return 0;
}
