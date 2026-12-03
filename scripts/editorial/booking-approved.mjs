import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {refineBooking,validateWidget} from './booking-refinements.mjs';
const hash=value=>createHash('sha256').update(value).digest('hex');
export function loadApprovedBooking(root) {
  const path=resolve(root,'scripts/editorial/approved-booking.json');
  if(!existsSync(path))return null;
  const approval=JSON.parse(readFileSync(path,'utf8'));
  assert.equal(approval.version,1);assert.equal(approval.authorizer,'Luis');
  assert.ok(approval.authorization.trim()&&Number.isFinite(Date.parse(approval.approvedAt)));
  assert.deepEqual(approval.branches,['houston']);
  // Later branches keep their own authorization and start date, so Houston's history stays exact.
  if(approval.extension){
    const extra=approval.extension;
    assert.equal(extra.authorizer,'Luis');assert.ok(extra.authorization.trim());
    assert.ok(Date.parse(extra.approvedAt)>Date.parse(approval.approvedAt));
    assert.ok(extra.branches.length&&!extra.branches.some(slug=>approval.branches.includes(slug)));
  }
  const manifest=JSON.parse(readFileSync(resolve(root,'scripts/public-manifest.json'),'utf8'));
  const required=['assets/css/opentable-review.css','assets/js/opentable-review.js','assets/css/branch-motion-review.css','assets/js/branch-motion-review.js'];
  assert.deepEqual(Object.keys(approval.assets).sort(),required.sort());
  for(const[file,expected]of Object.entries(approval.assets)){
    assert.ok(manifest.assets.includes(file));
    assert.equal(hash(readFileSync(resolve(root,file))),expected,'Booking asset differs from the reviewed preview');
  }
  for(const[file,expected]of Object.entries(approval.inputs))
    assert.equal(hash(readFileSync(resolve(root,file))),expected,'Approved booking input changed');
  const config=JSON.parse(readFileSync(resolve(root,'scripts/editorial/opentable-review.json'),'utf8'));
  validateWidget(config);
  return {approval,config};
}
export function projectApprovedBooking(root,inputFiles,now=new Date().toISOString()) {
  const loaded=loadApprovedBooking(root),files=new Map(inputFiles);
  if(!loaded)return {files};
  const instant=Date.parse(now);assert.ok(Number.isFinite(instant));
  const extra=loaded.approval.extension;
  const branches=[...loaded.approval.branches,...(extra&&instant>=Date.parse(extra.approvedAt)?extra.branches:[])];
  for(const slug of branches) {
    const branch=loaded.config.branches.find(b=>b.slug===slug);assert.ok(branch);
    for(const language of ['es','en']) {
      const file=language==='es'?slug+'.html':'en/'+slug+'/index.html';
      files.set(file,refineBooking(files.get(file)??readFileSync(resolve(root,file),'utf8'),branch,language));
    }
  }
  return {files,metadata:{version:1,branches,approvedAt:loaded.approval.approvedAt}};
}
