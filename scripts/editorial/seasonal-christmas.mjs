// Christmas season block per branch: inserted after the hero until the shared expiry, then gone.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {elementRange} from './public-agenda.mjs';

export const christmasStyle='assets/css/seasonal-christmas.css';
export const christmasScript='assets/js/seasonal-christmas.js';
export const christmasVersion='20261128-christmas';

const copy={
  es:{title:'Navidad en<br>Sin Yolanda.',
    body:'Ya estamos listos para la temporada: árbol, luces y mesas navideñas en {branch}.',
    note:'Pronto anunciamos los eventos de la temporada. Síguenos en Instagram para enterarte primero.',
    follow:'Síguenos en Instagram',newTab:' (abre otra pestaña)',
    video:'Recorrido por la decoración navideña de Sin Yolanda {branch}: árbol iluminado, guirnaldas y mesas con caminos rojos.'},
  en:{title:'Christmas at<br>Sin Yolanda.',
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

// Mexican Christmas papel picado: flags cut with a star or a poinsettia, alternating colors.
const flagShape='M0 0H60V66L55 72L50 66L45 72L40 66L35 72L30 66L25 72L20 66L15 72L10 66L5 72L0 66Z';
const star='M30 18L33.5 28.2H44.3L35.6 34.6L38.9 44.8L30 38.5L21.1 44.8L24.4 34.6L15.7 28.2H26.5Z';
const flower=[0,72,144,216,288].map(a=>`<ellipse cx="30" cy="23" rx="4.6" ry="9" transform="rotate(${a} 30 32)"/>`).join('')+'<circle cx="30" cy="32" r="3.2"/>';
const border=[10,20,30,40,50].map(x=>`<rect x="${x-1.6}" y="6.4" width="3.2" height="3.2" transform="rotate(45 ${x} 8)"/>`).join('')+
  [7.5,52.5].map(x=>`<circle cx="${x}" cy="56" r="2"/>`).join('')+'<rect x="18" y="55" width="24" height="2.4" rx="1.2"/>';
const papelDefs=`<svg class="sy-xmas-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>`+
  `<mask id="sy-xmas-cut-star" maskUnits="userSpaceOnUse" x="0" y="0" width="60" height="72"><path d="${flagShape}" style="fill:#fff;stroke:none"/><g style="fill:#000;stroke:none"><path d="${star}" style="fill:#000;stroke:none"/>${border}</g></mask>`+
  `<mask id="sy-xmas-cut-flower" maskUnits="userSpaceOnUse" x="0" y="0" width="60" height="72"><path d="${flagShape}" style="fill:#fff;stroke:none"/><g style="fill:#000;stroke:none">${flower}${border}</g></mask>`+
  `</defs></svg>`;
const tones=['paper','gold','rose','pine'];
// Flags hang in swags between tie points; the cord follows the same curve (units: a 60px flag).
function papelPicado(count=30,perSwag=6,sag=20){
  const pitch=74,drops=[];
  let flags='';
  for(let n=0;n<count;n++){
    const t=((n+0.5)%perSwag)/perSwag,drop=+(sag*4*t*(1-t)).toFixed(2);drops.push(drop);
    const cut=n%2?'flower':'star',tone=tones[n%tones.length];
    flags+=`<li class="sy-xmas-flag sy-xmas-flag--${tone}" style="--i:${n};--drop:${drop}"><svg viewBox="0 0 60 72" aria-hidden="true" focusable="false"><path d="${flagShape}" mask="url(#sy-xmas-cut-${cut})"/></svg></li>`;
  }
  // Cord: tie points at swag boundaries, quadratic sag through each swag's lowest flag.
  const width=count*pitch,swagWidth=perSwag*pitch;let cord=`M0 1`;
  for(let x=0;x<width;x+=swagWidth)cord+=` Q${x+swagWidth/2} ${(sag*2)+1} ${Math.min(x+swagWidth,width)} 1`;
  return `<div class="sy-xmas-papel" aria-hidden="true">${papelDefs}<div class="sy-xmas-string" style="--count:${count}">`+
    `<svg class="sy-xmas-cord" viewBox="0 0 ${width} ${sag*2+4}" preserveAspectRatio="none" focusable="false"><path d="${cord}" style="fill:none;stroke:#fff4deb3;stroke-width:2;vector-effect:non-scaling-stroke"/></svg>`+
    `<ul>${flags}</ul></div></div>`;
}

export function renderChristmasBlock({id,branch,language,expiresAt}){
  const t=copy[language],name=branchNames[id];
  assert.ok(t,'Unsupported language: '+language);
  const fill=value=>value.replaceAll('{branch}',name);
  return `<section class="sy-xmas" id="navidad-${id}" aria-labelledby="navidad-${id}-title" data-christmas-season data-christmas-expires-at="${expiresAt}" style="--xmas-poster:url('/${branch.poster}')">`+
    papelPicado()+
    `<div class="sy-xmas-ambient" aria-hidden="true"><video data-src="/${branch.video}" muted loop playsinline preload="none" tabindex="-1" data-christmas-ambient></video></div>`+
    `<div class="sy-xmas-inner"><div class="sy-xmas-copy"><h2 id="navidad-${id}-title">${t.title}</h2>`+
    `<p class="sy-xmas-body">${fill(t.body)}</p><p class="sy-xmas-note">${t.note}</p>`+
    `<a class="sy-xmas-follow" href="${branch.instagram}" target="_blank" rel="noopener noreferrer">${t.follow}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"></path></svg><span class="sy-xmas-sr">${t.newTab}</span></a></div>`+
    `<figure class="sy-xmas-clip"><video src="/${branch.video}" poster="/${branch.poster}" width="${branch.width}" height="${branch.height}" muted loop playsinline preload="none" controls controlslist="nodownload noremoteplayback" disablepictureinpicture aria-label="${fill(t.video)}" data-christmas-video></video></figure></div>`+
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
