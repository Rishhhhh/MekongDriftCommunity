import {readPaint, colours} from '../studio/paint.mjs';

export function trialPaint() {
  if (location.hash !== '#paint') return;
  try {
    const design = readPaint(sessionStorage.getItem('trial'));
    const palette = colours(design);
    return design.version === 1 ? palette : {...design, palette};
  } catch { return undefined; }
}

import {unpack} from './life.js';
import {rivers} from './vietnam.js';
export function arrive(atlas) {
  const jump = location.hash.slice(1);
  if(jump.startsWith('village=')){
    const pick=unpack(jump.slice(8),rivers);
    if(!pick)return;
    atlas.open(pick.r.id,pick.port,pick.style);
    const job=document.querySelector('#job');
    job.value=pick.job;job.onchange();
  }
  else if (jump.startsWith('river=')) {
    const [id,stop,activity]=jump.slice(6).split('/');
    atlas.open(id,Number(stop));
    const jobs=document.querySelector('#job');
    if(activity==='rapids'&&jobs.querySelector('option[value="rapids"]')){
      jobs.value=activity;
      jobs.onchange();
    }
  }
  else if (jump === 'lesson') document.querySelector('#learn').click();
  else if (jump === 'watch' || jump === 'race') {
    document.querySelector('#online').click();
    if (jump === 'watch') document.querySelector('#watch').click();
  }
}
