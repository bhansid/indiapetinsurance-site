/* IndiaPetInsurance.com · insurance plans and the "build your own" plan.
   Prices come from /assets/ins-rates.json: Bajaj General's own premium for each cover, measured per pet type,
   size and age. Our price = (sum of cover premiums) + 18% GST + our 35% fee, rounded up to the next ₹x99.
   The server recomputes the same price from the same file, so a quote can't be edited in the browser. */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const nice=x=>Math.max(99,Math.ceil(x/100)*100-1);

/* ---- covers: the 8 sections of Bajaj General's pet policy ---- */
const COVERS=[
 {k:'A',name:'Surgery',sub:'Operations after an illness or accident, plus up to ₹5,000 for fractures',ico:'M4 20L20 4M14 4h6v6',opts:[0,20000,30000,50000,100000,200000,300000],lbl:v=>inr(v)},
 {k:'B',name:'Hospital stay',sub:'Days admitted at a vet hospital, with a daily limit',ico:'M3 21h18M5 21V8l7-5 7 5v13M10 12h4M12 10v4',opts:[0,'10000/500','15000/1000','20000/1000','30000/1500','50000/2500'],lbl:v=>{const [a,d]=String(v).split('/');return `${inr(a)} · ${inr(d)}/day`}},
 {k:'F',name:'Vet visits (OPD)',sub:'Consultations, tests and medicines without admission, up to ₹30,000 a year',ico:'M12 21s-7-4.4-9-9c-1.5-3.5 1-7 4.5-7 2 0 3.5 1.2 4.5 2.5C13 6.2 14.5 5 16.5 5 20 5 22.5 8.5 21 12c-2 4.6-9 9-9 9z',opts:[0,'cp20','cp0'],lbl:v=>v==='cp0'?'₹30,000 · no co-pay':'₹30,000 · you pay 20%'},
 {k:'D',name:'Serious illness',sub:'A lump sum if diagnosed with a listed terminal disease, such as cancer',ico:'M12 3v18M3 12h18',opts:[0,10000,20000,30000,50000],lbl:v=>inr(v)},
 {k:'E',name:'Long-term care',sub:'Ongoing treatment for a long-term illness, paid once in the pet\'s life',ico:'M8 2v4M16 2v4M3 9h18M5 5h14a2 2 0 012 2v12a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z',opts:[0,10000,20000,30000],lbl:v=>inr(v)},
 {k:'C',name:'Death cover',sub:'If your pet dies of an illness or accident, plus ₹3,000 for cremation or burial',ico:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',opts:[0,10000,20000,30000,50000],lbl:v=>inr(v)},
 {k:'G',name:'Third-party liability',sub:'If your pet bites or injures someone, or damages their property',ico:'M16 11a4 4 0 10-8 0 4 4 0 008 0zM4 21a8 8 0 0116 0',opts:[0,100000,300000,500000,1000000],lbl:v=>inr(v)},
 {k:'H',name:'Lost or stolen',sub:'If your pet goes missing and isn\'t found in 45 days, plus ₹1,000 for posters and ads',ico:'M21 21l-4.3-4.3M11 18a7 7 0 100-14 7 7 0 000 14z',opts:[0,10000,20000,30000],lbl:v=>inr(v)}];
const CV=Object.fromEntries(COVERS.map(c=>[c.k,c]));

/* ---- suggested plans ---- */
const PLANS={
 essential:{name:'Essential',tag:'Accidents and surgery',pick:{A:50000,B:'10000/500'}},
 popular:{name:'Popular',tag:'Most chosen',pop:true,pick:{A:100000,B:'20000/1000',G:100000,H:10000}},
 complete:{name:'Complete',tag:'Adds vet visits',pick:{A:100000,B:'20000/1000',F:'cp0',G:100000,H:10000}}};

/* ---- breed → Bajaj size group ---- */
const SMALL=/^(Affenpinscher|Australian Terrier|Beagle|Bichon|Boston Terrier|Brussels|Cairn|Cavalier|Chihuahua|Chinese Crested|Cockapoo|Coton|Dachshund|Havanese|Italian Greyhound|Jack Russell|Japanese Chin|Lhasa|Maltese|Miniature|Norfolk|Norwich|Papillon|Parson|Pekingese|Pomeranian|Poodle \((Toy|Miniature)\)|Pug|Rat Terrier|Schipperke|Scottish Terrier|Shih Tzu|Silky|Toy|West Highland|Yorkshire)/i;
const MEDIUM=/^(American Bully|American Cocker|American Eskimo|American Pit|American Staff|Australian Shepherd|Basenji|Basset|Bearded Collie|Bedlington|Border Collie|Border Terrier|Brittany|Bull Terrier|Bulldog|Cardigan|Chow Chow|Clumber|Cocker|Collie|Corgi|Dandie|English Springer|Eurasier|Field Spaniel|Finnish Spitz|French Bulldog|German Pinscher|German Spitz|Gull Terrier|Indian Spitz|Irish Terrier|Keeshond|Kerry|Pembroke|Pit ?bull|Portuguese|Shar|Shetland|Shiba|Soft Coated|Spitz|Staffordshire|Tibetan Terrier|Welsh|Whippet|Wire Fox|Fox Terrier|Kombai|Pandikona|Jonangi|Vikhan)/i;
const GIANT=/(Great Dane|Mastiff|St\.? Bernard|Saint Bernard|Irish Wolfhound|Newfoundland|Leonberger|Great Pyrenees|Bernese|Bullmastiff|Cane Corso|Dogue de Bordeaux|Neapolitan|Anatolian|Caucasian|Kangal|Bakharwal|Gaddi|Bully Kutta|Boerboel|Tibetan Mastiff)/i;
function sizeOf(species,breed){const z=R&&R.sizes,b=String(breed||'');
  if(species==='cat')return (z?new RegExp(z.indianCat,'i'):/Indian Domestic|Indie|Bombay|Mixed|Not sure/i).test(b)?'i':'e';
  if((z?new RegExp(z.giant,'i'):GIANT).test(b))return 'g';if((z?new RegExp('^('+z.small+')','i'):SMALL).test(b))return 's';if((z?new RegExp('^('+z.medium+')','i'):MEDIUM).test(b))return 'm';return 'l'}
const SIZE_LBL={s:'small breed',m:'medium breed',l:'large breed',g:'giant breed',i:'Indian cat',e:'pedigree cat'};

/* ---- rates ---- */
let R=null;const ready=fetch('/assets/ins-rates.json?v=1',{cache:'force-cache'}).then(r=>r.json()).then(j=>(R=j)).catch(()=>null);
function group(p){return (p.species==='cat'?'cat-':'dog-')+sizeOf(p.species,p.breed)}
function rowFor(p){if(!R)return null;const g=R.groups[group(p)];if(!g)return null;const a=Math.max(.5,+p.age||0);let row=null;for(const [age,r] of g){if(age<=a+1e-9)row=r}return row}
function eligible(p){const a=+p.age;return a>=0.25&&a<=R.maxAge}
function coverNet(p,k,v){if(!v)return 0;const row=rowFor(p);if(!row||row[k]==null)return null;const cur=R.curves[k];const m=cur[String(R.mid[k])],c=cur[String(v)];if(!m||!c)return null;return row[k]*c/m}
function isEst(p){const r=rowFor(p);if(!r)return false;return !!r._e||Math.max(.5,+p.age||0)>=((R.measuredTo||{})[group(p)]||99)+1}
function quote(p,pick){if(!R)return null;let net=0,missing=[];for(const [k,v] of Object.entries(pick)){if(!v)continue;const n=coverNet(p,k,v);if(n==null){missing.push(k);continue}net+=n}
  const raw=net*(1+R.gst)*(1+R.markup);return {net,premium:net*(1+R.gst),price:net?nice(raw):0,missing,est:isEst(p)}}
function planFor(pick){for(const [id,pl] of Object.entries(PLANS)){const a=Object.entries(pick).filter(([,v])=>v),b=Object.entries(pl.pick);if(a.length===b.length&&b.every(([k,v])=>String(pick[k])===String(v)))return id}return 'custom'}
function availablePick(p,pick){const o={};for(const [k,v] of Object.entries(pick))if(v&&coverNet(p,k,v)!=null)o[k]=v;return o}
function ageLbl(a){a=+a;return a<1?'under 1 year':a===1?'1 year':a+' years'}
function petLine(p){return `${esc(p.name||(p.species==='cat'?'Your cat':'Your dog'))} · ${esc(p.breed||SIZE_LBL[sizeOf(p.species,p.breed)])} · ${ageLbl(p.age)}`}
function includes(pick){return COVERS.filter(c=>pick[c.k]).map(c=>`<li><b>${c.name}</b> ${esc(c.lbl(pick[c.k]))}</li>`).join('')}

/* ---- builder ---- */
function mount(el,o){
  o=o||{};const st={p:Object.assign({species:'dog',breed:'Labrador Retriever',age:2,name:''},o.pet||{}),pick:Object.assign({},o.pick||PLANS.popular.pick)};
  const BR=()=>(window.IPI&&IPI.breeds)||{INDIAN_DOGS:[],WORLD_DOGS:[],CATS:[],POP:{dog:[],cat:[]}};const breeds=sp=>{const b=BR();return (sp==='cat'?[...b.POP.cat,...b.CATS]:[...b.POP.dog,...b.INDIAN_DOGS,...b.WORLD_DOGS]).filter((x,i,a)=>a.indexOf(x)===i)};
  const ages=[0.5,1,2,3,4,5,6,7,8,9,10,11,12,13,14];
  function petForm(){if(o.locked)return `<div class="ib-pet locked"><span class="eyebrow">Price for</span><b>${petLine(st.p)}</b></div>`;
    return `<div class="ib-pet"><div class="seg" role="group" aria-label="Dog or cat">${['dog','cat'].map(s=>`<button type="button" data-sp="${s}" aria-pressed="${st.p.species===s}">${s==='dog'?'Dog':'Cat'}</button>`).join('')}</div>
     <label class="ib-sel"><span>Breed</span><input data-breed list="ibBreeds-${st.p.species}" value="${esc(st.p.breed)}" autocomplete="off" placeholder="Type to search" aria-describedby="ibBreedHint"><datalist id="ibBreeds-${st.p.species}">${breeds(st.p.species).map(b=>`<option value="${esc(b)}"></option>`).join('')}</datalist><small id="ibBreedHint" class="sr">Type to search the breed list</small></label>
     <label class="ib-sel"><span>Age</span><select data-age>${ages.map(a=>`<option value="${a}" ${+a===+st.p.age?'selected':''}>${a<1?'Under 1 year':a+(a===1?' year':' years')}</option>`).join('')}</select></label></div>`}
  function rows(){return COVERS.map(c=>{const i=Math.max(0,c.opts.findIndex(v=>String(v)===String(st.pick[c.k]||0)));const v=c.opts[i];const n=coverNet(st.p,c.k,c.opts[1]);const off=n==null;
    const add=v&&!off?coverNet(st.p,c.k,v):0;
    return `<div class="ib-row ${v&&!off?'on':''} ${off?'na':''}"><div class="ib-h"><i><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${c.ico}"/></svg></i><div><b>${c.name}</b><span>${off?`Not available for ${esc(SIZE_LBL[sizeOf(st.p.species,st.p.breed)])}s aged ${ageLbl(st.p.age)} on a new policy`:c.sub}</span></div><output>${off?'—':v?esc(c.lbl(v)):'Off'}</output></div>
     ${off?'':`<input type="range" min="0" max="${c.opts.length-1}" step="1" value="${i}" data-cv="${c.k}" aria-label="${c.name} cover amount" aria-valuetext="${v?esc(c.lbl(v)):'Off'}" style="--f:${i/(c.opts.length-1)*100}%"><div class="ib-ticks"><span>Off</span><span>${esc(c.lbl(c.opts[c.opts.length-1]).split(' ·')[0])}</span></div>`}</div>`}).join('')}
  function summary(){const p=st.p,pick=availablePick(p,st.pick),q=quote(p,pick),id=planFor(pick),nm=esc(p.name||(p.species==='cat'?'my cat':'my dog'));
    if(!R)return `<div class="ib-sum"><p class="hint">Loading prices…</p></div>`;
    if(!eligible(p))return `<div class="ib-sum"><b>Over ${R.maxAge} years?</b><p class="hint">New policies are for pets from 3 months to ${R.maxAge} years. For an older pet, email <a href="mailto:support@indiapetinsurance.com">support@indiapetinsurance.com</a>.</p></div>`;
    return `<div class="ib-sum"><span class="eyebrow">${id==='custom'?'Your plan':PLANS[id].name+' plan'}</span>
     <div class="ib-price"><b>${q.price?inr(q.price):'₹0'}</b><span>/year</span></div><p class="ib-mo">${q.price?`About ${inr(q.price/12)} a month · one payment a year`:'Turn on at least one cover'}</p>${q.price?`<p class="ib-split">Insurer's premium about ${inr(Math.round(q.premium))} (with 18% GST) + our service fee ${inr(q.price-Math.round(q.premium))}</p>`:''}${q.price&&q.est?'<p class="ib-est">Estimated price for this age. We confirm the exact price on WhatsApp before you pay.</p>':''}
     <ul class="ib-inc">${includes(pick)||'<li>Nothing selected yet</li>'}</ul>
     ${p.age>=4?`<p class="hint">Pets over 4: no cover in the first 90 days for listed illnesses.</p>`:''}
     <button class="btn btn-saffron ib-cta" type="button" data-cta ${q.price?'':'disabled'}>${esc(o.ctaLabel?o.ctaLabel(nm):`Protect ${nm} now`)}</button>
     <p class="ib-fine">100% claim support: we help with every claim, and the insurer decides each claim as per the policy wording. Policy issued by Bajaj General Insurance Ltd. (IRDAI Reg. No. 113). Insurance is the subject matter of solicitation. <a href="/insurance/#ins-faq">More about the policy</a></p></div>`}
  function presets(){const pick=availablePick(st.p,st.pick),id=planFor(pick);return `<div class="ib-presets" role="group" aria-label="Start from a plan">${Object.entries(PLANS).map(([k,pl])=>{const q=R&&eligible(st.p)?quote(st.p,availablePick(st.p,pl.pick)):null;return `<button type="button" data-preset="${k}" aria-pressed="${id===k}"><b>${pl.name}</b><span>${q&&q.price?inr(q.price):''}</span></button>`}).join('')}</div>`}
  function draw(){el.innerHTML=`<div class="ib"><div class="ib-main">${petForm()}${presets()}<div class="ib-rows">${rows()}</div></div><div class="ib-side">${summary()}</div></div>`;bind()}
  function refresh(){el.querySelector('.ib-side').innerHTML=summary();const pr=el.querySelector('.ib-presets');pr.outerHTML=presets();bindSide();bindPresets()}
  function bindPresets(){el.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{st.pick=Object.assign({},PLANS[b.dataset.preset].pick);draw();o.onChange&&o.onChange(st)})}
  function bindSide(){const c=el.querySelector('[data-cta]');if(c)c.onclick=()=>{const pick=availablePick(st.p,st.pick),q=quote(st.p,pick);o.onCta&&o.onCta({pet:st.p,pick,plan:planFor(pick),price:q.price})}}
  function bind(){
    el.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{st.p.species=b.dataset.sp;st.p.breed=b.dataset.sp==='cat'?'Indian Domestic (Indie)':'Labrador Retriever';draw()});
    const br=el.querySelector('[data-breed]');if(br)br.onchange=()=>{const v=br.value.trim(),list=breeds(st.p.species),hit=list.find(b=>b.toLowerCase()===v.toLowerCase());if(hit){st.p.breed=hit;draw()}else{br.value=st.p.breed}};
    const ag=el.querySelector('[data-age]');if(ag)ag.onchange=()=>{st.p.age=+ag.value;draw()};
    el.querySelectorAll('[data-cv]').forEach(r=>r.oninput=()=>{const c=CV[r.dataset.cv],v=c.opts[+r.value];st.pick[c.k]=v||0;const row=r.closest('.ib-row');row.classList.toggle('on',!!v);row.querySelector('output').textContent=v?c.lbl(v):'Off';r.style.setProperty('--f',(+r.value/(c.opts.length-1)*100)+'%');r.setAttribute('aria-valuetext',v?c.lbl(v):'Off');refresh();o.onChange&&o.onChange(st)});
    bindPresets();bindSide()}
  draw();ready.then(draw);
  return {get:()=>({pet:st.p,pick:availablePick(st.p,st.pick)}),setPet:pt=>{Object.assign(st.p,pt);draw()}};
}

/* ---- plan cards (home + insurance page) ---- */
function cards(el,p,onPick){
  const draw=()=>{el.innerHTML=Object.entries(PLANS).map(([k,pl])=>{const pick=R?availablePick(p,pl.pick):pl.pick,q=R&&eligible(p)?quote(p,pick):null;
    return `<article class="plan ${pl.pop?'pop':''}">${pl.pop?'<span class="tag">MOST CHOSEN</span>':''}<div><span class="eyebrow">${pl.name}</span><h3>${q&&q.price?`${inr(q.price)}<small>/year</small>`:'Loading…'}</h3><p class="hint">${pl.tag} · for a ${esc(SIZE_LBL[sizeOf(p.species,p.breed)])}, ${ageLbl(p.age)}</p></div>
    <ul>${includes(pick)}</ul>
    <div class="priceline"><button class="btn ${pl.pop?'btn-blue':'btn-ghost'}" type="button" data-plancard="${k}">Choose ${pl.name}</button></div></article>`}).join('');
    el.querySelectorAll('[data-plancard]').forEach(b=>b.onclick=()=>{const k=b.dataset.plancard,pl=PLANS[k],q=R&&pl?quote(p,availablePick(p,pl.pick)):null;if(window.ipiTrack)window.ipiTrack('select_item',{item_list_name:'Insurance plans',items:[{item_id:'insurance_'+k,item_name:(PLANS[k]||{}).name+' plan',item_category:'Insurance',price:q?q.price:0,quantity:1}]});onPick&&onPick(k)})};
  draw();ready.then(draw);return {redraw:pt=>{Object.assign(p,pt);draw()}}}

/* ---- pages ---- */
const PICK_KEY='ipi-ins-pick';
function savedPet(){try{const d=JSON.parse(localStorage.getItem('ipi-id-draft-v1')||'null');if(d&&d.breed)return petFromS(d)}catch(e){}return null}
function petFromS(S){let age=2;if(S.dobMode==='dob'&&S.dob){age=(Date.now()-new Date(S.dob))/31557600000}else if(S.ageY!==''&&S.ageY!=null){age=(+S.ageY||0)+(+S.ageM||0)/12}
  age=age<1?0.5:Math.min(15,Math.floor(age));return {species:S.species||'dog',breed:S.breed||'',age,name:S.name||''}}
function storePick(x){try{localStorage.setItem(PICK_KEY,JSON.stringify(x))}catch(e){}}
function loadPick(){try{return JSON.parse(localStorage.getItem(PICK_KEY)||'null')}catch(e){return null}}
function init(){
  const hp=$('#homePlans');if(hp)cards(hp,{species:'dog',breed:'Labrador Retriever',age:2},k=>{location.href='/insurance/?plan='+k+'#build'});
  const ib=$('#insBuilder'),ip=$('#insPlans');
  if(ib){const q=new URLSearchParams(location.search).get('plan');const pet=savedPet()||{species:'dog',breed:'Labrador Retriever',age:2};
    const lp=loadPick();const pick=PLANS[q]?PLANS[q].pick:(lp&&lp.pick)||PLANS.popular.pick;
    let cardsCtl=null;const label=()=>{const f=$('#plansFor');if(f)f.textContent=`Prices for ${petLine(b.get().pet).replace(/^[^·]+· /,'a ')}. Change the pet below and they update.`};
    const b=mount(ib,{pet,pick,onChange:st=>{cardsCtl&&cardsCtl.redraw(st.p);label()},onCta:x=>{storePick(x);if(window.IPI&&document.getElementById('wiz'))IPI.openWizard(x.pet.species,'insure');else location.href='/?start='+x.pet.species}});
    if(ip)cardsCtl=cards(ip,Object.assign({},pet),k=>{const el=ib.querySelector(`[data-preset="${k}"]`);el&&el.click();ib.scrollIntoView({behavior:'smooth',block:'start'})});
    ready.then(label)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();

window.INS={petFromS,loadPick,storePick,COVERS,PLANS,ready,quote,availablePick,planFor,sizeOf,mount,cards,includes,petLine,inr,eligible:p=>R?eligible(p):true,rates:()=>R};
})();
