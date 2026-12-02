// San Antonio, December 2026: first-anniversary night after the hero (dated) and the weekend plans before the agenda.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {elementRange} from './public-agenda.mjs';

export const saDecemberStyle='assets/css/san-antonio-december.css';
export const saDecemberScript='assets/js/san-antonio-december.js';
export const saDecemberVersion='20261201-sa-anniversary';

const copy={
  es:{date:'Sábado 5 de diciembre, 8:00 PM',title:'Primer<br>aniversario.',
    guest:'Con <strong>Ragazzi</strong> como artista invitado.',
    body:'Te invitamos a celebrar nuestro primer aniversario en una noche llena de sorpresas.',
    reserve:'Reservar mesa',newTab:' (abre otra pestaña)',
    flyer:'Cartel Primer Aniversario de Sin Yolanda San Antonio: artista invitado Ragazzi, sábado 5 de diciembre, 8:00 PM.',
    enlarge:'Ampliar cartel del Primer Aniversario',
    video:'Ragazzi invita al primer aniversario de Sin Yolanda San Antonio el sábado 5 de diciembre.',
    weekTitle:'Fin de semana<br>en la cantina.',
    friday:'Viernes',fridayTitle:'Ya era hora.',fridayBody:'Viernes de fiesta.',
    fridayVideo:'Ya era hora: una hoja de calendario pasa de jueves a viernes. Viernes de fiesta en Sin Yolanda.',
    saturday:'Sábado',saturdayTitle:'Suéltalo.',saturdayBody:'Sábado de ahogo y desahogo.',
    saturdayAlt:'Cartel Suéltalo: un micrófono de Sin Yolanda atado a un globo de corazón. Sábado de ahogo y desahogo.'},
  en:{date:'Saturday, December 5, 8:00 PM',title:'First<br>anniversary.',
    guest:'With guest artist <strong>Ragazzi</strong>.',
    body:'Join us to celebrate our first anniversary on a night full of surprises.',
    reserve:'Book a table',newTab:' (opens a new tab)',
    flyer:'Sin Yolanda San Antonio First Anniversary poster (in Spanish): guest artist Ragazzi, Saturday, December 5, 8:00 PM.',
    enlarge:'Enlarge the First Anniversary poster',
    video:'Ragazzi invites you to Sin Yolanda San Antonio’s first anniversary on Saturday, December 5 (in Spanish).',
    weekTitle:'Weekends<br>at the cantina.',
    friday:'Friday',fridayTitle:'Ya era hora.',fridayBody:'It’s about time: Friday is party night.',
    fridayVideo:'A calendar page turns from Thursday to Friday: “Ya era hora”, Friday party night at Sin Yolanda.',
    saturday:'Saturday',saturdayTitle:'Suéltalo.',saturdayBody:'Let it all out: Saturday night to sing it off.',
    saturdayAlt:'Suéltalo poster (in Spanish): a Sin Yolanda microphone tied to a heart balloon. Saturday night to let it all out.'},
};

export function loadSaDecember(root){
  const path=resolve(root,'scripts/editorial/san-antonio-2026-12.json');
  if(!existsSync(path))return null;
  const config=JSON.parse(readFileSync(path,'utf8'));
  assert.equal(config.version,1);assert.equal(config.authorizer,'Luis');assert.equal(config.branchId,'san-antonio');
  assert.match(config.opentable,/^https:\/\/www\.opentable\.com\/r\/sin-yolanda-san-antonio$/);
  const {anniversary:a,weekend:w}=config;
  assert.ok(Date.parse(a.publishFrom)<Date.parse(a.expiresAt));
  assert.ok(Number.isFinite(Date.parse(w.publishFrom)));
  for(const asset of [a.flyer.src,a.video.src,a.video.poster,w.friday.src,w.friday.poster,w.saturday.src])
    assert.ok(existsSync(resolve(root,asset)),'Missing San Antonio December asset: '+asset);
  return config;
}

const reserveLink=(config,t,cls)=>`<a class="sy-sa-book ${cls}" href="${config.opentable}" target="_blank" rel="noopener noreferrer">${t.reserve}<span class="sy-sa-sr">${t.newTab}</span></a>`;

export function renderAnniversary({config,language}){
  const t=copy[language],a=config.anniversary;
  assert.ok(t,'Unsupported language: '+language);
  return `<section class="sy-sa-aniv" id="aniversario-san-antonio" aria-labelledby="aniversario-san-antonio-title" data-sa-anniversary data-sa-expires-at="${a.expiresAt}">`+
    `<div class="sy-sa-aniv-inner"><div class="sy-sa-aniv-copy"><span class="sy-sa-aniv-one" aria-hidden="true">1</span>`+
    `<h2 id="aniversario-san-antonio-title">${t.title}</h2>`+
    `<p class="sy-sa-aniv-date"><time datetime="${a.date}T${a.time}">${t.date}</time></p>`+
    `<p class="sy-sa-aniv-guest">${t.guest}</p>`+
    `<p class="sy-sa-aniv-body">${t.body}</p>`+
    reserveLink(config,t,'sy-sa-book--gold')+`</div>`+
    `<div class="sy-sa-aniv-media">`+
    `<figure class="sy-sa-aniv-flyer"><a href="/${a.flyer.src}" target="_blank" rel="noopener noreferrer" aria-label="${t.enlarge}${t.newTab}"><img src="/${a.flyer.src}" width="${a.flyer.width}" height="${a.flyer.height}" alt="${t.flyer}" loading="lazy" decoding="async"></a></figure>`+
    `<figure class="sy-sa-aniv-clip"><video src="/${a.video.src}" poster="/${a.video.poster}" width="${a.video.width}" height="${a.video.height}" muted playsinline preload="none" controls controlslist="nodownload noremoteplayback" disablepictureinpicture aria-label="${t.video}" data-sa-video></video></figure>`+
    `</div></div></section>`;
}

const night=(t,day,title,body,media,kind)=>`<article class="sy-sa-night sy-sa-night--${kind}">`+
  `<p class="sy-sa-night-day" aria-hidden="true">${day}</p>`+
  `<div class="sy-sa-night-body"><figure>${media}</figure>`+
  `<div class="sy-sa-night-copy"><h3><span class="sy-sa-sr">${day}: </span>${title}</h3><p>${body}</p></div></div></article>`;

export function renderWeekend({config,language}){
  const t=copy[language],w=config.weekend;
  const friday=`<video src="/${w.friday.src}" poster="/${w.friday.poster}" width="${w.friday.width}" height="${w.friday.height}" muted loop playsinline preload="none" controls controlslist="nodownload noremoteplayback" disablepictureinpicture aria-label="${t.fridayVideo}" data-sa-video></video>`;
  const saturday=`<img src="/${w.saturday.src}" width="${w.saturday.width}" height="${w.saturday.height}" alt="${t.saturdayAlt}" loading="lazy" decoding="async">`;
  return `<section class="sy-sa-weekend" id="fin-de-semana-san-antonio" aria-labelledby="fin-de-semana-san-antonio-title" data-sa-weekend>`+
    `<div class="sy-sa-weekend-head"><h2 id="fin-de-semana-san-antonio-title">${t.weekTitle}</h2>${reserveLink(config,t,'sy-sa-book--ink')}</div>`+
    `<div class="sy-sa-weekend-pair">`+
    night(t,t.friday,t.fridayTitle,t.fridayBody,friday,'friday')+
    night(t,t.saturday,t.saturdayTitle,t.saturdayBody,saturday,'saturday')+
    `</div></section>`;
}

// San Antonio only: plain-language labels in the approved weekly agenda instead of dot-joined fragments
// ("Jueves · 4–8 PM" → "Jueves, 4–8 PM"; "Domingos · desde las 12 PM" → "Domingos desde las 12 PM").
const joinLabel=(first,rest)=>/^(desde|from)\b/i.test(rest)?`${first} ${rest}`:`${first}, ${rest}`;
export function relabelAgenda(html){
  const agenda=elementRange(html,'section','programacion-san-antonio');
  if(!agenda)return html;
  const inner=agenda.html
    .replace(/(<p class="sy-agenda-weekday">)([^<·]+?) · ([^<]+)(<\/p>)/g,(_,open,first,rest,close)=>open+joinLabel(first,rest)+close)
    .replace(/<h4>([^<·]+?) · ([^<]+)<\/h4>/g,(_,name,detail)=>`<h4>${name}: ${detail.charAt(0).toLowerCase()+detail.slice(1)}</h4>`);
  return html.slice(0,agenda.start)+inner+html.slice(agenda.end);
}

export function projectSaDecember(root,inputFiles,now){
  const config=loadSaDecember(root),files=new Map(inputFiles);
  if(!config)return {files,metadata:null};
  const instant=Date.parse(now??new Date().toISOString());
  assert.ok(Number.isFinite(instant));
  const a=config.anniversary,w=config.weekend;
  const anniversary=instant>=Date.parse(a.publishFrom)&&instant<Date.parse(a.expiresAt);
  const weekend=instant>=Date.parse(w.publishFrom);
  if(anniversary||weekend)for(const [file,language] of Object.entries(config.files)){
    let html=files.get(file)??readFileSync(resolve(root,file),'utf8');
    assert.ok(!html.includes('data-sa-weekend'),'Project San Antonio December once: '+file);
    if(weekend){
      html=relabelAgenda(html);
      const agenda=elementRange(html,'section','programacion-san-antonio');assert.ok(agenda,'Missing agenda in '+file);
      html=html.slice(0,agenda.start)+renderWeekend({config,language})+html.slice(agenda.start);
    }
    if(anniversary){
      const hero=elementRange(html,'section',config.branchId);assert.ok(hero,'Missing hero in '+file);
      html=html.slice(0,hero.end)+renderAnniversary({config,language})+html.slice(hero.end);
    }
    html=html.replace('</head>',`<link rel="stylesheet" href="/${saDecemberStyle}?v=${saDecemberVersion}"></head>`)
      .replace('</body>',`<script defer src="/${saDecemberScript}?v=${saDecemberVersion}"></script></body>`);
    files.set(file,html);
  }
  const upcoming=[a.publishFrom,a.expiresAt,w.publishFrom].filter(value=>Date.parse(value)>instant).sort();
  return {files,metadata:{anniversary,weekend,expiresAt:a.expiresAt,nextTransitionAt:upcoming[0]??null}};
}
