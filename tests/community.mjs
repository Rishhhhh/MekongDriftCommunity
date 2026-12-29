import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {openQueue} from '../queue.mjs';
import {rivers,links} from '../engine/vietnam.js';
import {makeTrip,continuation} from '../engine/tour.js';

const tmp = mkdtempSync(join(tmpdir(),'mekong-inbox-'));
let q = openQueue(tmp);
const paint = {version:1, primary:'#ff0022', shade:'#221111', accent:'#00ffee'};
const design = {type:'paint', artist:'Lan', title:'Lotus', paint, original:true};
assert.throws(()=>q.submit({...design,original:false}));
assert.throws(()=>q.submit({...design,paint:{...paint,engine:2}}));
const {id,receipt} = q.submit(design);
assert.deepEqual(q.gallery(),[]);
q.decide({id,state:'approved',reply:'Great work'});
q = openQueue(tmp);
assert.deepEqual(q.gallery(),[{id,paint,title:design.title,artist:design.artist}]);
assert.deepEqual(q.inbox({receipts:[id]}),[]);
assert.equal(q.inbox({receipts:[receipt]})[0].reply,'Great work');
q.decide({id,state:'closed'});
const ticket=q.submit({type:'support',title:'Help',details:'private report'});
assert.throws(()=>q.decide({id:ticket.id,state:'approved'}));
assert.deepEqual(q.gallery(),[]);
console.log('PASS queue persistence, approval, removal, field restrictions, private replies');
assert.equal(new Set(rivers.map(r=>r.id)).size,rivers.length);
for(const river of rivers){
  const a=makeTrip(river), b=makeTrip(river,1,-1);
  assert.equal(a.length,b.length);
  for(let i=0;i<=100;i++){
    const d=a.length*i/100;
    assert(Math.abs(a.center(d)+b.center(a.length-d))<1e-5);
  }
  for(const stop of river.stops) assert(stop.f>=0 && stop.f<=1);
}
for(const {from,to} of links){
  const river=rivers.find(r=>r.id===from);
  const next=continuation({river,sign:1});
  assert.equal(next.id,to);
  assert.equal(continuation({river:next,sign:-1}),river);
}
console.log('PASS',rivers.length,'reversible river sections and',links.length,'connections');
