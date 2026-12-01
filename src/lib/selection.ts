// Browsers can't round ::selection, and KaTeX splits it into boxes of uneven height,
// so with a fine pointer the selection is drawn as one rounded shape per line instead.
// Text on filled surfaces keeps the native selection: a multiplied tint would hide it.
const SKIP = '.katex-mathml, .sr-only, .site-header, .ds-button:not([data-variant="equation"]), .ds-dialog, input, textarea, select';
const GAP = 12;
const PAD = 2;

type Box = { top: number; bottom: number; left: number; right: number };

const meet = (a: Box, b: Box): Box => ({ top: Math.max(a.top, b.top), bottom: Math.min(a.bottom, b.bottom), left: Math.max(a.left, b.left), right: Math.min(a.right, b.right) });

// The visible area of an element: the page width, cut by every ancestor that clips overflow.
function clipper() {
  const cache = new Map<Element, Box>();
  const page: Box = { top: -Infinity, bottom: Infinity, left: 0, right: document.documentElement.clientWidth };
  const clip = (el: Element | null): Box => {
    if (!el) return page;
    let box = cache.get(el);
    if (box) return box;
    box = clip(el.parentElement);
    const { overflowX, overflowY } = getComputedStyle(el);
    if (overflowX !== 'visible' || overflowY !== 'visible') box = meet(box, el.getBoundingClientRect());
    cache.set(el, box);
    return box;
  };
  return clip;
}

function textBoxes(range: Range): Box[] {
  const root = range.commonAncestorContainer;
  const walker = document.createTreeWalker(root.nodeType === Node.TEXT_NODE ? root.parentNode! : root, NodeFilter.SHOW_TEXT);
  const boxes: Box[] = [];
  const part = document.createRange();
  const bases = new Set<Element>();
  const clip = clipper();
  const add = (r: Box, el: Element) => {
    const b = meet(r, clip(el));
    if (b.right > b.left && b.bottom > b.top) boxes.push(b);
  };
  for (let n = walker.currentNode as Node | null; n; n = walker.nextNode()) {
    if (n.nodeType !== Node.TEXT_NODE || !n.textContent?.trim() || !range.intersectsNode(n)) continue;
    if (n.parentElement?.closest(SKIP)) continue;
    // A KaTeX `.base` is an unbreakable piece with drawn parts (brackets, fraction bars) that hold no text.
    const base = n.parentElement?.closest('.katex-html > .base, .math-tail > .base');
    if (base && range.isPointInRange(base, 0) && range.isPointInRange(base, base.childNodes.length)) {
      if (!bases.has(base)) {
        bases.add(base);
        // The strut spans the piece's full height, which tall maths like matrices draw past the line box.
        const r = base.getBoundingClientRect();
        const strut = base.querySelector(':scope > .strut')?.getBoundingClientRect();
        add(strut ? { top: Math.min(r.top, strut.top), bottom: Math.max(r.bottom, strut.bottom), left: r.left, right: r.right } : r, base);
      }
      continue;
    }
    part.selectNodeContents(n);
    if (n === range.startContainer) part.setStart(n, range.startOffset);
    if (n === range.endContainer) part.setEnd(n, range.endOffset);
    for (const r of part.getClientRects()) add(r, n.parentElement!);
  }
  return boxes;
}

// Joins boxes that share a line and touch or nearly touch into one.
function merge(boxes: Box[]): Box[] {
  const out: Box[] = [];
  for (const b of boxes.sort((a, c) => a.left - c.left)) {
    const mid = (b.top + b.bottom) / 2;
    const line = out.find((o) => mid > o.top && mid < o.bottom && b.left - o.right < GAP && o.left - b.right < GAP);
    if (!line) out.push({ ...b });
    else Object.assign(line, { top: Math.min(line.top, b.top), bottom: Math.max(line.bottom, b.bottom), left: Math.min(line.left, b.left), right: Math.max(line.right, b.right) });
  }
  return out;
}

export function roundSelection() {
  if (!matchMedia('(pointer: fine)').matches) return;
  document.documentElement.classList.add('custom-selection');
  const layer = document.createElement('div');
  layer.className = 'selection-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  let frame = 0;
  const draw = () => {
    frame = 0;
    const sel = getSelection();
    const boxes = sel && !sel.isCollapsed ? Array.from({ length: sel.rangeCount }, (_, i) => textBoxes(sel.getRangeAt(i))).flat() : [];
    layer.replaceChildren(...merge(boxes).map((b) => {
      const el = document.createElement('div');
      el.style.cssText = `top:${b.top + scrollY}px;left:${b.left + scrollX - PAD}px;width:${b.right - b.left + 2 * PAD}px;height:${b.bottom - b.top}px`;
      return el;
    }));
  };
  const schedule = () => { frame ||= requestAnimationFrame(draw); };
  document.addEventListener('selectionchange', schedule);
  addEventListener('resize', schedule);
  addEventListener('scroll', schedule, true);
  return () => { cancelAnimationFrame(frame); document.removeEventListener('selectionchange', schedule); removeEventListener('resize', schedule); removeEventListener('scroll', schedule, true); layer.remove(); document.documentElement.classList.remove('custom-selection'); };
}
