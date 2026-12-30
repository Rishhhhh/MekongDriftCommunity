// A design is a bounded set of visual choices. It never supplies race stats.
export const channels = ['primary', 'shade', 'accent'];
export const profiles = ['swift','dart','barge'];

export function readPaint(text) {
  if (typeof text !== 'string' || text.length > 512) throw Error('Expected a small boat file.');
  const data = JSON.parse(text);
  const original = data?.version === 1;
  if ((!original && data?.version !== 2) ||
      Object.keys(data).length !== (original ? 4 : 7) ||
      !channels.every(key => Object.hasOwn(data, key) &&
        typeof data[key] === 'string' && /^#[0-9a-f]{6}$/i.test(data[key]))) {
    throw Error('Check the file version and three six-digit hex colours.');
  }
  if (!original && (!profiles.includes(data.profile) ||
      !Number.isInteger(data.bow) || Math.abs(data.bow) > 10 ||
      ![0,1,2].includes(data.trim))) throw Error('Unknown hull detail.');
  return Object.freeze(data);
}

export function colours(paint) {
  return channels.map(key => Number.parseInt(paint[key].slice(1), 16));
}
