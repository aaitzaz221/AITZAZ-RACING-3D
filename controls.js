export class Controls {
  constructor() {
    this.state = { accelerate:false, brake:false, left:false, right:false, handbrake:false, nitro:false };
    this.keys = new Set();
    this.bind();
  }
  bind() {
    const map = { ArrowUp:'accelerate', KeyW:'accelerate', ArrowDown:'brake', KeyS:'brake',
      ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right',
      Space:'handbrake', ShiftLeft:'nitro', ShiftRight:'nitro' };
    window.addEventListener('keydown', e => {
      if (map[e.code]) { e.preventDefault(); this.keys.add(map[e.code]); }
    });
    window.addEventListener('keyup', e => { if (map[e.code]) { e.preventDefault(); this.keys.delete(map[e.code]); } });
    window.addEventListener('blur', () => this.keys.clear());
    document.querySelectorAll('[data-control]').forEach(btn => {
      const action = btn.dataset.control;
      const down = e => { e.preventDefault(); btn.classList.add('active'); this.state[action] = true; };
      const up = e => { e.preventDefault(); btn.classList.remove('active'); this.state[action] = false; };
      btn.addEventListener('pointerdown', down);
      ['pointerup','pointercancel','pointerleave'].forEach(ev => btn.addEventListener(ev, up));
    });
  }
  get(name) { return this.state[name] || this.keys.has(name); }
  clear() { this.keys.clear(); Object.keys(this.state).forEach(k => this.state[k] = false); }
}