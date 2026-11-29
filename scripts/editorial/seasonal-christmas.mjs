// Christmas season block per branch: inserted after the hero until the shared expiry, then gone.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {elementRange} from './public-agenda.mjs';

export const christmasStyle='assets/css/seasonal-christmas.css';
export const christmasScript='assets/js/seasonal-christmas.js';
export const christmasVersion='20261128-christmas';

const copy={
  es:{eyebrow:'Temporada navideña',title:'Navidad en<br>Sin Yolanda.',
    body:'Ya estamos listos para la temporada: árbol, luces y mesas navideñas en {branch}.',
    note:'Pronto anunciamos los eventos de la temporada. Síguenos en Instagram para enterarte primero.',
    follow:'Síguenos en Instagram',newTab:' (abre otra pestaña)',
    video:'Recorrido por la decoración navideña de Sin Yolanda {branch}: árbol iluminado, guirnaldas y mesas con caminos rojos.'},
  en:{eyebrow:'Holiday season',title:'Christmas at<br>Sin Yolanda.',
    body:'We are ready for the season: the tree, the lights and holiday tables at {branch}.',
    note:'Holiday events coming soon. Follow us on Instagram to hear first.',
    follow:'Follow us on Instagram',newTab:' (opens a new tab)',
    video:'A walk through the Christmas decor at Sin Yolanda {branch}: a lit tree, garlands and tables with red runners.'},
};
const branchNames={'the-woodlands':'The Woodlands'};

export function loadChristmas(root){
  const path=resolve(root,'scripts/editorial/christmas-2026.json');
  if(!existsSync(path))return null;
  const config=JSON.parse(readFileSync(path,'utf8'));
  assert.equal(config.version,1);assert.equal(config.authorizer,'Luis');
  assert.ok(Number.isFinite(Date.parse(config.publishFrom))&&Date.parse(config.publishFrom)<Date.parse(config.expiresAt));
  for(const [id,branch] of Object.entries(config.branches)){
    assert.ok(branchNames[id],'Unknown Christmas branch: '+id);
    assert.match(branch.instagram,/^https:\/\/www\.instagram\.com\/[a-z0-9._]+\/$/);
    for(const asset of [branch.video,branch.poster])assert.ok(existsSync(resolve(root,asset)),'Missing Christmas asset: '+asset);
  }
  return config;
}

export function renderChristmasBlock({id,branch,language,expiresAt}){
  const t=copy[language],name=branchNames[id];
  assert.ok(t,'Unsupported language: '+language);
  const fill=value=>value.replaceAll('{branch}',name);
  return `<section class="sy-xmas" id="navidad-${id}" aria-labelledby="navidad-${id}-title" data-christmas-season data-christmas-expires-at="${expiresAt}">`+
    `<div class="sy-xmas-copy"><p class="sy-xmas-eyebrow">${t.eyebrow}</p><h2 id="navidad-${id}-title">${t.title}</h2>`+
    `<p class="sy-xmas-body">${fill(t.body)}</p><p class="sy-xmas-note">${t.note}</p>`+
    `<a class="sy-xmas-follow" href="${branch.instagram}" target="_blank" rel="noopener noreferrer">${t.follow}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"></path></svg><span class="sy-xmas-sr">${t.newTab}</span></a></div>`+
    `<figure class="sy-xmas-clip"><video src="/${branch.video}" poster="/${branch.poster}" width="${branch.width}" height="${branch.height}" muted loop playsinline preload="none" controls controlslist="nodownload noremoteplayback" disablepictureinpicture aria-label="${fill(t.video)}" data-christmas-video></video></figure>`+
    `</section>`;
}

export function projectChristmas(root,inputFiles,now){
  const config=loadChristmas(root),files=new Map(inputFiles);
  if(!config)return {files,metadata:null};
  const instant=Date.parse(now??new Date().toISOString());
  assert.ok(Number.isFinite(instant));
  const started=instant>=Date.parse(config.publishFrom);
  const active=started&&instant<Date.parse(config.expiresAt);
  if(active)for(const [id,branch] of Object.entries(config.branches))for(const [file,language] of Object.entries(branch.files)){
    let html=files.get(file)??readFileSync(resolve(root,file),'utf8');
    assert.ok(!html.includes('data-christmas-season'),'Project Christmas once: '+file);
    const hero=elementRange(html,'section',branch.heroId);assert.ok(hero,'Missing hero in '+file);
    html=html.slice(0,hero.end)+renderChristmasBlock({id,branch,language,expiresAt:config.expiresAt})+html.slice(hero.end);
    html=html.replace('</head>',`<link rel="stylesheet" href="/${christmasStyle}?v=${christmasVersion}"></head>`)
      .replace('</body>',`<script defer src="/${christmasScript}?v=${christmasVersion}"></script></body>`);
    files.set(file,html);
  }
  return {files,metadata:{active,expiresAt:config.expiresAt,nextTransitionAt:started?(active?config.expiresAt:null):config.publishFrom}};
}
