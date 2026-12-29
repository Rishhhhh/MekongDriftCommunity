import {sketch} from '/engine/sketch.js';

export function setupBuilder(t) {
  const $ = selector => document.querySelector(selector);
  const svg = $('#draw');
  let points = [];
  const serialize = () => JSON.stringify({points,region:$('#region').value});
  function draw() {
    const line = points.map(([x,y])=>[3*x,3*y]);
    svg.querySelector('polyline').setAttribute('points',line.join(' '));
    svg.querySelector('g').replaceChildren(...line.map(([x,y],i)=>{
      const dot = document.createElementNS(svg.namespaceURI,'circle');
      dot.setAttribute('cx',x);
      dot.setAttribute('cy',y);
      dot.setAttribute('r',5);
      dot.setAttribute('fill',i ? '#fff6d7' : '#ffc54c');
      return dot;
    }));
    $('#try').disabled = $('#download').disabled = points.length < 3;
    $('#undo').disabled = !points.length;
    $('#count').textContent = points.length + t(' / 36 piers',' / 36 bến');
  }
  svg.onclick = event => {
    if (points.length >= 36) return;
    const p = new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const x = Math.round(p.x/3), y = Math.round(p.y/3);
    if ([x,y].some(n=>n<0 || n>100)) return;
    const prev = points.at(-1);
    if (prev && Math.hypot(x-prev[0],y-prev[1])<3) return;
    points.push([x,y]);
    draw();
  };
  $('#undo').onclick = () => { points.pop(); draw(); };
  $('#try').onclick = () => {
    sketch(serialize());
    sessionStorage.setItem('draft',serialize());
    location.href='/mekongdrift?draft#river=draft';
  };
  $('#download').onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([serialize()],{type:'application/json'}));
    link.download = 'river.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  };
  $('#upload').onclick = () => $('#routefile').click();
  $('#routefile').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      if (file.size>4096) throw Error();
      const raw = await file.text();
      const route = sketch(raw);
      points = JSON.parse(raw).points;
      $('#region').value = route.region;
      draw();
    } catch { $('#count').textContent=t('Invalid route','Tuyến không hợp lệ'); }
    finally { event.target.value=''; }
  };
  draw();
}
