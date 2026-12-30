// Deterministic handoff from public source to a separate private release operator.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
const git=(...args)=>execFileSync('git',args,{maxBuffer:32*1024*1024});
const line=(...args)=>git(...args).toString().trim();
const sha=line('rev-parse','HEAD');
let base=process.env.PREVIOUS;
if(!base || /^0+$/.test(base)) base=line('rev-list','--max-parents=0',sha).split('\n')[0];
if(!/^[a-f0-9]{40}$/.test(base)) throw Error('Expected a full base revision');
git('merge-base','--is-ancestor',base,sha);
const paths=['engine','game/vendor','studio/paint.mjs','hub/world.html','hub/world.js','hub/world.css','media/vn.mp3','media/kh.mp3','media/la.mp3','media/th.mp3','NOTICE.md','LICENSE'];
const files=line('ls-tree','-r','--name-only',sha,'--',...paths).split('\n');
for(const path of files){
 if(!/^[a-zA-Z0-9_./-]+$/.test(path)||path.includes('..')||!line('ls-tree',sha,'--',path).startsWith('100644 blob'))throw Error('Review file type and name');
}
const bytes=git('archive','--format=tar',sha,'--',...files);
const checksum=createHash('sha256').update(bytes).digest('hex');
const changes=line('diff','--name-only',base,sha).split('\n').filter(Boolean);
const coupled=changes.some(name=>/^engine\/(course|legacy|ghost|rooms|drift|controls|pedals|race-net)\./.test(name));
const revisions=line('log','--format=%h %s',base+'..'+sha);
mkdirSync('candidate',{recursive:true});
writeFileSync('candidate/source.tar',bytes);
writeFileSync('candidate/SHA256SUMS',checksum+'  source.tar\n');
writeFileSync('candidate/revision.json',JSON.stringify({sha,base,checksum,changes,coupled},null,2));
writeFileSync('candidate/NOTES.md','# Candidate '+sha+'\n\n'+(coupled?'Review client, referee and replay compatibility together.':'Review affected surfaces.')+'\n\n'+revisions.split('\n').map(subject=>'    '+subject).join('\n')+'\n');
console.log(sha,files.length,'files',checksum);
