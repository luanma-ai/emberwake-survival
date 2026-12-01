// Keyboard and mouse state, mapped into the canvas's own 1280x720 coordinates.
import { VIEW_W, VIEW_H } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.just = new Set();
    this.pointer = { x: VIEW_W / 2, y: VIEW_H / 2, down: false, justDown: false, justUp: false };
    this.anyInput = false;

    addEventListener('keydown', (event) => {
      if (event.repeat) return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
      this.down.add(event.code);
      this.just.add(event.code);
      this.anyInput = true;
    });
    addEventListener('keyup', (event) => this.down.delete(event.code));
    addEventListener('blur', () => this.down.clear());

    const map = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = ((event.clientX - rect.left) / rect.width) * VIEW_W;
      this.pointer.y = ((event.clientY - rect.top) / rect.height) * VIEW_H;
    };
    canvas.addEventListener('pointermove', map);
    canvas.addEventListener('pointerdown', (event) => {
      map(event);
      this.pointer.down = true;
      this.pointer.justDown = true;
      this.anyInput = true;
      canvas.setPointerCapture?.(event.pointerId);
    });
    canvas.addEventListener('pointerup', (event) => {
      map(event);
      this.pointer.down = false;
      this.pointer.justUp = true;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  held(code) {
    return this.down.has(code);
  }

  hit(code) {
    return this.just.has(code);
  }

  endFrame() {
    this.just.clear();
    this.pointer.justDown = false;
    this.pointer.justUp = false;
  }
}
