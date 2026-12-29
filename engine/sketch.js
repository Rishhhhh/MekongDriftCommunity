// Sketches use an imaginary 20 km square. No user-supplied code or place names.
export function sketch(raw, lang) {
  if (typeof raw !== 'string' || raw.length > 4096) throw Error('Invalid sketch');
  const {points, region} = JSON.parse(raw);
  if (!['delta','karst','highlands','city'].includes(region) ||
      !Array.isArray(points) || points.length < 3 || points.length > 36) throw Error('Invalid route');
  for (const pair of points) {
    if (!Array.isArray(pair) || pair.length !== 2 ||
        !pair.every(n => Number.isInteger(n) && n >= 0 && n <= 100)) throw Error('Invalid position');
  }
  const lengths = [0];
  for (let i=1;i<points.length;i++) {
    const d = Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
    if (d < 3) throw Error('Points too close');
    lengths.push(lengths.at(-1)+d);
  }
  const en = 'My river', vi = 'Sông của tôi';
  return {
    id:'draft', region, en, vi, name:lang === 'vi' ? vi : en,
    points:points.map(([x,y])=>[x*0.0018,(100-y)*0.0018]),
    stops:lengths.map((distance,i)=>({name:(lang==='vi'?'Bến ':'Pier ')+(i+1),f:distance/lengths.at(-1)})),
  };
}
