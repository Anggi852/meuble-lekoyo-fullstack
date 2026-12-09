const HEART_SVG =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="#6E3F22" stroke="#6E3F22" stroke-width="1.5" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';

/**
 * Animasi hati "terbang" dari tombol favorit ke ikon Favorit di navbar.
 * onArrive dipanggil saat hati mendarat (atau langsung bila animasi tidak bisa / tidak diinginkan).
 */
export default function flyToWishlist(fromEl, onArrive) {
  const target = document.querySelector('header a[aria-label="Favorit"]');
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!fromEl || !target || reduce || typeof document.body.animate !== 'function') {
    onArrive?.();
    return;
  }

  const a = fromEl.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const startX = a.left + a.width / 2;
  const startY = a.top + a.height / 2;
  const dx = b.left + b.width / 2 - startX;
  const dy = b.top + b.height / 2 - startY;

  const heart = document.createElement('div');
  heart.setAttribute('aria-hidden', 'true');
  heart.innerHTML = HEART_SVG;
  Object.assign(heart.style, {
    position: 'fixed',
    left: `${startX - 11}px`,
    top: `${startY - 11}px`,
    width: '22px',
    height: '22px',
    zIndex: '9999',
    pointerEvents: 'none',
    filter: 'drop-shadow(0 4px 8px rgba(110,63,34,0.35))',
  });
  document.body.appendChild(heart);

  // Melengkung: naik dulu, lalu meluncur mengecil ke ikon Favorit.
  const lift = Math.min(-60, dy * 0.4 - 60);
  const flight = heart.animate(
    [
      { transform: 'translate(0, 0) scale(0.6)', opacity: 0 },
      { transform: 'translate(0, -14px) scale(1.5)', opacity: 1, offset: 0.18 },
      { transform: `translate(${dx * 0.45}px, ${lift}px) scale(1.15)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.45)`, opacity: 0.9 },
    ],
    { duration: 820, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', fill: 'forwards' },
  );

  flight.onfinish = () => {
    heart.remove();
    onArrive?.();
    target.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.35)', color: '#6E3F22' },
        { transform: 'scale(0.92)' },
        { transform: 'scale(1)' },
      ],
      { duration: 480, easing: 'ease-out' },
    );
  };
}
