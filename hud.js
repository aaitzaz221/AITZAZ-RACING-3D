export class HUD {
  constructor(){this.speed=document.querySelector('#speed');this.fill=document.querySelector('#speed-fill');this.gear=document.querySelector('#gear');this.rpm=document.querySelector('#rpm');this.distance=document.querySelector('#distance');this.drift=document.querySelector('#drift-score');this.nitro=document.querySelector('#nitro-fill');}
  update(car){
    const s=Math.abs(car.speed),km=Math.round(s*3.6);
    this.speed.textContent=String(km).padStart(3,'0');this.fill.style.width=Math.min(100,km/280*100)+'%';
    this.gear.textContent=car.speed<0?'R':String(Math.max(1,Math.min(6,Math.floor(s/10)+1)));
    this.rpm.textContent=String(Math.round(900+(s%16)*350+(car.slip*500)));
    this.distance.textContent=(car.distance/1000).toFixed(2)+' KM';
    this.drift.textContent=String(car.driftScore).padStart(4,'0');
    this.nitro.style.width=car.nitro+'%';
  }
}