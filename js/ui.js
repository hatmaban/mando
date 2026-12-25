export const $ = (id) => document.getElementById(id);

// A row of buttons where one is chosen.
export function choose(el, value, onPick) {
  const mark = (v) => el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
  mark(value);
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    mark(b.dataset.v);
    onPick(b.dataset.v);
  };
}

export function reveal(row) {
  const b = row.querySelector('[aria-pressed=true]');
  if (b) row.scrollLeft = b.offsetLeft - row.offsetLeft - row.clientWidth / 2 + b.offsetWidth / 2;
}

export function slider(input, output, value, format, onChange) {
  const paint = () => {
    output.textContent = format(Number(input.value));
    input.style.setProperty('--fill', `${((input.value - input.min) / (input.max - input.min)) * 100}%`);
  };
  input.value = value;
  paint();
  input.oninput = () => { paint(); onChange(Number(input.value)); };
  return (v) => { input.value = v; paint(); };
}
