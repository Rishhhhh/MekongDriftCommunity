import {readLanguage,languagePicker,phrase} from '/engine/languages.js';
import {rivers} from '/engine/vietnam.js';
import {readPaint} from '/studio/paint.mjs';

import {remember, inbox} from './receipts.mjs';
const $ = selector => document.querySelector(selector);
const code=readLanguage('vi'),lang=code==='vi'?'vi':'en';
const tr=text=>phrase(text,code);
const t=(en,vi)=>lang==='vi'?vi:tr(en);
document.documentElement.lang=code;
try{if(!localStorage.getItem('mekong.lang'))localStorage.setItem('mekong.lang',code)}catch{}
if(lang==='en'){
  document.querySelectorAll('[data-en]').forEach(el=>el.textContent=tr(el.dataset.en));
  document.title=tr('MekongDrift • River club');
}
languagePicker($('#lang'),code);
const select = $('#choice');
for (const river of rivers) select.add(new Option(river[lang],river.id));
function draw() {
  const river = rivers[select.selectedIndex];
  const names = river.stops.map(stop => stop.name);
  $('#ends').textContent = names[0] + ' → ' + names.at(-1);
  $('#stops').textContent = names.join('　›　');
  $('#sail').href = '/mekongdrift#river=' + river.id;
  const xs = river.points.map(p => p[0]), ys = river.points.map(p => p[1]);
  const mid = list => (Math.max(...list) + Math.min(...list))/2;
  const span = list => Math.max(...list) - Math.min(...list);
  const scale = Math.min(416/span(xs),186/span(ys));
  const cx = mid(xs), cy = mid(ys);
  const points = river.points.map(([x,y]) => [230+(x-cx)*scale,113+(cy-y)*scale]);
  const line = $('#line');
  line.replaceChildren();
  function mark(type,attributes) {
    const node = document.createElementNS('http://www.w3.org/2000/svg',type);
    for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,value);
    line.append(node);
  }
  mark('polyline',{points:points.join(' '),fill:'none',stroke:'#79e8d2','stroke-width':4,'stroke-linejoin':'round'});
  for (const [x,y] of [points[0],points.at(-1)]) mark('circle',{cx:x,cy:y,r:8,fill:'#ffc54c'});
}
select.onchange = draw;
draw();

$('#replay').onclick = () => {
  $('dialog').showModal();
  $('video').play().catch(()=>{});
};
$('#close').onclick = () => $('dialog').close();
$('dialog').onclose = () => $('video').pause();

function card({title,artist,paint}) {
  const button = document.createElement('button');
  button.className = 'skin';
  const colours = document.createElement('div');
  colours.className = 'swatch';
  for (const key of ['primary','shade','accent']) {
    const stripe = document.createElement('i');
    stripe.style.backgroundColor = paint[key];
    colours.append(stripe);
  }
  const credit = document.createElement('span');
  credit.textContent = artist + t('　·　Try on →','　·　Thử màu →');
  button.append(colours,title,credit);
  button.onclick = () => {
    sessionStorage.setItem('studio.paint', JSON.stringify(paint));
    location.href = '/studio/';
  };
  $('#gallery').append(button);
}
function preset(title,primary,shade,accent) {
  card({title,artist:'MekongDrift',paint:{version:1,primary,shade,accent}});
}
preset('Bình minh','#ee6122','#76162c','#ffda73');
preset('Lục bình','#8b69e8','#332664','#65e9b4');
preset('Nước lớn','#10ae9d','#07404c','#ffc85a');
async function gallery() {
  const response = await fetch('/gallery');
  for (const entry of await response.json()) {
    card({...entry,paint:readPaint(JSON.stringify(entry.paint))});
  }
}
gallery().catch(()=>$('#gallery').append(t('Gallery offline','Không tải được bộ sưu tập')));
$('#report').onsubmit = async event => {
  event.preventDefault();
  const form = event.target;
  form.querySelector('button').disabled = true;
  try {
    const result = await fetch('/submit',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(Object.fromEntries(new FormData(form)))});
    if (!result.ok) throw Error();
    form.reset();
    const {receipt} = await result.json();
    $('output').textContent = remember(receipt) ? t('Saved locally','Đã lưu trên máy') : t('Saved without tracking','Đã lưu, không theo dõi được');
    refresh();
  } catch {
    $('output').textContent = t('Could not save. Check the fields.','Không lưu được. Kiểm tra lại thông tin.');
  } finally { form.querySelector('button').disabled = false; }
};

async function refresh() {
  const list = $('#inbox');
  try {
    await inbox(list,t);
    if (!list.childElementCount) list.textContent = t('No submissions in this browser.','Chưa có bài gửi từ trình duyệt này.');
  } catch { list.textContent = t('Cannot load replies.','Không tải được phản hồi.'); }
}
$('#refresh').onclick = refresh;
refresh();

import {setupBuilder} from './builder.js';
setupBuilder(t);
