export const channels = ['primary', 'shade', 'accent'];

// Accept a small data file, never a mesh, script, price or inventory claim.
export function readPaint(text) {
  if (typeof text !== 'string' || text.length > 512) throw Error('Expected a small paint file.');
  const data = JSON.parse(text);
  if (data?.version !== 1 || Object.keys(data).length !== 4 ||
      !channels.every(key => Object.hasOwn(data, key) &&
        typeof data[key] === 'string' && /^#[0-9a-f]{6}$/i.test(data[key]))) {
    throw Error('Use version 1 and exactly three six-digit hex colours.');
  }
  return Object.freeze({version: 1, primary: data.primary, shade: data.shade, accent: data.accent});
}

export function colours(paint) {
  return channels.map(key => Number.parseInt(paint[key].slice(1), 16));
}
