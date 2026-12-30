import * as T from '/game/vendor/three.module.min.js';
import {createBoat} from '/engine/boats.js';
import {channels, colours, readPaint} from './paint.mjs';

import {remember} from '/hub/receipts.mjs';
const find = selector => document.querySelector(selector);
const canvas = find('canvas');
const status = find('[role=status]');
const renderer = new T.WebGLRenderer({canvas, alpha: true, antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(34, 1, 0.1, 80);
const sun = new T.DirectionalLight(0xffe6bc, 2.4);
sun.position.set(4, 8, -4);
scene.add(sun, new T.HemisphereLight(0xfff9ec, 0x95d2df, 1.9));

let boat;
function render() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  const distance = Math.max(8.5, 15.6 / camera.aspect);
  camera.position.set(0, distance * 0.37, -distance);
  camera.lookAt(0, 0.32, 0);
  boat.rotation.y = Number(find('#turn').value) * Math.PI / 180;
  renderer.render(scene, camera);
}

function selection() {
  const paint = {version: 2, profile: find('#profile').value,
    trim: Number(find('#trim').value), bow: Number(find('#bow').value)};
  for (const key of channels) paint[key] = find('#' + key).value;
  return readPaint(JSON.stringify(paint));
}

function repaint() {
  if (boat) {
    scene.remove(boat);
    boat.traverse(part => {
      if (!part.isMesh) return;
      part.geometry.dispose();
      part.material.dispose();
    });
  }
  boat = new T.Group();
  const design = selection();
  find('header span').textContent = design.profile.toUpperCase() + ' / ' +
    (localStorage.getItem('mekong.lang') === 'en' ? 'LOCAL' : 'TRÊN MÁY');
  const model = createBoat({}, {...design, palette: colours(design)});
  // Rotate around the whole craft, including the long drive shaft.
  model.position.z = -new T.Box3().setFromObject(model).getCenter(new T.Vector3()).z;
  boat.add(model);
  scene.add(boat);
  render();
}

const original = selection();
function use(paint) {
  find('#profile').value = paint.profile ?? 'swift';
  find('#trim').value = paint.trim ?? 0;
  find('#bow').value = paint.bow ?? 0;
  for (const key of channels) find('#' + key).value = paint[key];
  repaint();
}
find('#turn').oninput = render;
find('section').onchange = repaint;
find('fieldset').onchange = repaint;
find('#reset').onclick = () => {
  use(original);
  status.textContent = t('Original boat restored.','Đã khôi phục màu gốc.');
};
const picker = find('input[type=file]');
find('#open').onclick = () => picker.click();
picker.onchange = async () => {
  const file = picker.files[0];
  if (!file) return;
  try {
    if (file.size > 512) throw Error();
    use(readPaint(await file.text()));
    status.textContent = t('Boat loaded.','Đã mở mẫu.');
  } catch {
    status.textContent = t('Invalid boat file. Your colours are unchanged.','Tệp không hợp lệ. Màu vẫn giữ nguyên.');
  } finally {
    picker.value = '';
  }
};
find('#save').onclick = () => {
  const data = new Blob([JSON.stringify(selection(), null, 2)], {type: 'application/json'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(data);
  link.download = 'mekong-boat.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
};
repaint();
new ResizeObserver(render).observe(canvas);

const en = localStorage.getItem('mekong.lang') === 'en';
const t = (english, vietnamese) => en ? english : vietnamese;
document.documentElement.lang = t('en','vi');
if (!en) {
  find('h1').textContent = 'Xưởng thuyền';
  document.querySelectorAll('fieldset label').forEach((label,i) =>
    label.firstChild.nodeValue = ['Dáng','Viền','Độ cao mũi'][i]);
  [...find('#trim').options].forEach((o,i) => o.textContent=['Sọc','Vàng','Đen'][i]);
  find('#turn').setAttribute('aria-label','Xoay thuyền');
  canvas.setAttribute('aria-label','Mẫu thuyền');
  document.querySelectorAll('section label').forEach((label,i) =>
    label.firstChild.nodeValue = ['Thân','Màu tối','Sọc'][i]);
  find('#reset').textContent = 'Đặt lại';
  find('#open').textContent = 'Mở mẫu';
  find('#save').textContent = 'Lưu mẫu ↓';
  find('#tryPaint').textContent = 'Thử đua đơn →';
  find('#send').textContent = 'Gửi duyệt';
  find('#submit').textContent = 'Lưu trên máy';
  status.textContent = 'Kéo thanh trượt để xoay thuyền. Mẫu sơn chỉ lưu trên máy này.';
}
const form = find('form');
form.elements.title.placeholder = t('Design name','Tên mẫu');
form.elements.artist.placeholder = t('Artist alias','Bút danh');
find('#rights').textContent = t('My original design. Show in this local gallery if approved.',
  'Tôi tự thiết kế mẫu này và đồng ý trưng bày trên máy sau khi duyệt.');
const draft = sessionStorage.getItem('studio.paint');
if (draft) {
  sessionStorage.removeItem('studio.paint');
  try { use(readPaint(draft)); } catch { use(original); }
}
find('#tryPaint').onclick = () => {
  sessionStorage.setItem('trial',JSON.stringify(selection()));
  location.href = '/mekongdrift#paint';
};
find('#send').onclick = () => {
  form.hidden = !form.hidden;
  if (!form.hidden) form.elements.title.focus();
};
form.onsubmit = async event => {
  event.preventDefault();
  find('#submit').disabled = true;
  try {
    const response = await fetch('/submit',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({type:'paint',original:form.querySelector('input[type=checkbox]').checked,
        ...Object.fromEntries(new FormData(form)),paint:selection()})});
    if (!response.ok) throw Error();
    form.reset();
    const {receipt} = await response.json();
    find('output').textContent = remember(receipt) ? t('Pending local review','Chờ duyệt trên máy') : t('Saved without tracking','Đã lưu, không theo dõi được');
  } catch { find('output').textContent = t('Check the fields and retry.','Kiểm tra và thử lại.'); }
  finally { find('#submit').disabled = false; }
};
document.body.dataset.ready = 'yes';
