import {randomUUID} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync, renameSync} from 'node:fs';
import {join} from 'node:path';
import {readPaint} from './studio/paint.mjs';

function field(value, max) {
  if (typeof value !== 'string' || !value.trim() || value.length > max ||
      /[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/u.test(value)) throw Error('text');
  return value.trim().normalize('NFC');
}

// Only the locally approved palette and its public credit can leave the queue.
export function openQueue(folder) {
  mkdirSync(folder, {recursive: true, mode: 0o700});
  const file = join(folder, 'review.json');
  let rows = [];
  try { rows = JSON.parse(readFileSync(file, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (!Array.isArray(rows)) throw Error('Invalid queue');
  function commit(next) {
    writeFileSync(file + '.tmp', JSON.stringify(next), {mode: 0o600, flush: true});
    renameSync(file + '.tmp', file);
    rows = next;
  }
  return {
    gallery: () => rows.filter(r => r.type === 'paint' && r.state === 'approved')
      .map(({id,title,artist,paint}) => ({id,title,artist,paint})),
    list: () => structuredClone(rows),
    submit(input) {
      if (rows.length >= 500 || !['paint','river','support'].includes(input.type)) throw Error('queue');
      const row = {id: randomUUID(), receipt: randomUUID(), type: input.type, title: field(input.title, 64),
        created: new Date().toISOString(), state: 'pending'};
      if (row.type === 'paint') {
        if (input.original !== true) throw Error('rights');
        row.artist = field(input.artist, 32);
        row.paint = readPaint(JSON.stringify(input.paint));
      } else {
        row.details = field(input.details, 600);
      }
      commit([row,...rows]);
      return {id: row.id, receipt: row.receipt};
    },
    inbox({receipts}) {
      if (!Array.isArray(receipts) || receipts.length > 30) throw Error('receipts');
      return rows.filter(row => row.receipt && receipts.includes(row.receipt))
        .map(({title,state,reply}) => ({title,state,reply}));
    },
    decide({id, state, reply}) {
      const item = rows.find(r => r.id === id);
      if (!item || !['closed', 'pending', ...(item.type === 'paint' ? ['approved'] : [])].includes(state)) throw Error('decision');
      const response = reply ? field(reply, 300) : item.reply;
      commit(rows.map(r => r.id === id ? {...r,state,reply:response} : r));
      return {state};
    }
  };
}
