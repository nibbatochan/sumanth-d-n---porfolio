// Scroll speed signal for time-based animations. A fast scroll raises `speed` up to 4, so entrances finish
// sooner and the page does not trail behind the reader. It eases back to 1 when scrolling slows or stops.
let speed = 1;
export const getSpeed = () => speed;

export const attachScrollSpeed = (target) => {
  const isWin = target === window;
  const box = isWin ? document.documentElement : target;
  const y = () => (isWin ? window.scrollY : target.scrollTop);
  let lastY = y();
  let lastT = performance.now();
  let idle = 0;
  const apply = () => box.classList.toggle('ng-fast', speed > 1.8);
  const decay = () => {
    speed = Math.max(1, speed * 0.85);
    apply();
    if (speed > 1.01) idle = setTimeout(decay, 60); else { speed = 1; apply(); }
  };
  const onScroll = () => {
    const now = performance.now();
    const dt = Math.max(1, now - lastT);
    const v = Math.abs(y() - lastY) / dt; // px per ms
    lastY = y(); lastT = now;
    const target = v > 1.2 ? Math.min(4, 1 + v * 0.9) : 1;
    if (target > speed) speed = target;
    apply();
    clearTimeout(idle);
    idle = setTimeout(decay, 120);
  };
  target.addEventListener('scroll', onScroll, { passive: true });
  return () => { target.removeEventListener('scroll', onScroll); clearTimeout(idle); speed = 1; box.classList.remove('ng-fast'); };
};
