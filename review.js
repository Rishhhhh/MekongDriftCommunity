const list = document.querySelector('#list');
async function refresh() {
  const rows = await (await fetch('/queue')).json();
  list.replaceChildren();
  if (!rows.length) list.textContent = 'No submissions · Chưa có bài';
  for (const row of rows) {
    const article = document.createElement('article');
    const meta = document.createElement('small');
    meta.textContent = [row.type,row.state,row.id.slice(0,8)].join(' · ');
    const heading = document.createElement('h3');
    heading.textContent = row.title;
    article.append(meta,heading,row.details || row.artist);
    if (row.paint) {
      const swatch = document.createElement('div');
      swatch.className = 'swatch';
      for (const key of ['primary','shade','accent']) {
        const stripe = document.createElement('i');
        stripe.style.backgroundColor = row.paint[key];
        swatch.append(stripe);
      }
      article.append(swatch);
    }
    const reply = document.createElement('textarea');
    reply.placeholder = 'Reply to sender · Trả lời người gửi';
    reply.maxLength = 300;
    reply.value = row.reply || '';
    article.append(reply);
    function action(label,state) {
      if (row.state === state) return;
      const button = document.createElement('button');
      button.textContent = label;
      button.onclick = async () => {
        const response = await fetch('/decision',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({id:row.id,state,reply:reply.value})});
        if (response.ok) await refresh();
        else button.textContent = 'Retry · Thử lại';
      };
      article.append(button);
    }
    if (row.paint) action('Approve · Duyệt','approved');
    action('Close · Đóng','closed');
    action('Reopen · Mở lại','pending');
    list.append(article);
  }
}
document.querySelector('#refresh').onclick = refresh;
refresh();
