import assert from 'node:assert/strict';
import {createBoat, previewPaint} from '../engine/boats.js';
import {readPaint, colours} from './paint.mjs';

const sample = {version:1, primary:'#10ae9d', shade:'#07404c', accent:'#ffc85a'};
const paint = readPaint(JSON.stringify(sample));
assert.deepEqual(colours(paint), [0x10ae9d, 0x07404c, 0xffc85a]);
for (const key of ['price','engine','hull','credits','owner','script','url','__proto__']) {
  assert.throws(() => readPaint(JSON.stringify({...sample, [key]:1})));
}
for (const invalid of [null, {}, [], {...sample, version:2}, {...sample, primary:['#000000']},
  {...sample, shade:'#fff'}, {...sample, accent:'transparent'}]) {
  assert.throws(() => readPaint(JSON.stringify(invalid)));
}
assert.throws(() => readPaint(' '.repeat(513)));

function meshes(boat) {
  const result = [];
  boat.traverse(part => {
    if (part.isMesh) result.push(part.geometry);
  });
  return result;
}
const stock = meshes(createBoat());
const painted = meshes(previewPaint(...colours(paint)));
assert.equal(stock.length, painted.length);
assert(stock.length > 0);
assert.notDeepEqual(stock[0].attributes.color.array, painted[0].attributes.color.array);
for (const [i, mesh] of stock.entries()) {
  assert.deepEqual(mesh.attributes.position.array, painted[i].attributes.position.array);
  assert.deepEqual(mesh.index?.array, painted[i].index?.array);
}
console.log('PASS paint format, rejected fields and unchanged Swift mesh positions and indices');

const shape = {...sample, version:2, profile:'dart', trim:1, bow:10};
for (const invalid of [{bow:11},{trim:3},{profile:'trade'},{speed:3},{bow:0.4},{engine:2}]) {
  assert.throws(()=>readPaint(JSON.stringify({...shape,...invalid})));
}
function hull(bow) {
  const design = readPaint(JSON.stringify({...shape,bow}));
  return meshes(createBoat({}, {...design,palette:colours(design)}))[0].attributes.position.array;
}
const high = hull(10), low = hull(-10);
assert.notDeepEqual(high, low);
assert(high.every((x,i)=>Number.isFinite(x) && (Math.abs(x-low[i]) < (i%3===1 ? .25 : .005))));
console.log('PASS bounded bow geometry, visual profiles and forbidden stats');
