// A local receipt lives only in the submitting browser. Never put it in URLs.
const key = 'mekong.community.receipts';
function load() {
  try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; }
}
export function remember(receipt) {
  try { localStorage.setItem(key, JSON.stringify([receipt,...load()].slice(0,30))); }
  catch { return false; }
  return true;
}
export async function inbox(target, t) {
  const receipts = load();
  if (!receipts.length) return;
  const response = await fetch('/inbox',{method:'POST',headers:{'Content-Type':'application/json'},
    body: JSON.stringify({receipts})});
  if (!response.ok) throw Error();
  const messages = await response.json();
  target.replaceChildren();
  const labels = {pending:t('Pending','Đang chờ'),approved:t('Approved','Đã duyệt'),closed:t('Closed','Đã đóng')};
  for (const {title, state, reply} of messages) {
    const row = document.createElement('article');
    const heading = document.createElement('b');
    heading.textContent = title + ' · ' + labels[state];
    row.append(heading);
    if (reply) {
      const text = document.createElement('p');
      text.textContent = reply;
      row.append(text);
    }
    target.append(row);
  }
}
