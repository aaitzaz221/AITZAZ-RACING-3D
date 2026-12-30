export class Controls {
  constructor(){ this.keys = new Set(); this.touch = new Set(); this.map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'accelerate',KeyW:'accelerate',ArrowDown:'brake',KeyS:'brake',Space:'handbrake',ShiftLeft:'nitro',ShiftRight:'nitro'};
    addEventListener('keydown',e=>{if(this.map[e.code]){e.preventDefault();this.keys.add(this.map[e.code]);}});
    addEventListener('keyup',e=>{if(this.map[e.code])this.keys.delete(this.map[e.code]);});
    document.querySelectorAll('[data-control]').forEach(b=>{const k=b.dataset.control;const on=e=>{e.preventDefault();this.touch.add(k);b.classList.add('active');};const off=e=>{e.preventDefault();this.touch.delete(k);b.classList.remove('active');};b.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(t=>b.addEventListener(t,off));});
  }
  down(k){return this.keys.has(k)||this.touch.has(k)} clear(){this.keys.clear();this.touch.clear();document.querySelectorAll('.control-button').forEach(b=>b.classList.remove('active'));}
}
