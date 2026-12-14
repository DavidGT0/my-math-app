// Mounts React components into jsdom for interaction tests (files that start with
// `// @vitest-environment jsdom`).
import { act } from 'react';
import { createRoot } from 'react-dom/client';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

export function mount(element) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(element));
  return {
    container,
    rerender: (next) => act(() => root.render(next)),
    unmount: () => { act(() => root.unmount()); container.remove(); },
  };
}

/** A click as a mouse or finger makes it (detail 1); detail 0 is a keyboard click. */
export function click(el, detail = 1) {
  act(() => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail })); });
}

export function pointerDown(el, button = 0) {
  act(() => {
    const ev = new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button });
    el.dispatchEvent(ev);
  });
}

/** Types into a controlled input the way React listens for it. */
export function typeInto(input, value) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

export const byText = (root, selector, text) => [...root.querySelectorAll(selector)].find((e) => e.textContent.includes(text));

export { act };
