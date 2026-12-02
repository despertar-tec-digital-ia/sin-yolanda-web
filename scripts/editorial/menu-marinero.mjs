// Menu Marinero (USA, December 2026): one more menu group inside each open USA branch's existing digital menu.
// Dish names and prices exactly as printed; Spanish menus carry DDTIA-translated descriptions.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {elementRange} from './public-agenda.mjs';
import {escapeHtml as esc} from './branch-agenda.mjs';

export const marineroStyle='assets/css/menu-marinero.css';
export const marineroVersion='20261201-menu-marinero';
export const polishStyle='assets/css/menu-text-polish.css';
export const polishScript='assets/js/menu-search-polish.js';
const sectionKeys=['tostadas','hot','oysters'];
const navLabel={es:'Marinero',en:'Marinero'};

export function loadMarinero(root){
  const path=resolve(root,'scripts/editorial/menu-marinero.json');
  if(!existsSync(path))return null;
  const config=JSON.parse(readFileSync(path,'utf8'));
  assert.equal(config.version,1);assert.equal(config.authorizer,'Luis');
  assert.ok(Number.isFinite(Date.parse(config.publishFrom)));
  const ids=new Set();
  for(const item of config.items){
    assert.ok(!ids.has(item.id));ids.add(item.id);
    assert.ok(sectionKeys.includes(item.section),item.id);
    assert.ok(item.name&&item.en&&item.es,item.id);
    assert.ok(Boolean(item.price)!==Boolean(item.variants),'Exactly one price form: '+item.id);
    for(const price of [item.price,...(item.variants||[]).map(v=>v[1])].filter(Boolean))assert.match(price,/^\d+(\.\d{2})?$/);
  }
  for(const [file,page] of Object.entries(config.pages)){
    assert.ok(existsSync(resolve(root,file)),'Missing menu page: '+file);
    assert.ok(config.copy[page.language]);
  }
  return config;
}

function renderItem(item,page,t){
  const description=item[page.language];
  const price=item.price?`<p class="sy-mar-price"><span class="local-sr-only">USD </span><span data-price>${item.price}</span></p>`:'';
  const variants=item.variants?`<dl class="sy-mar-variants">${item.variants.map(([label,value])=>`<div><dt>${esc(t.variants[label])}</dt><dd data-price data-variant="${esc(t.variants[label])}">${value}</dd></div>`).join('')}</dl>`:'';
  return `<article id="${page.prefix}-marinero-${item.id}" class="sy-mar-item" data-menu-item data-source-key="menu-marinero-2026-12::${item.id}" data-search="${esc(item.name+' '+description)}">`+
    `<h4 data-name>${esc(item.name)}</h4><p class="sy-mar-desc">${esc(description)}</p>${price}${variants}</article>`;
}

const art=(name,width,height)=>`<img class="sy-mar-art sy-mar-art--${name}" src="/assets/menu-marinero-2026-12/${name}.webp" width="${width}" height="${height}" alt="" aria-hidden="true" loading="lazy" decoding="async">`;
export const marineroArt=[['crab',200,260],['fish',284,270],['shrimp',240,150],['oyster-l',150,120],['oyster-r',150,170]];

// The Menu Marinero keeps its own artwork's look inside every menu: one section, same markup everywhere.
// It keeps the menu's data-menu-* hooks so the page's search and category links treat it like any other group.
export function renderMarinero({config,page}){
  const t=config.copy[page.language];
  const sections=sectionKeys.map(key=>{
    const id=`${page.prefix}-marinero-${key}`;
    const items=config.items.filter(item=>item.section===key).map(item=>renderItem(item,page,t)).join('');
    const title=t.titles[key].map(([text,size])=>`<span class="sy-mar-t-${size}">${esc(text)}</span>`).join(' ');
    return `<section id="${id}" class="sy-mar-sec sy-mar-sec--${key}" data-menu-section aria-labelledby="${id}-heading">`+
      `<div class="sy-mar-side"><h3 id="${id}-heading" aria-label="${esc(t.sections[key])}">${title}</h3>${key==='tostadas'?art('fish',284,270):''}</div>`+
      `<div class="sy-mar-items">${items}</div>${key==='hot'?art('shrimp',240,150):''}</section>`;
  }).join('');
  return `<section id="marinero" class="sy-mar" data-menu-group data-menu-marinero aria-labelledby="marinero-heading">`+
    `<div class="sy-mar-inner">${art('crab',200,260)}`+
    `<header class="sy-mar-head"><p class="sy-mar-brand">Sin Yolanda</p><h2 id="marinero-heading">${t.groupLabel}</h2></header>${sections}`+
    `<aside class="sy-mar-notice">${art('oyster-l',150,120)}<div><p>${t.notice}</p><p>${t.parties}</p></div>${art('oyster-r',150,170)}</aside></div></section>`;
}

export function projectMarinero(root,inputFiles,now){
  const config=loadMarinero(root),files=new Map(inputFiles);
  if(!config)return {files,metadata:null};
  const instant=Date.parse(now??new Date().toISOString());
  assert.ok(Number.isFinite(instant));
  const active=instant>=Date.parse(config.publishFrom);
  if(active)for(const [file,page] of Object.entries(config.pages)){
    let html=files.get(file)??readFileSync(resolve(root,file),'utf8');
    assert.ok(!html.includes('data-menu-marinero'),'Project Menu Marinero once: '+file);
    const t=config.copy[page.language];
    if(page.standalone){
      const main=html.indexOf('</main>');assert.ok(main>0,'Missing main in '+file);
      html=html.slice(0,main)+renderMarinero({config,page})+html.slice(main);
    }else{
      const food=elementRange(html,'section','food');assert.ok(food,'Missing food group in '+file);
      html=html.slice(0,food.end)+renderMarinero({config,page})+html.slice(food.end);
      // Category bar: Marinero follows Food; the full index gets its own column after Food's.
      const bar=html.match(/<nav data-menu-nav aria-label="[^"]+"><a href="#cocktails">[\s\S]*?<\/nav>/);assert.ok(bar,'Missing category bar in '+file);
      const foodLink=bar[0].match(/<a href="#food">[^<]*<\/a>/)[0];
      html=html.replace(bar[0],bar[0].replace(foodLink,foodLink+`<a href="#marinero">${navLabel[page.language]}</a>`));
      const index=html.match(/<div><strong>[^<]*<\/strong>(?:<a href="#[^"]+">[^<]*<\/a>)+<\/div>/g)||[];
      const foodColumn=index.find(column=>column.includes(`href="#${food.html.match(/<section id="([^"]+)" class="digital-menu-section/)[1]}"`));
      assert.ok(foodColumn,'Missing food column in the menu index of '+file);
      const column=`<div><strong>${t.groupLabel}</strong>${sectionKeys.map(key=>`<a href="#${page.prefix}-marinero-${key}">${esc(t.sections[key])}</a>`).join('')}</div>`;
      html=html.replace(foodColumn,foodColumn+column);
      // Finishing touches for the DDTIA text menus, opt-in by attribute so no other page is affected.
      assert.ok(/<body [^>]*class="[^"]*digital-menu-page/.test(html),'Not a digital menu page: '+file);
      html=html.replace(/<body /,'<body data-menu-polish ')
        .replace('</head>',`<link rel="stylesheet" href="/${polishStyle}?v=${marineroVersion}"></head>`)
        .replace('</body>',`<script defer src="/${polishScript}?v=${marineroVersion}"></script></body>`);
    }
    html=html.replace('</head>',`<link rel="stylesheet" href="/${marineroStyle}?v=${marineroVersion}"></head>`);
    files.set(file,html);
  }
  return {files,metadata:{active,nextTransitionAt:active?null:config.publishFrom}};
}
