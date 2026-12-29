import assert from 'node:assert/strict';
import {market,deal} from '../engine/exchange.js';
for(const country of ['vn','kh','la','th']){
 const c={river:{id:country,country},marketStop:{name:'pier'}};
 const save={credits:0};
 assert(!deal(save,c,true));assert(!deal(save,c,false));
 save.credits=100;
 for(let i=0;i<4;i++)assert(deal(save,c,true));
 assert(!deal(save,c,true));assert.equal(c.cargo,4);
 const copy=JSON.parse(JSON.stringify(save));
 assert(deal(save,c,false));assert.equal(save.credits,100);
 assert(!deal(save,c,false));
 for(const dest of ['vn','kh','la','th']){
   if(country===dest)continue;
   const other={river:{id:dest,country:dest},marketStop:{name:'other'}};
   const value=market(copy,other).total;
   assert(copy.credits+value>100);other.flood=.8;
   assert.equal(market(copy,other).total,value+8);
 }
}
console.log('PASS four origins, cargo limit, no overdraft, 12 regional quotes and flood demand');
