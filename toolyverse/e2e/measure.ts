/** Runs in the page (page.evaluate), so it must not use anything from outside the function. */
/** How far the page scrolls sideways, and the outermost elements that stick out. */
export function measure() {
  const root = document.documentElement;
  const width = root.clientWidth;
  const over = root.scrollWidth - width;
  if (over <= 1) return { over: 0, culprits: [] as string[] };
  // Elements inside their own scroll box (wide tables) are allowed to be wider.
  const scrolls = (el: Element | null) => {
    for (let e = el; e && e !== root; e = e.parentElement) {
      const o = getComputedStyle(e).overflowX;
      if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') return true;
    }
    return false;
  };
  const culprits: string[] = [];
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.right <= width + 1 || scrolls(el.parentElement)) continue;
    // Report the outermost one only: skip it when its parent sticks out as well.
    const p = el.parentElement?.getBoundingClientRect();
    if (p && p.right > width + 1 && el.parentElement !== document.body) continue;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 4).join('.') : '';
    culprits.push(`<${el.tagName.toLowerCase()}${cls ? ` class="${cls}"` : ''}> ${Math.round(r.right - width)}px past the edge: "${(el.textContent ?? '').trim().slice(0, 40)}"`);
    if (culprits.length >= 5) break;
  }
  return { over, culprits };
}
