// Drive codes keep the original -1,0,1 steering protocol at full throttle.
// Adding 3 selects half power, adding 6 requests a controlled stop.
export function pedals(enabled, changed, language) {
  const brake = document.querySelector('#brake');
  const gas = document.querySelector('#gas');
  const labels = ({
    vi: ['Phanh','Đi','Chậm','Nhanh'], km: ['ហ្វ្រាំង','ទៅ','យឺត','លឿន'],
    th: ['เบรก','ไป','ช้า','เร็ว'], lo: ['ເບຣກ','ໄປ','ຊ້າ','ໄວ']
  })[language] || ['Brake','Go','Slow','Fast'];
  let power = 0;
  function set(value) {
    power = value;
    brake.textContent = labels[0];
    brake.setAttribute('aria-pressed', String(power === 6));
    gas.textContent = labels[power === 6 ? 1 : power === 3 ? 3 : 2];
    gas.classList.toggle('resume', power === 6);
    changed();
  }
  brake.onclick = () => set(6);
  gas.onclick = () => set(power === 0 ? 3 : 0);
  window.addEventListener('keydown', e => {
    if (!enabled() || e.repeat || e.target.closest('input,textarea,select,dialog,aside')) return;
    if (e.code === 'Space' || e.code === 'KeyS' || e.code === 'ArrowDown') set(6);
    else if (e.code === 'KeyW' || e.code === 'ArrowUp') set(0);
    else if (e.code === 'KeyX') set(3);
    else return;
    e.preventDefault();
  });
  return {encode: direction => direction + (enabled() ? power : 0), reset: () => set(0)};
}
