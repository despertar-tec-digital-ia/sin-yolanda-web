import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {projectPublicSite} from '../scripts/editorial/public-site.mjs';
import {loadApprovedBooking} from '../scripts/editorial/booking-approved.mjs';

const root=resolve(import.meta.dirname,'..'),commit='a'.repeat(40);
const rids={houston:'1524058','the-woodlands':'1503490','san-antonio':'1484191','el-paso':'1559290'};
const pages=slug=>[[slug+'.html','es-MX'],['en/'+slug+'/index.html','en-US']];

test('every OpenTable branch carries its own widget, language and phone in both editions',()=>{
  const {files}=projectPublicSite(root,{now:'2026-12-04T18:00:00Z',commit});
  for(const[slug,rid]of Object.entries(rids))for(const[file,lang]of pages(slug)){
    const html=files.get(file);
    assert.deepEqual([...html.matchAll(/data-opentable-pilot="(\d+)"/g)].map(m=>m[1]),[rid],file);
    const loader=new URL(html.match(/data-booking-loader="([^"]+)"/)[1].replaceAll('&amp;','&'));
    assert.equal(loader.searchParams.get('rid'),rid);assert.equal(loader.searchParams.get('lang'),lang);
    for(const other of Object.values(rids))if(other!==rid)assert.ok(!html.includes('rid='+other)&&!html.includes('restref='+other),file+' never mixes branches');
    const phone=html.match(/class="ve-phone"[^>]*href="(tel:\+\d+)"/)[1];
    assert.ok(html.match(/sy-booking-foot[\s\S]*?<\/section>/)[0].includes(phone),file);
    // The provider script is never part of the page: the controller loads it on demand.
    assert.doesNotMatch(html,/<script[^>]+src="https:\/\/www\.opentable\.com/);
  }
});

test('a branch that links to OpenTable cannot be left without its widget',()=>{
  const {files}=projectPublicSite(root,{now:'2026-12-04T18:00:00Z',commit});
  const manifest=JSON.parse(readFileSync(resolve(root,'scripts/public-manifest.json'),'utf8'));
  for(const page of manifest.pages){
    const html=files.get(page)??readFileSync(resolve(root,page),'utf8');
    if(!/<body[^>]*data-branch="/.test(html)||!html.includes('class="hh-hero"'))continue;
    if(/href="https:\/\/www\.opentable\.com\//.test(html))assert.match(html,/data-opentable-pilot="\d+"/,page+' needs its OpenTable widget');
  }
});

test('earlier releases stay Houston-only until the later authorization',()=>{
  const {approval}=loadApprovedBooking(root);
  assert.deepEqual([...approval.branches,...approval.extension.branches].sort(),Object.keys(rids).sort());
  const before=projectPublicSite(root,{now:'2026-12-03T22:00:00Z',commit}).files;
  for(const slug of approval.extension.branches)for(const[file]of pages(slug))assert.doesNotMatch(before.get(file),/data-opentable-pilot/);
  assert.match(before.get('houston.html'),/data-opentable-pilot="1524058"/);
});
