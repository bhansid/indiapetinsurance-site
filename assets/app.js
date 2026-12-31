(function(){
'use strict';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PAW='<svg viewBox="0 0 24 24" fill="currentColor"><ellipse cx="12" cy="16" rx="5" ry="4.2"/><circle cx="5.5" cy="10" r="2.2"/><circle cx="9.5" cy="6" r="2.2"/><circle cx="14.5" cy="6" r="2.2"/><circle cx="18.5" cy="10" r="2.2"/></svg>';

/* ================= DATA ================= */
const INDIAN_DOGS=['Indie (Indian Pariah)','Indian Spitz','Rajapalayam','Mudhol Hound','Chippiparai','Kombai','Kanni','Rampur Greyhound','Himalayan Sheepdog','Bakharwal','Gaddi Kutta','Bully Kutta','Gull Dong','Gull Terrier','Jonangi','Kaikadi','Pandikona','Ramanadhapuram Mandai','Mahratta Greyhound','Banjara Hound','Vikhan','Tangkhul Hui','Tibetan Mastiff'];
const WORLD_DOGS=['Affenpinscher','Afghan Hound','Airedale Terrier','Akita','Alaskan Malamute','American Bulldog','American Bully','American Cocker Spaniel','American Eskimo Dog','American Pit Bull Terrier','American Staffordshire Terrier','Anatolian Shepherd','Australian Cattle Dog','Australian Shepherd','Australian Terrier','Basenji','Basset Hound','Beagle','Bearded Collie','Bedlington Terrier','Belgian Malinois','Belgian Tervuren','Bernese Mountain Dog','Bichon Frise','Black Russian Terrier','Bloodhound','Border Collie','Border Terrier','Borzoi','Boston Terrier','Bouvier des Flandres','Boxer','Briard','Brittany','Brussels Griffon','Bull Terrier','Bulldog (English)','Bullmastiff','Cairn Terrier','Cane Corso','Cardigan Welsh Corgi','Cavalier King Charles Spaniel','Chesapeake Bay Retriever','Chihuahua','Chinese Crested','Chow Chow','Clumber Spaniel','Cockapoo','Cocker Spaniel (English)','Collie (Rough)','Coton de Tulear','Dachshund','Dalmatian','Dandie Dinmont Terrier','Doberman Pinscher','Dogo Argentino','Dogue de Bordeaux','English Setter','English Springer Spaniel','Eurasier','Field Spaniel','Finnish Spitz','Flat-Coated Retriever','French Bulldog','German Pinscher','German Shepherd','German Shorthaired Pointer','German Spitz','German Wirehaired Pointer','Giant Schnauzer','Golden Retriever','Goldendoodle','Gordon Setter','Great Dane','Great Pyrenees','Greater Swiss Mountain Dog','Greyhound','Havanese','Ibizan Hound','Irish Setter','Irish Terrier','Irish Wolfhound','Italian Greyhound','Jack Russell Terrier','Japanese Chin','Japanese Spitz','Keeshond','Kerry Blue Terrier','Komondor','Kuvasz','Labradoodle','Labrador Retriever','Lakeland Terrier','Leonberger','Lhasa Apso','Maltese','Maltipoo','Manchester Terrier','Mastiff (English)','Miniature Pinscher','Miniature Schnauzer','Neapolitan Mastiff','Newfoundland','Norfolk Terrier','Norwegian Elkhound','Norwich Terrier','Old English Sheepdog','Papillon','Pekingese','Pembroke Welsh Corgi','Pharaoh Hound','Pointer','Pomeranian','Pomsky','Poodle (Miniature)','Poodle (Standard)','Poodle (Toy)','Portuguese Water Dog','Pug','Puggle','Puli','Rhodesian Ridgeback','Rottweiler','Saint Bernard','Saluki','Samoyed','Schipperke','Scottish Terrier','Shar Pei','Shetland Sheepdog','Shiba Inu','Shih Tzu','Siberian Husky','Silky Terrier','Skye Terrier','Smooth Fox Terrier','Soft Coated Wheaten Terrier','Staffordshire Bull Terrier','Standard Schnauzer','Sussex Spaniel','Tibetan Spaniel','Tibetan Terrier','Toy Fox Terrier','Vizsla','Weimaraner','Welsh Springer Spaniel','Welsh Terrier','West Highland White Terrier','Whippet','Wire Fox Terrier','Xoloitzcuintli','Yorkshire Terrier'];
const CATS=['Indian Domestic (Indie)','Bombay','Persian','Himalayan','Siamese','Maine Coon','Bengal','British Shorthair','British Longhair','Ragdoll','Scottish Fold','Sphynx','Russian Blue','Abyssinian','American Shorthair','American Curl','Balinese','Birman','Burmese','Chartreux','Cornish Rex','Devon Rex','Egyptian Mau','Exotic Shorthair','Havana Brown','Japanese Bobtail','Korat','LaPerm','Manx','Munchkin','Nebelung','Norwegian Forest Cat','Ocicat','Oriental Shorthair','Savannah','Selkirk Rex','Siberian','Singapura','Snowshoe','Somali','Tonkinese','Toyger','Turkish Angora','Turkish Van'];
/* Other pets: ID card and QR profile only (no insurance or kit yet). Only species that are legal to keep in India. */
const OTHER_PETS=[['Birds',['Budgie (Budgerigar)','Lovebird','Cockatiel','African Grey Parrot','Macaw','Cockatoo','Sun Conure','Finch','Fancy Pigeon']],['Small pets',['Rabbit','Guinea Pig','Hamster']],['Water pets and reptiles',['Red-eared Slider Turtle','Goldfish','Other fish']],['Farm and large animals',['Horse','Pony','Cow','Buffalo','Goat','Sheep']],['Something else',['Other']]];
const otherGroup=b=>{const g=OTHER_PETS.find(([,a])=>a.includes(b));return g?g[0]:''};
const COCO_FOR={'Birds':'bird',Horse:'horse',Pony:'horse',Cow:'cow',Buffalo:'cow',Sheep:'sheep',Goat:'sheep'};
const isOther=d=>(d||S).species==='other';
/** Plain word for the animal: dog, cat, bird, rabbit… or pet */
function petWord(d){d=d||S;if(d.species==='dog'||d.species==='cat')return d.species;const b=d.breed||'',g=otherGroup(b);
  if(g==='Birds')return 'bird';if(/Turtle/.test(b))return 'turtle';if(/fish/i.test(b))return 'fish';if(!b||b==='Other')return 'pet';return b.toLowerCase()}
const KIND_LABEL=d=>d.species==='cat'?'Cat ID':d.species==='dog'?'Dog ID':'Pet ID';
const POP={dog:['Indie (Indian Pariah)','Labrador Retriever','Golden Retriever','German Shepherd','Beagle','Shih Tzu','Pug','Siberian Husky','Rottweiler','Pomeranian','Doberman Pinscher'],cat:['Indian Domestic (Indie)','Persian','Siamese','Bombay','Maine Coon','Bengal'],other:['Budgie (Budgerigar)','Lovebird','Cockatiel','African Grey Parrot','Rabbit','Guinea Pig','Hamster','Red-eared Slider Turtle','Horse','Cow','Goat']};
const STATES=['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry'];
const SC={'Jammu and Kashmir':'JK','Delhi':'DL','Maharashtra':'MH','Karnataka':'KA','Tamil Nadu':'TN','Telangana':'TS','Punjab':'PB','Haryana':'HR','Uttar Pradesh':'UP','West Bengal':'WB','Gujarat':'GJ','Rajasthan':'RJ','Kerala':'KL','Himachal Pradesh':'HP','Ladakh':'LA','Chandigarh':'CH'};
const DOG_COL={'German Shepherd':['#B9773E','#DDA466','#5B3420','#3E2417'],'Labrador Retriever':['#EBC47E','#FAE4B6','#C99A4E','#C08A45'],'Rottweiler':['#3A2A22','#6B4E3D','#1E1410','#2A1C15'],'Doberman Pinscher':['#3A2A22','#6B4E3D','#1E1410','#2A1C15'],'Pug':['#E6CCA0','#F6E6CA','#BE9C6B','#3A2A20'],'Siberian Husky':['#B9C0CA','#F2F4F7','#7E8794','#5D6570'],'Shih Tzu':['#EADBC4','#FFF6EA','#C2A47C','#9C7A52'],'Beagle':['#D08A47','#F2C08A','#9E5E2C','#6E3A18'],'Indie (Indian Pariah)':['#D9954F','#F3C489','#A9642B','#7E431C'],'Pomeranian':['#F0A64E','#FFD49A','#C97A2C','#B5621C'],'Dalmatian':['#F2F2F0','#FFFFFF','#C9C9C4','#2A2A2A']};
const CAT_COL={'Persian':['#EFE7DB','#FFFFFF','#CDBFAB','#D9CCB8','#FFFFFF'],'Siamese':['#EFE2CB','#FFF7EA','#C9B79A','#7A5A46','#FFF7EA'],'Bombay':['#2E2926','#5A514B','#1A1614','#221D1A','#4A423D'],'Bengal':['#D6964A','#F2C58A','#A36628','#6E4A2C','#FFF1DE'],'Indian Domestic (Indie)':['#EFA24E','#F9CF8E','#C97A2C','#B5621C','#FFF4E4'],'Russian Blue':['#8E9AAB','#C3CCD8','#626E80','#56627A','#AEB8C6'],'Maine Coon':['#9C7656','#C9A27E','#6E4E36','#4A3424','#F2E6D8']};
const DOG_DEF=['#E2A04B','#F7CF8C','#B97526','#9A5A1E'], CAT_DEF=['#A3ABB5','#D3D8DE','#6F7885','#5D6570','#F7F3EC'];

/* ================= ART (original drawings) ================= */
const leg=(x,y,w,h,f,p,k)=>`<g transform="translate(${x} ${y})"><g data-leg="${k}"><rect x="${-w/2}" y="0" width="${w}" height="${h}" rx="${w/2}" fill="${f}"/><ellipse cx="${w*.15}" cy="${h}" rx="${w*.72}" ry="${w*.42}" fill="${p}"/></g></g>`;
function dogArt(p){return `<defs><radialGradient id="${p}B" cx="36%" cy="26%" r="82%"><stop offset="0" stop-color="var(--dog-hi)"/><stop offset=".55" stop-color="var(--dog-fur)"/><stop offset="1" stop-color="var(--dog-shade)"/></radialGradient><radialGradient id="${p}M" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#FFFBF2"/><stop offset="1" stop-color="#EFDCC2"/></radialGradient></defs>
<ellipse cx="165" cy="262" rx="104" ry="10" fill="#0D1B3E" opacity=".12"/>
${leg(124,176,22,72,'var(--dog-shade)','var(--dog-shade)','b')}${leg(206,176,22,72,'var(--dog-shade)','var(--dog-shade)','a')}
<g transform="translate(84 150)"><g><path d="M0 0 C-24 -6 -36 -36 -26 -62" stroke="var(--dog-fur)" stroke-width="17" fill="none" stroke-linecap="round"/><animateTransform attributeName="transform" type="rotate" values="-12;18;-12" dur=".7s" repeatCount="indefinite"/></g></g>
<ellipse cx="160" cy="160" rx="88" ry="54" fill="url(#${p}B)"/>
${leg(100,182,24,70,'var(--dog-fur)','#FFF1DD','a')}${leg(222,182,24,70,'var(--dog-fur)','#FFF1DD','b')}
<path d="M190 128 Q216 160 262 148" stroke="#FF7A2F" stroke-width="13" fill="none" stroke-linecap="round"/>
<g transform="translate(222 160)"><circle r="11" fill="#fff" stroke="#2457F5" stroke-width="3"/><rect x="-5" y="-5" width="4" height="4" fill="#0D1B3E"/><rect x="1" y="0" width="4" height="4" fill="#0D1B3E"/></g>
<g transform="translate(238 96)"><circle r="56" fill="url(#${p}B)"/>
<g transform="translate(-28 -42)"><g><path d="M0 0 C-34 2 -40 54 -24 78 C-14 90 2 72 4 50 C6 28 12 10 0 0Z" fill="var(--dog-ear)"/><animateTransform attributeName="transform" type="rotate" values="0;6;0" dur="1.6s" repeatCount="indefinite"/></g></g>
<ellipse cx="32" cy="22" rx="37" ry="27" fill="url(#${p}M)"/><ellipse cx="-6" cy="18" rx="11" ry="7" fill="#F08A7E" opacity=".5"/>
<ellipse cx="14" cy="-14" rx="10" ry="11.5" fill="#1A1210"><animate attributeName="ry" values="11.5;11.5;1;11.5" keyTimes="0;.94;.97;1" dur="4.6s" repeatCount="indefinite"/></ellipse><circle cx="17.5" cy="-18" r="3.8" fill="#fff"/>
<path d="M2 -32 q12 -7 24 0" stroke="var(--dog-shade)" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M40 36 q2 18 13 16 q9 -2 4 -18z" fill="#F07B78"/><path d="M62 18 q-2 16 -20 16 q-8 0 -12 -6" stroke="#1A1210" stroke-width="3.6" fill="none" stroke-linecap="round"/>
<ellipse cx="63" cy="8" rx="14" ry="10.5" fill="#1A1210"/><ellipse cx="58" cy="4" rx="4.5" ry="2.6" fill="#fff" opacity=".7"/></g>`}
function catArt(p){return `<defs><radialGradient id="${p}B" cx="36%" cy="26%" r="82%"><stop offset="0" stop-color="var(--cat-hi)"/><stop offset=".55" stop-color="var(--cat-fur)"/><stop offset="1" stop-color="var(--cat-shade)"/></radialGradient></defs>
<ellipse cx="122" cy="262" rx="80" ry="9" fill="#0D1B3E" opacity=".12"/>
${leg(90,186,16,68,'var(--cat-shade)','var(--cat-shade)','b')}${leg(160,186,16,68,'var(--cat-shade)','var(--cat-shade)','a')}
<g transform="translate(54 172)"><g><path d="M0 0 C-30 -4 -48 -50 -24 -82 C-12 -98 6 -90 2 -76" stroke="var(--cat-fur)" stroke-width="14" fill="none" stroke-linecap="round"/><animateTransform attributeName="transform" type="rotate" values="-6;9;-6" dur="2.4s" repeatCount="indefinite"/></g></g>
<ellipse cx="120" cy="178" rx="74" ry="42" fill="url(#${p}B)"/>
<g stroke="var(--cat-stripe)" stroke-width="6" fill="none" stroke-linecap="round" opacity=".55"><path d="M88 140 q7 14 0 26"/><path d="M108 137 q7 16 0 28"/><path d="M128 138 q7 14 0 26"/></g>
${leg(74,190,18,66,'var(--cat-fur)','var(--cat-chest)','a')}${leg(172,190,18,66,'var(--cat-fur)','var(--cat-chest)','b')}
<ellipse cx="172" cy="186" rx="24" ry="26" fill="var(--cat-chest)"/>
<path d="M150 150 q24 22 58 8" stroke="#2457F5" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="180" cy="166" r="8" fill="#FF7A2F" stroke="#fff" stroke-width="2"/>
<g transform="translate(186 116)">
<path d="M-38 -16 L-32 -72 L-2 -40Z" fill="var(--cat-fur)"/><path d="M-30 -26 L-27 -60 L-10 -40Z" fill="#F4A9A0"/>
<path d="M6 -42 L36 -72 L42 -14Z" fill="var(--cat-fur)"/><path d="M12 -40 L32 -60 L35 -24Z" fill="#F4A9A0"/>
<ellipse rx="48" ry="43" fill="url(#${p}B)"/>
<g stroke="var(--cat-stripe)" stroke-width="4" stroke-linecap="round" opacity=".6"><path d="M-6 -40 v12"/><path d="M5 -42 v14"/><path d="M16 -40 v12"/></g>
<ellipse cx="22" cy="18" rx="21" ry="14" fill="var(--cat-chest)"/><ellipse cx="-14" cy="14" rx="9" ry="5.5" fill="#F08A7E" opacity=".5"/>
<ellipse cx="-2" cy="-4" rx="8.5" ry="10.5" fill="#C9D96A"/><ellipse cx="0" cy="-4" rx="2.8" ry="8" fill="#1A1210"/><circle cx="2.5" cy="-8" r="2.6" fill="#fff"/>
<ellipse cx="30" cy="-4" rx="7.5" ry="10" fill="#C9D96A"/><ellipse cx="32" cy="-4" rx="2.6" ry="7.6" fill="#1A1210"/><circle cx="34" cy="-8" r="2.4" fill="#fff"/>
<ellipse cx="-2" cy="-4" rx="10" ry="0" fill="var(--cat-fur)"><animate attributeName="ry" values="0;0;11;0" keyTimes="0;.92;.96;1" dur="5.4s" repeatCount="indefinite"/></ellipse>
<ellipse cx="30" cy="-4" rx="9" ry="0" fill="var(--cat-fur)"><animate attributeName="ry" values="0;0;11;0" keyTimes="0;.92;.96;1" dur="5.4s" repeatCount="indefinite"/></ellipse>
<path d="M22 9 h11 l-5.5 6.5z" fill="#F08A7E"/><path d="M27.5 15.5 v4 M27.5 19.5 q-5 5 -9.5 1 M27.5 19.5 q5 5 9.5 1" stroke="#1A1210" stroke-width="2.3" fill="none" stroke-linecap="round"/>
<g stroke="#1A1210" stroke-width="1.5" opacity=".45" stroke-linecap="round"><path d="M42 14 l26 -4 M42 19 l26 3 M4 16 l-26 -3 M4 21 l-26 3"/></g></g>`}
// card portrait uses scoped colours so each card keeps its own look
function portraitSVG(sp,breed,pfx){
  if(sp==='other')return `<svg viewBox="0 0 100 100"><rect width="100" height="100" rx="18" fill="#E8EEFF"/><g transform="translate(22 20) scale(2.35)" fill="#2457F5" opacity=".9"><ellipse cx="12" cy="16" rx="5" ry="4.2"/><circle cx="5.5" cy="10" r="2.2"/><circle cx="9.5" cy="6" r="2.2"/><circle cx="14.5" cy="6" r="2.2"/><circle cx="18.5" cy="10" r="2.2"/></g></svg>`;
  const c=sp==='dog'?(DOG_COL[breed]||DOG_DEF):(CAT_COL[breed]||CAT_DEF);
  const vars=sp==='dog'?{'dog-fur':c[0],'dog-hi':c[1],'dog-shade':c[2],'dog-ear':c[3]}:{'cat-fur':c[0],'cat-hi':c[1],'cat-shade':c[2],'cat-stripe':c[3],'cat-chest':c[4]};
  const art=(sp==='dog'?dogArt(pfx):catArt(pfx)).replace(/var\(--([a-z-]+)\)/g,(m,k)=>vars[k]||m);
  return sp==='dog'?`<svg viewBox="70 30 270 250">${art}</svg>`:`<svg viewBox="10 30 250 250">${art}</svg>`;
}

/* ================= QR (decorative pattern) ================= */
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
function qrMatrix(text,n=25){const r=rng(hash(text)),m=[];for(let y=0;y<n;y++){m[y]=[];for(let x=0;x<n;x++)m[y][x]=r()>.52}
  const f=(ox,oy)=>{for(let y=-1;y<8;y++)for(let x=-1;x<8;x++){const X=ox+x,Y=oy+y;if(X<0||Y<0||X>=n||Y>=n)continue;const ring=Math.max(Math.abs(x-3),Math.abs(y-3));m[Y][X]=x>=0&&y>=0&&x<7&&y<7&&ring!==2}};f(0,0);f(n-7,0);f(0,n-7);return m}
function realQR(text){try{if(!window.qrcode)return null;const q=window.qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount(),m=[];for(let y=0;y<n;y++){m[y]=[];for(let x=0;x<n;x++)m[y][x]=q.isDark(y,x)}return m}catch(e){return null}}
const SITE=/^https?:/.test(location.protocol)&&location.hostname!=='localhost'&&!/claude|artifact/.test(location.hostname)?location.origin:'https://indiapetinsurance.com';
const profileURL=id=>id?`${SITE}/p/${id}`:`${SITE}/`;
function qrFor(idNo){return realQR(profileURL(idNo))||qrMatrix(idNo||'x')}
function qrSVG(idNo){const m=qrFor(idNo),n=m.length;let r='';m.forEach((row,y)=>row.forEach((v,x)=>{if(v)r+=`M${x} ${y}h1v1h-1z`}));return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR code"><path d="${r}" fill="#0D1B3E"/></svg>`}

/* ================= STATE ================= */
const blank=()=>({species:'dog',name:'',breed:'',otherKind:'',gender:'',neutered:'',dobMode:'age',dob:'',ageY:'',ageM:'',weight:'',colour:'',marks:'',
  lic:'',licNo:'',licAuth:'',kci:'',kciNo:'',chip:'',chipNo:'',
  records:'',rabies:'',core:'',deworm:'',conditions:'',meds:'',
  clinicNone:false,clinic:'',clinicArea:'',doctor:'',doctorPh:'',cOwner:'',cOwnerPh:'',clinicPh:'',
  oName:'',oMobile:'',oVerified:false,oEmail:'',oHouse:'',oLocality:'',oCity:'Jammu',oState:'Jammu and Kashmir',oPin:'',eName:'',eMobile:'',
  kycType:'',kycNo:'',
  pubPhone:true,pubAddr:'locality',pubArea:true,pubVet:true,pubAllergy:true,photoCheck:'',petKey:'',
  cTerms:false,cWa:false,cMkt:false,idNo:'',createdAt:''});
let S=blank();
const MEM={photo:'',pcheck:'',docs:[],kycFiles:[],angles:{}}; // files stay in memory only
/* ---------- Where did this visitor come from? (saved with the ID) ---------- */
const SRC=(()=>{try{let s=JSON.parse(sessionStorage.getItem('ipi-src')||'null');if(!s){const u=new URLSearchParams(location.search);s={landing:location.pathname,ref:document.referrer?new URL(document.referrer).hostname:''};['utm_source','utm_medium','utm_campaign','gclid','fbclid'].forEach(k=>{const v=u.get(k);if(v)s[k]=v.slice(0,60)});sessionStorage.setItem('ipi-src',JSON.stringify(s))}return s}catch(e){return {}}})();
function srcSummary(){const s=SRC,via=s.gclid?'Google Ads':s.fbclid?'Meta Ads':s.utm_source?s.utm_source+(s.utm_medium?'/'+s.utm_medium:''):s.ref&&!s.ref.includes(location.hostname)?s.ref:'direct';return `${S.entry==='insurance'?'Insurance quote':'Free ID'} · landed on ${s.landing||'/'} · ${via}${s.utm_campaign?' · '+s.utm_campaign:''}`}
/* ---------- Backend API ---------- */
let ME={user:null,pets:[],api:false};
async function api(path,body){
  const opt={method:body?'POST':'GET',credentials:'same-origin',headers:{'X-Requested-With':'XMLHttpRequest'}};if(S&&S.petKey)opt.headers['X-Pet-Key']=S.petKey;
  if(body instanceof FormData)opt.body=body;else if(body){opt.body=JSON.stringify(body);opt.headers['Content-Type']='application/json'}
  let r;try{r=await fetch('/api/'+path,opt)}catch(e){throw {offline:true}}
  let j=null;try{j=await r.json()}catch(e){}
  if(!j)throw {offline:true,status:r.status};
  if(!r.ok||!j.ok)throw {status:r.status,...j};
  return j}
async function refreshMe(){try{const j=await api('auth.php?action=me');ME={user:j.user,pets:j.pets||[],profile:j.profile||{},api:true}}catch(e){ME={user:null,pets:[],api:!e.offline}}
  const nl=document.getElementById('navLogin');if(nl&&ME.user){nl.textContent='My account';nl.href=ME.user.role==='owner'?'/account/':'/admin/'}}
const dataURLtoBlob=u=>{const [h,b]=u.split(','),m=h.match(/:(.*?);/)[1],bin=atob(b),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:m})};
const SKEY='ipi-id-draft-v1';
function save(){try{const o={...S};delete o.kycNo;localStorage.setItem(SKEY,JSON.stringify(o))}catch(e){}}
function load(){try{const o=JSON.parse(localStorage.getItem(SKEY)||'null');if(o)S={...blank(),...o}}catch(e){}}

/* ================= CARD RENDER ================= */
function ageText(d){
  if(d.dobMode==='dob'&&d.dob){const b=new Date(d.dob),n=new Date();let m=(n.getFullYear()-b.getFullYear())*12+n.getMonth()-b.getMonth();if(n.getDate()<b.getDate())m--;if(m<0||isNaN(m))return '';return m<12?`${m} mo`:`${Math.floor(m/12)} yr${m%12?` ${m%12} mo`:''}`}
  if(d.ageY||d.ageM){return `${d.ageY?d.ageY+' yr':''}${d.ageM?' '+d.ageM+' mo':''}`.trim()}return ''}
function idNumber(d){const sc=SC[d.oState]||'IN';const yy=String(new Date().getFullYear()).slice(2);return `IPI-${sc}-${yy}-${String(hash((d.name||'x')+d.breed+d.oMobile+d.createdAt)%900000+100000)}`}
function cardFront(d,o={}){
  const nm=d.name||('Your '+petWord(d));
  const photo=o.photo?`<img src="${o.photo}" alt="">`:portraitSVG(d.species,d.breed,o.pfx||'p');
  const sex=d.gender?({m:'Male',f:'Female',u:'Not sure'}[d.gender]||'—'):'—';
  const vax=!!(d.rabies||d.records==='yes'), lic=d.lic==='yes', chip=d.chip==='yes', kci=d.kci==='yes';
  return `<div class="idc"><div class="holo"></div>
  <div class="top"><div class="brand"><i>${PAW.replace('currentColor','#2457F5')}</i>IndiaPetInsurance.com</div><span class="kind">${KIND_LABEL(d)}</span></div>
  <div class="photo">${photo}</div>
  <div class="info">
    <div class="nm ${o.flash==='name'?'fill':''}">${esc(nm)}</div>
    <div><div class="lbl">${isOther(d)?'Type':'Breed'}</div><div class="val ${o.flash==='breed'?'fill':''}">${esc((d.breed==='Other'&&d.otherKind)||d.breed||'—')}</div></div>
    <div class="row"><div><div class="lbl">Sex</div><div class="val">${sex}${d.neutered==='yes'?' · '+(d.gender==='f'?'Spayed':'Neutered'):''}</div></div><div><div class="lbl">Age</div><div class="val">${esc(ageText(d)||'—')}</div></div></div>
    <div><div class="lbl">ID No.</div><div class="idno">${esc(d.idNo||'IPI-••-••-••••••')}</div></div>
  </div>
  <div class="badges"><span class="bdg ${vax?'on':''}">${vax?'✓':'○'} Vaccinated</span><span class="bdg ${lic?'on':''}">${lic?'✓':'○'} Licensed</span>${kci?'<span class="bdg on">✓ KCI</span>':''}<span class="bdg ${chip?'on':''}">${chip?'✓':'○'} Chip</span></div>
  <div class="qr">${qrSVG(d.idNo||'')}</div><div class="band"></div></div>`}
function cardBack(d){
  const nm=d.name||'This pet';
  const phone=d.pubPhone&&d.oMobile?`+91 ${d.oMobile.slice(0,5)} ${d.oMobile.slice(5)}`:'Hidden by owner';
  const addr=d.pubAddr==='hidden'?'Hidden':d.pubAddr==='exact'?[d.oHouse,d.oLocality,d.oCity].filter(Boolean).join(', '):[d.oLocality,d.oCity].filter(Boolean).join(', ');
  const mrz=(`IPI<${(d.idNo||'').replace(/-/g,'<')}<<${(nm).toUpperCase().replace(/[^A-Z]/g,'<')}`+'<'.repeat(40)).slice(0,44);
  return `<div class="idc back"><div class="bk">
   <div class="full found">If found, please scan the QR<br>or call ${esc(d.oName?d.oName.split(' ')[0]:'my family')}.</div>
   <div><div class="lbl">Owner phone</div><div class="val">${esc(phone)}</div></div>
   <div><div class="lbl">Area</div><div class="val">${esc(addr||'—')}</div></div>
   <div><div class="lbl">Primary vet</div><div class="val">${d.pubVet?esc(d.doctor?('Dr. '+d.doctor.replace(/^dr\.?\s*/i,'')):(d.clinic||'—')):'Hidden'}</div></div>
   <div><div class="lbl">Clinic</div><div class="val">${d.pubVet?esc(d.clinic||'—'):'Hidden'}</div></div>
   <div class="full"><div class="lbl">Allergies / notes</div><div class="val">${d.pubAllergy?esc(d.conditions||'None declared'):'Hidden'}</div></div>
  </div><div class="mrz">${esc(mrz)}</div><div class="band"></div></div>`}
function sample(sp,name,breed){return {...blank(),species:sp,name,breed,gender:'m',neutered:'yes',dobMode:'age',ageY:'3',rabies:'2026-03-10',records:'yes',lic:'yes',chip:'yes',oName:'Rahul Sharma',oMobile:'9876543210',oLocality:'Gandhi Nagar',oCity:'Jammu',oState:'Jammu and Kashmir',clinic:'City Vet Clinic, Jammu',doctor:'Mehta',conditions:'Allergic to chicken',idNo:'IPI-JK-26-418302'}}

/* Sample wallet card on the kit pages */
if(!$('#heroCard')&&$('#kitCard'))$('#kitCard').innerHTML=cardFront(sample('dog','Golu','Labrador'),{pfx:'k'});
/* ================= LANDING (home page only) ================= */
if($('#heroCard')){
$('#heroCard').innerHTML=cardFront(sample('dog','Golu','Labrador'),{pfx:'h'});
$('#exFront').innerHTML=cardFront(sample('dog','Golu','Labrador'),{pfx:'e'});
$('#exBack').innerHTML=cardBack(sample('dog','Golu','Labrador'));
// rotating names
const NAMES=['Golu','Sheru','Moti','Bholu','Simba','Tommy','Laddoo','Kalu','Chikoo','Billu','Bruno','Mithu'];let ni=0;
if(!reduce&&window.ipiHero==='b')setInterval(()=>{ni=(ni+1)%NAMES.length;$('#rot').innerHTML=`<span>${NAMES[ni]}</span>`},2200);
// explainer hotspots
function hot(i){$$('.ex-item').forEach(e=>e.classList.toggle('on',+e.dataset.h===i));$$('.hot').forEach(e=>e.setAttribute('aria-pressed',+e.dataset.h===i));$('#exFlip').classList.remove('flipped')}
$$('[data-h]').forEach(b=>b.addEventListener('click',()=>hot(+b.dataset.h)));
$('#exFlip').addEventListener('click',()=>$('#exFlip').classList.toggle('flipped'));
// breeds marquee
const allB=[...INDIAN_DOGS.map(b=>[b,1]),...WORLD_DOGS.map(b=>[b,0]),...CATS.map(b=>[b,b.includes('Indian')||b==='Bombay'?0:0])];
$('#breedCount').textContent=(INDIAN_DOGS.length+WORLD_DOGS.length+CATS.length)+'';
const half=Math.ceil(allB.length/2), mk=a=>{const h=a.map(([b,i])=>`<span class="${i?'in':''}">${esc(b)}</span>`).join('');return h+h};
const mix=(arr)=>arr.sort((a,b)=>hash(a[0])-hash(b[0]));
$('#mq1').innerHTML=mk(mix(allB.slice(0,half)));$('#mq2').innerHTML=mk(mix(allB.slice(half)));
// Safety kit wallet card + real scannable QR for the sample profile
{const kc=$('#kitCard');if(kc)kc.innerHTML=cardFront(sample('dog','Golu','Labrador'),{pfx:'k'});
 let qrTries=0;const drawQR=()=>{const el=$('#demoQR');if(!el)return;const m=realQR(SITE+'/p/DEMO');if(!m){if(++qrTries<25)setTimeout(drawQR,400);return}const n=m.length;let r='';m.forEach((row,y)=>row.forEach((v,x)=>{if(v)r+=`M${x} ${y}h1v1h-1z`}));el.innerHTML=`<svg viewBox="-2 -2 ${n+4} ${n+4}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect x="-2" y="-2" width="${n+4}" height="${n+4}" fill="#fff"/><path d="${r}" fill="#0D1B3E"/></svg>`};drawQR();
 // pet photo cards: tap to flip to the ID
 $$('.pc').forEach((c,i)=>{const q=c.querySelector('.pc-qr');if(q){const m=qrMatrix('pc'+i,17);let r='';m.forEach((row,y)=>row.forEach((v,x)=>{if(v)r+=`M${x} ${y}h1v1h-1z`}));q.innerHTML=`<svg viewBox="0 0 17 17" shape-rendering="crispEdges"><path d="${r}" fill="#0D1B3E"/></svg>`}
   c.addEventListener('click',()=>c.classList.toggle('flip'))})}
// Scan demo: what a finder sees
let unlocked=false;
function profile(anim){const s=$('#qrScreen');
  s.innerHTML=`<div class="profile ${anim?'wz-q anim':''}" style="padding:14px"><div class="hdr"><small>Found · public profile</small><b>Hi, I'm Golu!</b><span style="font-size:.82rem">Labrador · Male · 3 yrs</span></div>
  <div class="callbtn">📞 Call Rahul (owner)</div><div class="prow"><span>Area</span>Gandhi Nagar, Jammu</div><div class="prow"><span>Vet</span>Dr. Mehta, City Vet Clinic</div><div class="prow"><span>Note</span>Friendly. Allergic to chicken.</div>
  <div class="locked" id="lockBox">${unlocked?recHTML():`<b>🔒 Medical records</b><span style="font-size:.78rem;color:var(--muted)">Try it: type any 4 digits</span><div class="otp">${[0,1,2,3].map(i=>`<input inputmode="numeric" maxlength="1" aria-label="Digit ${i+1}">`).join('')}</div>`}</div></div>`;
  const ins=[...s.querySelectorAll('.otp input')];ins.forEach((inp,i)=>inp.addEventListener('input',()=>{inp.value=inp.value.replace(/\D/g,'');if(inp.value&&ins[i+1])ins[i+1].focus();if(ins.every(x=>x.value)){unlocked=true;$('#lockBox').innerHTML=recHTML()}}))}
const recHTML=()=>`<b>🔓 Medical records</b><div class="records"><div><span>Anti-rabies</span><span>Mar 2026</span></div><div><span>DHPPi</span><span>Mar 2026</span></div><div><span>Deworming</span><span>Due Nov</span></div></div>`;
$('#scanBtn').onclick=()=>{unlocked=false;$('#qrScreen').innerHTML=`<div class="scan-view dark"><div><div class="scan-box"></div><p style="margin-top:14px">Reading tag…</p></div></div>`;setTimeout(()=>profile(true),reduce?50:1200);$('#scanBtn').textContent='Scan again'};
// counters
let counted=false;new IntersectionObserver(es=>{if(es[0].isIntersecting&&!counted){counted=true;$$('[data-count]').forEach(el=>{const to=+el.dataset.count,suf=el.dataset.suffix||'';if(reduce){el.textContent=to+suf;return}const t0=performance.now();const f=t=>{const k=Math.min(1,(t-t0)/1500);el.textContent=Math.round(to*(1-Math.pow(1-k,3))).toLocaleString('en-IN')+suf;if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)})}},{threshold:.3}).observe($('#dash'));
// 5+1
$('#paws').innerHTML=[0,1,2,3,4].map(i=>`<div class="pawslot" id="ps${i}">${PAW}</div>`).join('')+`<span class="plusx">+</span><div class="pawslot stray" id="ps5"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg></div>`;
let pn=0;const MM=['Tap to protect a dog or cat.','One protected.','Two protected.','Three protected.','Four. One more!','Five protected. A street dog gets treated today ♥'];
$('#protectBtn').onclick=()=>{if(pn>=5){pn=0;$$('.pawslot').forEach(p=>p.classList.remove('on'));$('#mmsg').textContent=MM[0];$('#protectBtn').textContent='Protect one';return}$('#ps'+pn).classList.add('on');pn++;$('#mmsg').textContent=MM[pn];if(pn===5){setTimeout(()=>$('#ps5').classList.add('on'),400);$('#protectBtn').textContent='Start again'}};
$('#vetBtn').onclick=()=>{location.href='mailto:support@indiapetinsurance.com?subject='+encodeURIComponent('Clinic partnership')};

}

/* ================= WIZARD ================= */
const STEPS=['name','breed','basics','photo','health','owner','review'];
const TITLES={name:'Name',breed:'Breed',basics:'About',photo:'Photo',health:'Health',owner:'Your details',review:'Review'};
let step=0, goal='', flash='', errs={}, view='steps', otpSent=false;
const wiz=$('#wiz'), Q=$('#wzQ');
function firstIncomplete(){for(let i=0;i<STEPS.length;i++){if(Object.keys(validate(STEPS[i])).length)return i}return STEPS.length-1}
function prefill(){const p=(ME&&ME.profile)||{},u=(ME&&ME.user)||{};return {oName:u.name||p.oName||'',oMobile:u.mobile||p.oMobile||'',oEmail:p.oEmail||'',oHouse:p.oHouse||'',oLocality:p.oLocality||'',oCity:p.oCity||'Jammu',oState:p.oState||'Jammu and Kashmir',oPin:p.oPin||'',eName:p.eName||'',eMobile:p.eMobile||''}}
function resetFlow(){MEM.pw='';MEM.pwMode='';MEM.photo='';MEM.pcheck='';MEM.docs=[];MEM.kycFiles=[];MEM.angles={};orderStep='';insStep='';order={prod:'kit',size:'M',pay:'online'};ins={plan:'popular',ill:'',pre:'',vacc:'',agree:false};step=0}
function open(spc,g,fresh){(window.ipiTrack||function(){})('id_creation_started',{species:spc||'',entry:g||'id'});load();if(fresh){S={...blank(),...prefill()};resetFlow();save()}goal=g||'';errs={};if(goal==='insure'&&!S.idNo)S.entry='insurance';else if(!S.name&&!S.idNo)S.entry=S.entry||'id';
  if(S.idNo&&S.cTerms){view='result'}else{view='steps';if(!S.name){if(spc)S.species=spc;step=0}else step=firstIncomplete()}
  wiz.hidden=false;document.body.classList.add('wiz-open');try{if(!(history.state&&history.state.ipiWiz))history.pushState({ipiWiz:1},'')}catch(e){}render();if(innerWidth>900)setTimeout(()=>{const f=Q.querySelector('input,button');f&&f.focus({preventScroll:true})},60)}
function close(){save();wiz.hidden=true;document.body.classList.remove('wiz-open');if(window.__ipiKick)window.__ipiKick();if(document.body.dataset.page==='account')location.reload()}
$$('[data-start]').forEach(b=>b.addEventListener('click',()=>{open(b.dataset.start,b.dataset.goal,!!b.dataset.new);const k=b.dataset.kit;if(k&&KITS[k]&&(S.species==='dog'||S.species==='cat'||!S.species)){order.prod=k;if(!KP().cod)order.pay='online';if(view==='result'){const o=$('#b-order');if(o){orderStep='';o.innerHTML=orderHTML();bindOrder();setTimeout(()=>jump('order'),300)}}}}));
{const q=new URLSearchParams(location.search).get('start');if(q==='dog'||q==='cat')setTimeout(()=>open(q),300);else if(q==='other')setTimeout(()=>open('other','',true),300)}
/* Owner portal: open an existing ID to download the card, order the kit or get a quote */
async function showPet(idNo,act){try{const j=await api('mypet.php?id='+encodeURIComponent(idNo));S={...blank(),...j.data,idNo:j.id_no,saved:true,cTerms:true,createdAt:j.created_at};resetFlow();MEM.photo=j.photo||'';goal=act==='quote'?'insure':'';view='result';wiz.hidden=false;document.body.classList.add('wiz-open');render();if(act==='kit')setTimeout(()=>jump('order'),450)}catch(e){toast(e.error||'Could not open this ID. Please try again.')}}
$$('[data-pet]').forEach(b=>b.addEventListener('click',()=>showPet(b.dataset.pet,b.dataset.act)));
$('#wzClose').onclick=close;
/* Phones: hide the bottom buttons while the keyboard is open and keep the field being typed in view */
const isPhone=()=>innerWidth<=900;
function keepVisible(el){if(!el)return;setTimeout(()=>{try{el.scrollIntoView({block:'center',behavior:'smooth'})}catch(_){el.scrollIntoView()}},250)}
const typingField=()=>{const a=document.activeElement;return a&&wiz&&wiz.contains(a)&&a.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea')?a:null};
let vvBase=0,vvW=0;
function kbUpdate(){
  if(!wiz||wiz.hidden||!isPhone()){document.body.classList.remove('kb');return}
  const vv=window.visualViewport;
  let open;
  if(vv){if(vv.width!==vvW){vvW=vv.width;vvBase=0}vvBase=Math.max(vvBase,vv.height);open=vvBase-vv.height>140&&!!typingField()}
  else open=!!typingField();               // older browsers: assume the keyboard is open while a field has focus
  document.body.classList.toggle('kb',open);
}
if(wiz){
  wiz.addEventListener('focusin',e=>{if(isPhone()&&typingField()){kbUpdate();keepVisible(e.target);setTimeout(kbUpdate,350)}});
  wiz.addEventListener('pointerdown',()=>{if(window.visualViewport&&!typingField())vvBase=Math.max(vvBase,window.visualViewport.height)},{capture:true});
  wiz.addEventListener('focusout',()=>setTimeout(kbUpdate,150));
  if(window.visualViewport){const vv=window.visualViewport;const fit=()=>{if(wiz.hidden)return;if(isPhone()){wiz.style.height=vv.height+'px';wiz.style.top=vv.offsetTop+'px';const t=typingField();if(t)keepVisible(t)}else{wiz.style.height='';wiz.style.top=''}kbUpdate()};vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit)}
  addEventListener('orientationchange',()=>{vvBase=0;setTimeout(kbUpdate,400)});
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!wiz.hidden)close()});
$('#wzFlipBtn').onclick=()=>$('#wzFlip').classList.toggle('flipped');
$('#wzSide').addEventListener('click',e=>{if(e.target.closest('.flipper'))$('#wzFlip').classList.toggle('flipped')});

const sp=()=>S.species==='cat'?'cat':'dog';
const NM=()=>S.name||('your '+petWord());
const fld=(k,label,inp,hint,opt)=>`<div class="fld"><label for="f_${k}">${label}${opt?' <span class="opt">(optional)</span>':''}</label>${inp}${errs[k]?`<span class="errm">${errs[k]}</span>`:hint?`<span class="hint">${hint}</span>`:''}</div>`;
const txt=(k,ph='',type='text',extra='')=>`<input class="inp ${errs[k]?'err':''}" id="f_${k}" data-k="${k}" type="${type}" placeholder="${esc(ph)}" value="${esc(S[k])}" ${extra}>`;
const choice=(k,opts,cls='choices')=>`<div class="${cls}" role="group">${opts.map(([v,l,s])=>`<button type="button" class="choice" data-set="${k}" data-v="${v}" aria-pressed="${S[k]===v}">${l}${s?`<small>${s}</small>`:''}</button>`).join('')}</div>${errs[k]?`<span class="errm">${errs[k]}</span>`:''}`;
const yn=(k,extra=[])=>choice(k,[['yes','Yes'],['no','No'],...extra]);
const drop=(id,label,sub,multi,accept='image/*,.pdf')=>`<label class="drop" for="${id}"><input type="file" id="${id}" ${multi?'multiple':''} accept="${accept}"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#2457F5" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg><b>${label}</b><span>${sub}</span></label>`;
const filesHTML=(arr,key)=>arr.length?`<div class="files">${arr.map((f,i)=>`<span class="file">✓ <span>${esc(f.name)}</span><button type="button" data-rm="${key}" data-i="${i}" aria-label="Remove ${esc(f.name)}">×</button></span>`).join('')}</div>`:'';

const VIEWS={
 name:()=>`<span class="qn">${S.entry==='insurance'?'Your insurance quote':'Let\'s start'}</span><h2>${S.entry==='insurance'?'Who are we protecting?':'Who\'s getting the ID?'}</h2>
  <div class="spc-seg" role="group" aria-label="Dog or cat">${['dog','cat'].map(s=>`<button type="button" class="choice" data-set="species" data-v="${s}" aria-pressed="${S.species===s}">${portraitSVG(s,'','sp'+s)}<span>${s==='dog'?'Dog':'Cat'}</span></button>`).join('')}</div>
  ${S.entry==='insurance'?'':`<button type="button" class="sp-other" data-set="species" data-v="other" aria-pressed="${isOther()}"><span aria-hidden="true">${isOther()?'✓':'🦜 🐇 🐢'}</span> Other pet: bird, rabbit, turtle, horse and more</button>`}
  <div class="fld"><label for="f_name">${isOther()?'Your pet\'s':sp()==='dog'?'Your dog\'s':'Your cat\'s'} name</label>${txt('name',isOther()?'e.g. Mithu':sp()==='dog'?'e.g. Sheru':'e.g. Billu','text','maxlength="16" autocomplete="off" autocapitalize="words"').replace('class="inp ','class="inp big ')}${errs.name?`<span class="errm">${errs.name}</span>`:''}</div>
  <div class="pills">${(isOther()?['Mithu','Raja','Coco','Pinky','Chiku','Bunny']:sp()==='dog'?['Sheru','Moti','Bholu','Tommy','Laddoo','Bruno']:['Billu','Simba','Kittu','Oreo','Chinki','Mishti']).map(n=>`<button type="button" class="pill" data-set="name" data-v="${n}" aria-pressed="${S.name===n}">${n}</button>`).join('')}</div>`,
 breed:()=>{if(isOther())return `<span class="qn">Type</span><h2>What kind of pet is ${esc(NM())}?</h2>
  <div class="pills">${POP.other.map(b=>`<button type="button" class="pill" data-set="breed" data-v="${esc(b)}" aria-pressed="${S.breed===b}">${esc(b.replace(' (Budgerigar)',''))}</button>`).join('')}</div>
  <div class="fld"><label for="bq">Search ${OTHER_PETS.reduce((a,g)=>a+g[1].length,0)} kinds of pets</label><input class="inp ${errs.breed?'err':''}" id="bq" placeholder="Type to search, e.g. Lovebird" autocomplete="off">${errs.breed?`<span class="errm">${errs.breed}</span>`:''}</div>
  <div class="blist" id="blist" role="listbox" aria-label="Kinds of pets">${OTHER_PETS.map(([g,arr])=>`<div class="grp">${g}</div>`+arr.map(b=>`<button type="button" role="option" data-set="breed" data-v="${esc(b)}" aria-selected="${S.breed===b}">${esc(b)}</button>`).join('')).join('')}</div>
  ${S.breed==='Other'?fld('otherKind','What kind of pet?',txt('otherKind','e.g. Tortoise, Ferret, Iguana','text','maxlength="40" autocapitalize="words"'),'',0):S.breed?`<span class="ok-tag">✓ Selected: ${esc(S.breed)}</span>`:''}
  <p class="hint">Indian wild birds and animals, like the rose-ringed parakeet, hill mynah, munia and Indian star tortoise, are protected by law and can't be kept as pets.</p>`;
  const list=sp()==='dog'?[['Indian breeds',INDIAN_DOGS],['All breeds',WORLD_DOGS],['Other',['Mixed breed','Not sure']]]:[['Cat breeds',CATS],['Other',['Mixed breed','Not sure']]];
  return `<span class="qn">Breed</span><h2>${esc(NM())} is a…</h2>
  <div class="pills">${POP[sp()].map(b=>`<button type="button" class="pill" data-set="breed" data-v="${esc(b)}" aria-pressed="${S.breed===b}">${esc(b.replace(' (Indian Pariah)','').replace(' (Indie)',''))}</button>`).join('')}</div>
  <div class="fld"><label for="bq">Search ${list.reduce((a,g)=>a+g[1].length,0)} breeds</label><input class="inp ${errs.breed?'err':''}" id="bq" placeholder="Type to search, e.g. Rajapalayam" autocomplete="off">${errs.breed?`<span class="errm">${errs.breed}</span>`:''}</div>
  <div class="blist" id="blist" role="listbox" aria-label="Breeds">${list.map(([g,arr])=>`<div class="grp">${g}</div>`+arr.map(b=>`<button type="button" role="option" data-set="breed" data-v="${esc(b)}" aria-selected="${S.breed===b}">${esc(b)}${INDIAN_DOGS.includes(b)?'<small>Indian</small>':''}</button>`).join('')).join('')}</div>
  ${S.breed?`<span class="ok-tag">✓ Selected: ${esc(S.breed)}</span>`:''}`},
 basics:()=>`<span class="qn">About</span><h2>Tell us about ${esc(NM())}.</h2>
  <div class="fld"><span class="lb">Sex</span>${choice('gender',[['m','Male'],['f','Female'],...(isOther()?[['u','Not sure']]:[])])}</div>
  <div class="fld"><span class="lb">Age</span><div class="pills"><button type="button" class="pill" data-set="dobMode" data-v="age" aria-pressed="${S.dobMode!=='dob'}">Roughly</button><button type="button" class="pill" data-set="dobMode" data-v="dob" aria-pressed="${S.dobMode==='dob'}">Exact birth date</button></div></div>
  ${S.dobMode==='dob'?fld('dob','Date of birth',txt('dob','','date',`max="${new Date().toISOString().slice(0,10)}"`)):`<div class="grid2">${fld('ageY','Years',txt('ageY','3','number','min="0" max="30" inputmode="numeric"'))}${fld('ageM','Months',txt('ageM','0','number','min="0" max="11" inputmode="numeric"'))}</div>`}
  ${fld('colour','Colour and marks',txt('colour','e.g. Golden, white patch on chest'),'Helps a finder match the photo',1)}`,
 photo:()=>{const n=esc(NM()),st=MEM.pcheck,other=sp()==='dog'?'cat':'dog',w=esc(petWord());
  if(!MEM.photo)return `<span class="qn">Photo</span><h2>Add a photo of ${n}.</h2><p class="sub">It goes on the ID card, so a finder can match ${n}. ${isOther()?'':`Our AI checks it's really a ${sp()}.`}</p>
   ${drop('f_photo','Take or upload a photo','A clear photo of '+NM()+'\'s face, in good light.',false,'image/*')}${errs.photo?`<span class="errm">${errs.photo}</span>`:''}`;
  const msg={scanning:`<div class="pmsg wait"><b>Checking the photo…</b></div>`,
   ok:`<div class="pmsg ok"><b>✓ ${isOther()?'Looking good.':`${sp()==='dog'?'Dog':'Cat'} spotted! Looking good.`}</b></div>`,
   error:`<div class="pmsg ok"><b>✓ Photo added.</b></div>`,
   manual:`<div class="pmsg ok"><b>✓ Photo added.</b><span>Our team will take a quick look at it.</span></div>`,
   other:`<div class="pmsg bad"><b>This looks like a ${other}, not a ${sp()}.</b><span>Choose a photo of ${n}, or switch if ${n} is a ${other}.</span><div class="pacts"><label class="btn btn-blue btn-sm" for="f_photo">Choose another photo</label><button type="button" class="btn btn-ghost btn-sm" data-switchsp="${other}">${n} is a ${other}</button></div></div>`,
   none:`<div class="pmsg bad"><b>We couldn't spot ${/^[aeiou]/.test(w)?'an':'a'} ${w} in this photo.</b><span>Try a clear, bright photo where ${n} fills most of the picture.</span><div class="pacts"><label class="btn btn-blue btn-sm" for="f_photo">Choose another photo</label><button type="button" class="linkbtn" data-usephoto>This is ${n}, use it anyway</button></div></div>`}[st]||'';
  return `<span class="qn">Photo</span><h2>${st==='ok'||st==='error'||st==='manual'?`Great photo of ${n}!`:`Add a photo of ${n}.`}</h2>
   <div class="pview"><div class="pimg ${st==='scanning'?'scanning':''}"><img src="${MEM.photo}" alt="${n}"><i></i></div><div>${msg}
   ${st==='scanning'||st==='other'||st==='none'?'':`<label class="btn btn-ghost btn-sm" for="f_photo">Change photo</label>`}</div></div>
   <input type="file" id="f_photo" accept="image/*" hidden>${errs.photo?`<span class="errm">${errs.photo}</span>`:''}`},
 health:()=>`<span class="qn">Health</span><h2>${isOther()?`Health records for ${esc(NM())}`:`Is ${esc(NM())} vaccinated?`}</h2>
  ${isOther()?'<p class="sub">Add whatever you have. You can skip this and add it later.</p><span class="lb">Vaccinated?</span>':''}${choice('records',[['yes','Yes'],['some','Some'],['no','No / not sure']])}
  ${fld('rabies',isOther()?'Last vaccine':'Last anti-rabies vaccine',txt('rabies','','date',`max="${new Date().toISOString().slice(0,10)}"`),'We\'ll remind you before the next one',1)}
  <div class="fld"><span class="lb">${isOther()?'Vet records':'Vaccination card'} <span class="opt">(optional)</span></span>${drop('f_docs','Add a photo or PDF','You can also add it later.',true)}${filesHTML(MEM.docs,'docs')}</div>
  <div class="grid2">${fld('conditions','Allergies or conditions',txt('conditions','e.g. Allergic to chicken'),'',1)}${fld('clinic','Vet clinic',txt('clinic','e.g. City Vet Clinic'),'',1)}</div>`,
 owner:()=>`<span class="qn">You</span><h2>Who should a finder call?</h2><p class="sub">This also creates your account, so you can see ${esc(NM())}'s records anytime. Free for 3 months, then ₹299 for 12 months.</p>
  ${fld('oName','Your name',txt('oName','Full name','text','autocomplete="name" autocapitalize="words"'))}
  <div class="fld"><label for="f_oMobile">WhatsApp number</label><div class="pfx"><span>+91</span>${txt('oMobile','10 digits','tel','inputmode="numeric" maxlength="10" autocomplete="tel-national"')}</div>
  ${errs.oMobile?`<span class="errm">${errs.oMobile}</span>`:'<span class="hint">A finder calls you on this. You choose what\'s shown on the next screen.</span>'}</div>
  ${loggedOwner()?`<div class="acct-note">✓ Saving to your account · ${esc(ME.user.name)}</div>`:`<div class="fld"><label for="f_pw">${MEM.pwMode==='login'?'Your account password':'Create a password'}</label><div class="pwbox"><input class="inp${errs.password?' err':''}" id="f_pw" type="password" data-mem="pw" value="${esc(MEM.pw||'')}" autocomplete="${MEM.pwMode==='login'?'current-password':'new-password'}" ${errs.password?'aria-invalid="true" ':''}aria-describedby="f_pw_h"><button type="button" class="pwshow" data-pwshow aria-label="Show password">Show</button></div>
  ${errs.password?`<span class="errm" id="f_pw_h">${esc(errs.password)}</span>`:`<span class="hint" id="f_pw_h">${MEM.pwMode==='login'?'This mobile already has an account. <a href="/account/?forgot" target="_blank" rel="noopener">Forgot password?</a>':'At least 8 characters. Log in later with your mobile number and this password.'}</span>`}</div>`}
  <div class="wa-opt"><label class="check"><input type="checkbox" data-chk="cWa" ${S.cWa?'checked':''}><span><b>Send ${esc(NM())}'s updates on WhatsApp</b><span class="hint">Vaccine reminders, ID card and order updates.</span></span></label>
  <label class="check"><input type="checkbox" data-chk="cMkt" ${S.cMkt?'checked':''}><span><b>Send me offers and care tips on WhatsApp</b><span class="hint">Optional. Reply STOP any time.</span></span></label></div>
  <div class="grid2">${fld('oCity','City',txt('oCity','e.g. Jammu','text','autocomplete="address-level2"'))}${fld('oLocality','Area or locality',txt('oLocality','e.g. Gandhi Nagar'),'',1)}</div>
  <div class="grid2">${fld('oState','State / UT',`<select class="inp" id="f_oState" data-k="oState">${STATES.map(s=>`<option ${S.oState===s?'selected':''}>${s}</option>`).join('')}</select>`)}${fld('oPin','PIN code',txt('oPin','6 digits','text','inputmode="numeric" maxlength="6" autocomplete="postal-code"'),'',1)}</div>
  ${fld('oEmail','Email',txt('oEmail','you@example.com','email','autocomplete="email"'),'For vaccine reminders and to reset your password',1)}`,
 review:()=>{const rows=[['name','Name & breed',`${S.name}, ${S.breed}`],['basics','About',[S.gender==='m'?'Male':S.gender==='f'?'Female':'',ageText(S),S.colour].filter(Boolean).join(' · ')||'—'],['health','Health',[{yes:'Vaccinated',some:'Some vaccines',no:'Not vaccinated'}[S.records]||'',S.rabies&&'Rabies '+fmt(S.rabies),MEM.docs.length&&MEM.docs.length+' document(s)',S.conditions,S.clinic].filter(Boolean).join(' · ')||'—'],['owner','You',`${S.oName} · +91 ${S.oMobile} · ${[S.oLocality,S.oCity].filter(Boolean).join(', ')}`]];
  return `<span class="qn">Last step</span><h2>Check ${esc(NM())}'s details.</h2><div class="review">${rows.map(([s,t,v])=>`<div class="rv"><b>${t}</b><p>${esc(v)}</p><button type="button" data-goto="${s}">Edit</button></div>`).join('')}</div>
  <div class="priv"><b>When someone scans ${esc(NM())}'s tag, show:</b>
  <div class="sw"><div><b>My phone number</b><span>So a finder can call you</span></div><button type="button" class="tgl" role="switch" data-tgl="pubPhone" aria-checked="${S.pubPhone}" aria-label="Show phone"></button></div>
  <div class="sw"><div><b>My area</b><span>Locality and city, never your house</span></div><button type="button" class="tgl" role="switch" data-tgl="pubArea" aria-checked="${S.pubArea!==false}" aria-label="Show area"></button></div>
  <div class="sw"><div><b>Vet, allergies and notes</b><span>Useful in an emergency</span></div><button type="button" class="tgl" role="switch" data-tgl="pubVet" aria-checked="${S.pubVet}" aria-label="Show vet and allergies"></button></div>
  <p class="hint">🔒 Vaccination records stay locked. Only you can open them.</p></div>
  <div class="price-note"><b>Free for 3 months.</b> Then ₹299 for 12 months if you want to keep the records and reminders. Nothing is charged automatically, and no card is needed today. If you don't renew, a finder still sees your pet's photo, name and your call button.</div>
  <label class="check"><input type="checkbox" data-chk="cTerms" ${S.cTerms?'checked':''}><span>These details are correct, and I agree to the <a href="/terms/" target="_blank" rel="noopener">Terms</a> and <a href="/privacy-policy/" target="_blank" rel="noopener">Privacy Policy</a>.</span></label>${errs.cTerms?`<span class="errm">${errs.cTerms}</span>`:''}`}
};
const fmt=d=>{if(!d)return '';const x=new Date(d);return isNaN(x)?d:x.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})};

function loggedOwner(){return !!(ME&&ME.user&&ME.user.role==='owner')}
function savedKeys(){let k={};try{k=JSON.parse(localStorage.getItem('ipi-keys')||'{}')||{}}catch(e){}return k}
function rememberKey(id,key){if(!id||!key)return;const k=savedKeys();k[id]=key;try{localStorage.setItem('ipi-keys',JSON.stringify(k))}catch(e){}}
function validate(id){const e={},ph=/^[6-9]\d{9}$/;
  if(id==='name'&&!S.name.trim())e.name='Please add a name.';
  if(id==='breed'&&!S.breed)e.breed=isOther()?'Choose what kind of pet, or "Other".':'Pick a breed, or choose "Mixed breed" or "Not sure".';
  if(id==='breed'&&isOther()&&S.breed==='Other'&&!(S.otherKind||'').trim())e.otherKind='Tell us what kind of pet.';
  if(id==='basics'){if(!S.gender)e.gender='Please choose one.';if(S.dobMode==='dob'&&S.dob&&new Date(S.dob)>new Date())e.dob='Birth date can\'t be in the future.'}
  if(id==='photo'){if(!MEM.photo)e.photo=`Add a photo of ${NM()} to continue.`;else if(MEM.pcheck==='scanning')e.photo='One second, still checking the photo.';else if(MEM.pcheck==='none'||MEM.pcheck==='other')e.photo='Choose another photo, or tap "use it anyway".'}
  if(id==='owner'&&!loggedOwner()){const pw=MEM.pw||'';if(MEM.pwMode==='login'?!pw:pw.length<8)e.password=MEM.pwMode==='login'?'Enter your account password.':'Create a password of at least 8 characters.'}
  if(id==='owner'){if(!S.oName.trim())e.oName='Please add your name.';if(!ph.test(S.oMobile))e.oMobile='Enter a valid 10-digit Indian mobile.';if(S.oEmail&&!/^\S+@\S+\.\S+$/.test(S.oEmail))e.oEmail='That email looks incomplete.';if(!S.oCity.trim())e.oCity='Add your city.';if(S.oPin&&!/^\d{6}$/.test(S.oPin))e.oPin='PIN codes are 6 digits.'}
  if(id==='review'&&!S.cTerms)e.cTerms='Please tick this to create the ID.';
  return e}
function pct(){const f=['name','breed','gender','records','oName','oMobile','oLocality','cTerms'];let n=f.filter(k=>S[k]).length+(MEM.photo?1:0)+(S.dob||S.ageY?1:0);return Math.min(100,Math.round(n/(f.length+2)*100))}
function updateCard(){
  const d={...S,idNo:S.idNo||''};
  $('#wzFront').innerHTML=cardFront(d,{photo:MEM.photo,flash,pfx:'w'});$('#wzBackCard').innerHTML=cardBack(d);flash='';
  const p=view==='result'?100:pct();$('#wzPct').textContent=p+'%';
  const pi=view==='result'?STEPS.length:step;$('#wzBar').style.width=(view==='result'?100:Math.max(4,(step/STEPS.length)*100))+'%';
  $('#wzLabel').textContent=view==='result'?`${S.name}'s ID is ready`:`${S.entry==='insurance'?'Quote · ':''}Step ${step+1} of ${STEPS.length} · ${STEPS[step]==='breed'&&isOther()?'Type':TITLES[STEPS[step]]}`;
}
function render(anim=true){
  if(view==='result'){renderResult();return}
  $('#wzBody').style.gridTemplateColumns='';$('#wzBody').style.gridTemplateRows='';$('#wzSide').hidden=false;$('#wzFoot').hidden=false;Q.removeAttribute('style');
  const id=STEPS[step];wiz.dataset.step=id;Q.className='wz-q'+(anim?' anim':'');Q.innerHTML=VIEWS[id]();
  const bt=$('#wzBackTop');if(bt)bt.hidden=step===0;
  $('#wzBack').style.visibility=step===0?'hidden':'visible';
  $('#wzNext').textContent=id==='review'?(S.entry==='insurance'?`Continue to ${S.name?S.name+"'s":'your'} quote →`:(S.name?`Create ${S.name}'s ID ✨`:'Create the ID ✨')):(id==='health'&&!hasInput(id)?'Skip for now':'Continue');
  bind();updateCard();
}
function hasInput(id){return id==='health'?!!(S.records||S.rabies||MEM.docs.length||S.conditions||S.clinic):true}
function bind(){
  Q.querySelectorAll('[data-k]').forEach(el=>el.addEventListener('input',()=>{let v=el.value;if(el.type==='tel'||['oPin','chipNo'].includes(el.dataset.k))v=v.replace(/\D/g,'');if(v!==el.value)el.value=v;S[el.dataset.k]=v;if(el.dataset.k==='oMobile'){S.oVerified=false;MEM.pwMode=''}delete errs[el.dataset.k];el.classList.remove('err');if(el.dataset.k==='name')flash='name';save();updateCard();if(el.dataset.k!=='oMobile')refreshNext()}));
  Q.querySelectorAll('[data-set]').forEach(b=>b.addEventListener('click',()=>{const prevSp=S.species;S[b.dataset.set]=b.dataset.v;delete errs[b.dataset.set];if(b.dataset.set==='breed')flash='breed';if(b.dataset.set==='species'&&b.dataset.v!==prevSp){S.breed='';S.otherKind=''}save();
    if(b.dataset.set==='species'){MEM.photo='';MEM.pcheck='';S.photoCheck='';render(false);const n=$('#f_name');if(n&&!S.name)n.focus();return}
    if(b.dataset.set==='name'&&STEPS[step]==='name'){render(false);return}
    if(b.dataset.set==='breed'){render(false);if(b.dataset.v==='Other'){const o=$('#f_otherKind');if(o)o.focus()}else setTimeout(next,350);return}render(false)}));
  Q.querySelectorAll('[data-tgl]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.tgl;S[k]=S[k]===false?true:!S[k];if(k==='pubVet')S.pubAllergy=S.pubVet;save();render(false)}));
  Q.querySelectorAll('[data-chk]').forEach(c=>c.addEventListener('change',()=>{S[c.dataset.chk]=c.checked;delete errs[c.dataset.chk];save();render(false)}));
  Q.querySelectorAll('[data-goto]').forEach(b=>b.addEventListener('click',()=>{step=STEPS.indexOf(b.dataset.goto);render()}));
  Q.querySelectorAll('[data-rm]').forEach(b=>b.addEventListener('click',()=>{MEM[b.dataset.rm].splice(+b.dataset.i,1);render(false)}));
  Q.querySelectorAll('[data-mem]').forEach(el=>el.addEventListener('input',()=>{MEM[el.dataset.mem]=el.value;delete errs[el.dataset.mem==='pw'?'password':el.dataset.mem];el.classList.remove('err')}));
  Q.querySelectorAll('[data-pwshow]').forEach(b=>b.addEventListener('click',()=>{const i=b.previousElementSibling;const sh=i.type==='password';i.type=sh?'text':'password';b.textContent=sh?'Hide':'Show';b.setAttribute('aria-label',sh?'Hide password':'Show password')}));
  const up=Q.querySelector('[data-usephoto]');if(up)up.onclick=()=>{MEM.pcheck='manual';S.photoCheck='manual';delete errs.photo;save();render(false)};
  const sw=Q.querySelector('[data-switchsp]');if(sw)sw.onclick=()=>{S.species=sw.dataset.switchsp;S.breed='';MEM.pcheck='ok';S.photoCheck='ok';delete errs.photo;save();step=STEPS.indexOf('breed');render();toast('Switched to '+S.species+'. Please pick the breed again.')};
  const bq=$('#bq');if(bq){bq.addEventListener('input',()=>{const q=bq.value.toLowerCase().trim();$('#blist').querySelectorAll('button').forEach(b=>b.hidden=q&&!b.dataset.v.toLowerCase().includes(q));$('#blist').querySelectorAll('.grp').forEach(g=>{let n=g.nextElementSibling,any=false;while(n&&!n.classList.contains('grp')){if(!n.hidden)any=true;n=n.nextElementSibling}g.hidden=!any})})}
  const ph=$('#f_photo');if(ph)ph.addEventListener('change',()=>readImg(ph.files[0],u=>{delete errs.photo;checkPhoto(u)}));
  if(STEPS[step]==='basics'||STEPS[step]==='photo')loadAI().catch(()=>{});   // fetch the dog/cat detector early
  const dc=$('#f_docs');if(dc)dc.addEventListener('change',()=>{MEM.docs.push(...[...dc.files].map(f=>({name:f.name,file:f})));if(!S.records)S.records='yes';render(false)});
  Q.querySelectorAll('.drop').forEach(d=>{['dragover','dragenter'].forEach(e=>d.addEventListener(e,()=>d.classList.add('over')));['dragleave','drop'].forEach(e=>d.addEventListener(e,()=>d.classList.remove('over')))});
  // Check each field when the person leaves it; show the message right under that field
  Q.querySelectorAll('[data-k]').forEach(el=>el.addEventListener('blur',()=>{const k=el.dataset.k;if(!String(S[k]||'').trim())return;const e=validate(STEPS[step]);if(!e[k])return;errs[k]=e[k];el.classList.add('err');const f=el.closest('.fld');if(!f)return;let m=f.querySelector('.errm');if(!m){const h=f.querySelector('.hint');m=document.createElement('span');m.className='errm';h?h.replaceWith(m):f.appendChild(m)}m.textContent=e[k]}));
  Q.querySelectorAll('[data-k]').forEach(el=>el.addEventListener('input',()=>{const f=el.closest('.fld');const m=f&&f.querySelector('.errm');if(m&&!errs[el.dataset.k])m.remove()}));
  // Keyboard "Next" moves to the next field; on the last field it continues to the next step
  const fields=[...Q.querySelectorAll('input.inp:not([type=file]),select.inp')].filter(x=>!x.disabled);
  fields.forEach((f,i)=>{f.setAttribute('enterkeyhint',i<fields.length-1?'next':'go');f.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const n=fields[i+1];if(n){n.focus();if(n.tagName==='SELECT'&&n.showPicker){try{n.showPicker()}catch(_){}}}else next()}})});
}
function refreshNext(){const id=STEPS[step];if(id==='health')$('#wzNext').textContent=hasInput(id)?'Continue':'Skip for now'}
function readImg(file,cb){if(!file)return;const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas'),s=Math.min(1,640/Math.max(img.width,img.height));c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.85))};img.src=r.result};r.readAsDataURL(file)}
/* ---------- AI photo check: is there really a dog / cat in the photo? Runs in the browser (COCO-SSD). ----------
   If the detector can't load (slow or blocked network), the photo is accepted and marked "not checked". */
const AI_JS=['https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js','https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js'];
let aiP=null;
function loadAI(){if(aiP)return aiP;
  const add=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.async=true;s.crossOrigin='anonymous';s.onload=res;s.onerror=()=>rej(new Error('load '+src));document.head.appendChild(s)});
  aiP=(window.cocoSsd?Promise.resolve():add(AI_JS[0]).then(()=>add(AI_JS[1]))).then(()=>window.cocoSsd.load({base:'lite_mobilenet_v2'}));
  aiP.catch(()=>{aiP=null});return aiP}
const timeout=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),ms))]);
const aiClassFor=()=>COCO_FOR[S.breed]||COCO_FOR[otherGroup(S.breed)]||'';
async function checkPhoto(url){const mine=url;MEM.photo=url;
  if(isOther()&&!aiClassFor()){MEM.pcheck='manual';S.photoCheck='manual';flash='';save();render(false);return} // our AI can't recognise this kind of pet; the team checks it
  MEM.pcheck='scanning';S.photoCheck='';flash='';render(false);
  try{const model=await timeout(loadAI(),25000);const img=new Image();img.src=url;await img.decode();
    const preds=await model.detect(img,10,0.25);if(MEM.photo!==mine)return;
    const best=c=>Math.max(0,...preds.filter(p=>p.class===c).map(p=>p.score));
    if(isOther()){const want=aiClassFor();if(best(want)>=0.35){MEM.pcheck='ok';S.photoCheck='ok'}else MEM.pcheck='none'}
    else{const want=sp(),other=want==='dog'?'cat':'dog';
    if(best(want)>=0.4){MEM.pcheck='ok';S.photoCheck='ok'}else if(best(other)>=0.5)MEM.pcheck='other';else MEM.pcheck='none'}}
  catch(e){if(MEM.photo!==mine)return;MEM.pcheck='error';S.photoCheck='unchecked'}
  save();if(STEPS[step]==='photo'&&view==='steps')render(false)}
function next(){const id=STEPS[step];errs=validate(id);if(Object.keys(errs).length){render(false);const f=Q.querySelector('.err,.errm');f&&f.scrollIntoView({block:'center',behavior:'smooth'});return}
  (window.ipiTrack||function(){})('id_step_completed',{step:id,step_number:step+1,species:S.species});
  if(id==='review'){createID();return}step++;render();$('#wzPane').scrollTop=0}
$('#wzNext').onclick=next;
const goBack=()=>{if(step>0){step--;errs={};render();$('#wzPane').scrollTop=0}};
$('#wzBack').onclick=goBack;
// Phone back button: one step back inside the form, or close the form, instead of leaving the site
addEventListener('popstate',()=>{if(wiz.hidden)return;const sm=document.getElementById('siteMenu');if((sm&&!sm.hidden)||Date.now()-(window.__ipiMenuBusy||0)<800)return;
  if(view==='steps'&&step>0){goBack();try{history.pushState({ipiWiz:1},'')}catch(e){}}else close()});{const bt=$('#wzBackTop');if(bt)bt.onclick=goBack}

/* ================= RESULT ================= */
let orderStep='', insStep='', order={prod:'kit',size:'M',pay:'online'}, ins={plan:'popular',ill:'',pre:'',vacc:'',agree:false};
let busy=false;
async function createID(){
  if(busy)return;busy=true;const nb=$('#wzNext');nb.disabled=true;nb.textContent='Creating ID…';
  S.createdAt=S.createdAt||new Date().toISOString();
  S.src=srcSummary();
  S.pubAddr='locality';S.pubAllergy=S.pubVet;if(S.pubArea===false){S.pubAddr='hidden'}
  const keys=[...new Set([...Object.values(savedKeys()),S.petKey].filter(Boolean))];
  const fd=new FormData();fd.append('data',JSON.stringify({...S,password:loggedOwner()?'':(MEM.pw||''),keys}));
  if(MEM.photo)fd.append('photo',dataURLtoBlob(MEM.photo),'photo.jpg');
  MEM.docs.forEach(d=>d.file&&fd.append('docs[]',d.file,d.name));
  try{const j=await api('pet.php',fd);S.idNo=j.id_no;S.petKey=j.pet_key||'';S.saved=true;S.until=j.active_until||'';S.acct=j.account||'';(window.ipiTrack||function(){})('id_creation_completed',{method:'id_form',species:S.species,account:j.account||''});rememberKey(j.id_no,j.pet_key);MEM.pw='';MEM.pwMode='';if(j.logged_in)await refreshMe();finish()}
  catch(e){
    if(e.offline||e.code==='not_installed'){S.idNo=idNumber(S);S.saved=false;finish();toast('We couldn\'t reach our server, so this ID is only on this device. Please try again in a few minutes.');}
    else if(e.fields){errs=e.fields;if(e.fields.password&&(e.code==='login_required'||/already has an account|Wrong password/i.test(e.fields.password))){MEM.pwMode='login';if(e.status===422)MEM.pw=''}
      const where={species:'name',name:'name',breed:'breed',gender:'basics',photo:'photo',oName:'owner',oMobile:'owner',oEmail:'owner',oPin:'owner',password:'owner',cTerms:'review'};const f=Object.keys(e.fields)[0];step=STEPS.indexOf(where[f]||'review');render();toast(e.error)}
    else{toast(e.error||'Something went wrong. Please try again.')}
  }finally{busy=false;const b=$('#wzNext');if(b)b.disabled=false}}
function finish(){save();view='result';render();confetti()}
function reminders(){const out=[],add=(d,m)=>{const x=new Date(d);x.setMonth(x.getMonth()+m);return x},now=new Date();
  const nm=S.name;
  if(isOther()){if(S.rabies)out.push(['💉','Vaccine booster',add(S.rabies,12)])}
  else if(S.rabies)out.push(['💉',`Anti-rabies booster`,add(S.rabies,12)]);else out.push(['💉','Add anti-rabies date',null]);
  if(S.core&&!isOther())out.push(['🛡️',sp()==='dog'?'DHPPi booster':'FVRCP booster',add(S.core,12)]);
  if(S.deworm)out.push(['🪱','Deworming',add(S.deworm,3)]);else if(!isOther())out.push(['🪱','Deworming check',add(now,0)]);
  out.push(['🩺','Annual health check',add(S.createdAt||now,12)]);
  if(S.lic==='yes')out.push(['📄','Municipal licence renewal',add(S.createdAt||now,12)]);
  return out.map(([i,t,d])=>{const due=d?Math.round((d-now)/864e5):null;return `<div class="rm"><i>${i}</i><div><b>${t}</b><span>${d?fmt(d.toISOString().slice(0,10)):'We\'ll ask your vet'}${S.cWa?' · WhatsApp reminder from '+(S.clinic||'your clinic'):''}</span></div>${due===null?'<span class="st due">Missing</span>':due<0?'<span class="st due">Overdue</span>':due<30?`<span class="st due">In ${due} days</span>`:'<span class="st ok">Scheduled</span>'}</div>`}).join('')}
const SIZES=[['S','20–30 cm'],['M','30–40 cm'],['L','40–50 cm'],['XL','50–60 cm']];
const KIT_PRICE=1000;
const KITS={kit:{name:'Safety kit',price:1000,cod:false},gps:{name:'Safety kit + 4G GPS',price:4500,cod:false}}; // cod:false = online payment only (no cash on delivery on the site)
const KP=()=>KITS[order.prod]||KITS.kit;
const kitItem=()=>({item_id:order.prod in KITS?order.prod:'kit',item_name:KP().name,item_category:'Safety kit',price:KP().price,quantity:1});
const inr=v=>'₹'+v.toLocaleString('en-IN');
function kitArt(nm){nm=esc(String(nm||'').slice(0,9).toUpperCase());const qr=(x,y,s)=>{let r='';const m=qrMatrix('tag'+nm+x,9);m.forEach((row,j)=>row.forEach((v,i)=>{if(v)r+=`<rect x="${x+i*s}" y="${y+j*s}" width="${s}" height="${s}"/>`}));return `<g fill="#0D1B3E">${r}</g>`};
return `<svg viewBox="0 0 520 330" role="img" aria-label="Safety kit: reflective collar, two QR ID tags, PVC ID card and one-press water bottle with a built-in drinking cup">
<defs><linearGradient id="kS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBFCFE"/><stop offset=".55" stop-color="#CDD4E0"/><stop offset="1" stop-color="#97A2B4"/></linearGradient>
<linearGradient id="kC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2B5BFF"/><stop offset="1" stop-color="#0D1B3E"/></linearGradient>
<linearGradient id="kB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D3DEFB"/><stop offset=".45" stop-color="#F8FAFF"/><stop offset="1" stop-color="#BFCDF3"/></linearGradient></defs>
<ellipse cx="260" cy="318" rx="230" ry="10" fill="#0D1B3E" opacity=".08"/>
<ellipse cx="165" cy="112" rx="128" ry="60" fill="none" stroke="#0D1B3E" stroke-width="30"/>
<ellipse cx="165" cy="112" rx="128" ry="60" fill="none" stroke="#EEF2FA" stroke-width="5" stroke-dasharray="16 10"/>
<g transform="translate(24 96)"><rect width="36" height="34" rx="7" fill="url(#kS)" stroke="#7E8AA0" stroke-width="3"/><rect x="15" y="-4" width="6" height="42" rx="3" fill="#7E8AA0"/></g>
<circle cx="165" cy="184" r="12" fill="none" stroke="#97A2B4" stroke-width="6"/>
<g transform="translate(150 192) rotate(-9)"><circle cx="0" cy="50" r="44" fill="url(#kS)" stroke="#7E8AA0" stroke-width="2.5"/><circle cx="0" cy="10" r="5" fill="#fff" stroke="#7E8AA0" stroke-width="2"/><rect x="-21" y="24" width="42" height="42" rx="6" fill="#fff"/>${qr(-18,27,4)}<text x="0" y="83" text-anchor="middle" font-family="Plus Jakarta Sans,Arial,sans-serif" font-size="10" font-weight="800" fill="#0D1B3E">${nm}</text></g>
<g transform="translate(212 236) rotate(16)"><circle cx="-38" cy="-10" r="13" fill="url(#kS)"/><circle cx="-38" cy="10" r="13" fill="url(#kS)"/><circle cx="38" cy="-10" r="13" fill="url(#kS)"/><circle cx="38" cy="10" r="13" fill="url(#kS)"/><rect x="-40" y="-13" width="80" height="26" rx="6" fill="url(#kS)"/><text x="0" y="5" text-anchor="middle" font-family="Plus Jakarta Sans,Arial,sans-serif" font-size="12" font-weight="800" fill="#0D1B3E">${nm}</text></g>
<g transform="translate(312 18) rotate(6)"><rect width="168" height="106" rx="13" fill="url(#kC)"/><rect x="0" y="100" width="168" height="6" fill="#FF7A2F"/><rect x="12" y="26" width="38" height="48" rx="7" fill="#FFC9A3"/><text x="60" y="40" font-family="Plus Jakarta Sans,Arial,sans-serif" font-size="15" font-weight="800" fill="#fff">${nm}</text><rect x="60" y="50" width="56" height="5" rx="2.5" fill="#fff" opacity=".6"/><rect x="60" y="61" width="42" height="5" rx="2.5" fill="#fff" opacity=".6"/><rect x="128" y="62" width="30" height="30" rx="4" fill="#fff"/>${qr(130,64,3)}<text x="12" y="16" font-family="Plus Jakarta Sans,Arial,sans-serif" font-size="8" font-weight="800" fill="#fff" opacity=".85">IndiaPetInsurance.com</text></g>
<g transform="translate(398 166) scale(.88)">
<path d="M-8 6 h88 a6 6 0 0 1 6 6 v6 a20 20 0 0 1 -20 20 h-60 a20 20 0 0 1 -20 -20 v-6 a6 6 0 0 1 6 -6z" fill="#FF7A2F"/>
<path d="M0 16 h72 v2 a14 14 0 0 1 -14 14 h-44 a14 14 0 0 1 -14 -14z" fill="#7FB2FF"/>
<ellipse cx="36" cy="18" rx="30" ry="3" fill="#CFE2FF"/>
<rect x="14" y="36" width="44" height="12" rx="4" fill="#E2602A"/>
<rect x="8" y="46" width="56" height="128" rx="22" fill="url(#kB)" stroke="#A9B8DE" stroke-width="2"/>
<path d="M12 92 Q36 84 60 92 V152 a18 18 0 0 1 -18 18 H30 a18 18 0 0 1 -18 -18Z" fill="#2457F5" opacity=".2"/>
<rect x="18" y="58" width="7" height="64" rx="3.5" fill="#fff" opacity=".75"/>
<circle cx="36" cy="74" r="11" fill="#0D1B3E"/><circle cx="36" cy="74" r="7" fill="#FF7A2F"/>
<path d="M36 52 v-6" stroke="#2457F5" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="2 4"/>
<g fill="#7FB2FF"><circle cx="26" cy="8" r="2.4"/><circle cx="46" cy="4" r="2"/><circle cx="36" cy="0" r="1.8"/></g>
<g transform="translate(70 66)"><path d="M0 8 h24" stroke="#0D1B3E" stroke-width="2.5" stroke-linecap="round"/><path d="M0 8 l7 -5 M0 8 l7 5" stroke="#0D1B3E" stroke-width="2.5" stroke-linecap="round"/><text x="28" y="12" font-family="Plus Jakarta Sans,Arial,sans-serif" font-size="11" font-weight="800" fill="#0D1B3E">PRESS</text></g>
</g>
</svg>`}
function kitInfoHTML(nm){return `<ul class="kit-list">${order.prod==='gps'?`
   <li><i>📍</i><span><b>4G GPS tracker</b>Clips on the collar, with its 4G SIM and 1 year of service included. See ${nm}'s live location on your phone, get an alert when ${nm} leaves the safe zone you set around home, and check where ${nm} has been.</span></li>`:''}
   <li><i>🏷️</i><span><b>2 hanging QR ID tags</b>Steel, engraved with ${nm}'s name and ID. One spare.</span></li>
   <li><i>✨</i><span><b>1 premium reflective collar</b>Shines in headlights on night walks.</span></li>
   <li><i>🪪</i><span><b>1 plastic ID card for your wallet</b>Carry ${nm}'s ID everywhere. Anyone can scan its QR to see ${nm}'s profile and call you. Vaccination records open only for you.</span></li>
   <li><i>💧</i><span><b>1 one-press travel water bottle</b>Press the button and water fills the built-in cup, so ${nm} can drink anywhere. One hand, no mess.</span></li>
   <li><i>📅</i><span><b>12 months of your account included</b>${nm}'s QR profile, records and reminders stay on for another year (worth ₹299).</span></li></ul>`}
function renderResult(){
  wiz.dataset.step='result';{const bt=$('#wzBackTop');if(bt)bt.hidden=true}
  $('#wzSide').hidden=true;$('#wzFoot').hidden=true;$('#wzBody').style.gridTemplateColumns='1fr';$('#wzBody').style.gridTemplateRows='1fr';
  updateCard();
  if(!order.sizeSet){order.size=S.species==='cat'?'S':(/Shih|Pug|Pomeranian|Chihuahua|Maltese|Yorkshire|Papillon|Pekingese|Toy|Miniature|Lhasa|Bichon/i.test(S.breed)?'S':/Great Dane|Mastiff|Saint Bernard|Newfoundland|Shepherd|Rottweiler|Doberman|Cane Corso|Bully Kutta|Gaddi|Bakharwal|Leonberger|Malamute/i.test(S.breed)?'L':'M')}
  const d={...S};const nm=esc(S.name);const oth=isOther();const ins1=S.entry==='insurance'&&!oth;
  Q.className='wz-q';Q.style.maxWidth='none';Q.style.padding='0';
  const kitBlk=`<div class="blk kitblk" id="b-order">${orderHTML()}</div>`, insBlk=`<div class="blk hl" id="b-insure">${insHTML()}</div>`;
  Q.innerHTML=`<div class="res">
   <div class="res-hero">
     <div><span class="eyebrow" style="color:var(--green)">✓ ID created</span><h2 style="margin-top:10px">Congratulations! ${nm}'s ID is ready.</h2><p class="lede" style="margin-top:12px">${nm} now has a unique ID number, a scan-to-call QR profile and a health record. ${ins1?'Your quote request is just below.':oth?'Share the QR profile with your family, and keep the card handy.':'Now put it on the collar.'}</p>
       <div class="idnum" id="idSlot">${esc(S.idNo)}</div>
       ${S.saved?`<div class="saved"><span class="ok-tag">✓ Saved to your account</span>${S.until?` · Free until ${fmt(S.until)}, then ₹299 for 12 months`:''} · <a href="${profileURL(S.idNo)}" target="_blank" rel="noopener">Open QR profile</a> · <a href="/account/">My account</a></div>${S.acct==='claim_failed'?`<p class="hint">This mobile has IDs made on another phone, so we couldn't set your password here. Write to support@indiapetinsurance.com and we'll set up your account.</p>`:''}`:`<div class="saved">Not saved to an account yet. Check your connection and make the ID again.</div>`}
       <div class="acts">${ins1?`<button class="btn btn-blue" type="button" data-jump="insure">Protect ${nm} now ↓</button>`:''}${oth?'':`<button class="btn btn-saffron kit-cta" type="button" data-jump="order">Order ${nm}'s safety kit · from ₹${KIT_PRICE.toLocaleString('en-IN')}</button>`}</div>
       <div class="dlrow"><button class="dl-link" type="button" id="dlBtn">⬇ Download digital card (PNG)</button></div>
       <p class="hint" id="dlNote" style="margin-top:6px"></p>
     </div>
     <div style="display:grid;gap:10px;justify-items:center"><div class="flipper" id="resFlip" style="max-width:460px"><div class="in"><div class="idc-wrap">${cardFront(d,{photo:MEM.photo,pfx:'r'})}</div><div class="idc-wrap b">${cardBack(d)}</div></div></div><button class="fliphint" type="button" id="resFlipBtn">Flip to see the back</button></div>
   </div>
   ${oth?`<div class="blk"><div class="blk-h"><div><span class="eyebrow">Coming later</span><h3>Insurance and safety kits are for dogs and cats for now</h3></div></div><p class="hint" style="margin:0">${nm}'s ID, QR profile and records work fully. We'll let you know when we add more for ${esc(petWord())}s.</p></div>`:ins1?insBlk+kitBlk:kitBlk+insBlk}
   <div class="blk"><div class="blk-h"><div><span class="eyebrow">Reminders</span><h3>We'll remember ${nm}'s dates</h3></div><span class="hint">Suggested schedule. Your vet can change it.</span></div><div class="rem">${reminders()}</div></div>
   <div class="blk"><div class="blk-h"><div><span class="eyebrow">More for ${nm}</span><h3>Things owners add next</h3></div></div><div class="upsell">
     ${oth?'':`<div class="up"><b>Insurance for vet bills</b><span>Plans from ₹1,999 a year with 100% claim support. Pick the covers you want.</span><button class="btn btn-ghost btn-sm" type="button" data-jump="insure">See plans</button></div>
     <div class="up"><b>Safety kit</b><span>QR tags, reflective collar, wallet ID card and travel bottle. Includes 12 months of your account.</span><button class="btn btn-ghost btn-sm" type="button" data-jump="order">Order the kit</button></div>`}
     <div class="up"><b>Another pet?</b><span>Every family member gets their own ID.</span><button class="btn btn-ghost btn-sm" type="button" id="addAnother">Make another ID</button></div>
   </div></div>
  </div>`;
  bindResult();
  if(goal==='insure'){goal='';setTimeout(()=>jump('insure'),500)}
}
function orderHTML(){const nm=esc(S.name),K=KP(),P=inr(K.price),KN=esc(K.name);if(!K.cod)order.pay='online';
  if(orderStep==='done')return order.paid
    ?`<div class="kit-done"><span class="eyebrow" style="color:var(--green)">✓ Payment received</span><h3>Paid! ${nm}'s ${KN.toLowerCase().replace('4g gps','4G GPS')} is ordered.</h3><div class="done-msg">Order ${esc(order.no)}: ${KN} with ${esc(order.size)} collar for ${nm}. ${P} paid online${order.paymentId?` · Payment ID ${esc(order.paymentId)}`:''}. We'll confirm dispatch on WhatsApp. It's made to order: to cancel, email us within 2 hours, before printing starts.</div></div>`
    :`<div class="kit-done"><span class="eyebrow" style="color:var(--green)">✓ Order placed</span><h3>${nm}'s safety kit is ordered.</h3><div class="done-msg">Order ${esc(order.no)}: ${KN} with ${esc(order.size)} collar for ${nm}. Total ${P} including delivery, payable on delivery. We'll confirm dispatch on WhatsApp. It's made to order: to cancel, email us within 2 hours, before printing starts.</div></div>`;
  if(orderStep==='addr')return `<div class="blk-h"><div><span class="eyebrow saffron">${KN} · delivery</span><h3>Where should we deliver ${nm}'s kit?</h3></div><span class="chip">${esc(order.size)} collar · ${P}</span></div>
   <div class="grid2"><div class="fld"><label for="oa1">Name</label><input class="inp" id="oa1" value="${esc(S.oName)}" autocomplete="name"></div><div class="fld"><label for="oa2">Mobile</label><div class="pfx"><span>+91</span><input class="inp" id="oa2" inputmode="numeric" maxlength="10" value="${esc(S.oMobile)}" autocomplete="tel-national"></div></div></div>
   <div class="fld"><label for="oa3">Address</label><input class="inp" id="oa3" value="${esc([S.oHouse,S.oLocality].filter(Boolean).join(', '))}" autocomplete="street-address"></div>
   <div class="grid3"><div class="fld"><label for="oa4">City</label><input class="inp" id="oa4" value="${esc(S.oCity)}"></div><div class="fld"><label for="oa5">State</label><input class="inp" id="oa5" value="${esc(S.oState)}"></div><div class="fld"><label for="oa6">PIN</label><input class="inp" id="oa6" inputmode="numeric" maxlength="6" value="${esc(S.oPin)}"></div></div>
   <div class="kit-total"><span>${KN} (${esc(order.size)} collar)</span><span>${P}</span><span>Delivery</span><span class="free">Included</span><b id="oTotLbl">${order.pay==='cod'?'Total, pay on delivery':'Total, pay now'}</b><b>${P}</b></div>
   ${K.cod?`<div class="fld"><span class="lb">How would you like to pay?</span><div class="paychoice" role="group" aria-label="Payment method">
     <button type="button" class="choice" data-pay="online" aria-pressed="${order.pay!=='cod'}">Pay online now<small>UPI, cards, netbanking or wallets · secured by Razorpay</small></button>
     <button type="button" class="choice" data-pay="cod" aria-pressed="${order.pay==='cod'}">Cash on delivery<small>Pay cash or UPI to the courier</small></button></div></div>`:`<p class="hint">Pay online with UPI, cards, netbanking or wallets, secured by Razorpay.</p>`}
   <span class="errm" id="oErr"></span>
   <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-ghost" type="button" id="oBack">Back</button><button class="btn btn-saffron" type="button" id="oPlace">${placeLabel()}</button></div><p class="hint">Made to order for ${nm}: it can be cancelled only before printing starts (usually within 2 hours), and personalised items can't be returned for a change of mind. By placing the order you agree to our <a href="/refund-policy/" target="_blank" rel="noopener">Returns &amp; Refund Policy</a>.</p>`;
  return `<div class="kit"><div class="kit-art"><span class="illus-tag">Illustration</span>${kitArt(S.name)}${order.prod==='gps'?'<picture class="kit-gps"><source srcset="/assets/img/gps-tracker.webp" type="image/webp"><img src="/assets/img/gps-tracker.jpg" width="800" height="603" alt="4G GPS tracker on a collar"></picture>':''}<span class="kit-badge">${P}<small>incl. delivery</small></span></div>
   <div class="kit-info"><span class="eyebrow saffron">${nm}'s safety kit</span><h3>${order.prod==='gps'?`Find ${nm} on the map, any time.`:`Everything ${nm} needs to find the way home.`}</h3>
   <div class="kitpick" role="group" aria-label="Choose a kit">${Object.entries(KITS).map(([k,v])=>`<button type="button" class="choice" data-prod="${k}" aria-pressed="${order.prod===k}"><b>${inr(v.price)}</b>${k==='gps'?'Kit + 4G GPS tracker':'Safety kit'}<small>${k==='gps'?'Everything in the ₹1,000 kit, plus live location and safe-zone alerts. SIM for 1 year included':'QR tags, reflective collar, ID card, water bottle'}</small></button>`).join('')}</div>${kitInfoHTML(nm)}
   <div class="fld"><span class="lb">Collar size</span><div class="pills">${SIZES.map(([k,c])=>`<button type="button" class="pill" data-size="${k}" aria-pressed="${order.size===k}">${k} <small style="font-weight:600;opacity:.75">${c}</small></button>`).join('')}</div><span class="hint">Measure around ${nm}'s neck and add two fingers of space.</span></div>
   <div class="kit-buy"><div><b>${P}</b><span>Including delivery · ${K.cod?'Pay online or on delivery':'Pay online'}</span></div><button class="btn btn-saffron kit-cta" type="button" id="oNext">Order the kit →</button></div></div></div>`}
/* ---- Plan details (same facts as /insurance/) ---- */
function insHTML(){const nm=esc(S.name);const I=window.INS;const P=v=>I?I.inr(v||0):'₹'+v;
  if(insStep==='done')return `<div class="blk-h"><div><span class="eyebrow" style="color:var(--green)">✓ Payment received</span><h3>${nm} is on the way to being insured</h3></div></div>
   <div class="done-msg">Request ${esc(ins.no)}: ${esc(ins.planName||'Custom')} plan, ${P(ins.price)}/year paid${ins.paymentId?` · Payment ID ${esc(ins.paymentId)}`:''}.</div>
   <div class="ins-next"><b>Next: a short questionnaire</b><span>We've emailed a link to <b>${esc(ins.email||'')}</b>, and it's also in your account under Insurance. Add ${nm}'s details and 5 photos within 7 days so we can apply for the policy. If the insurer declines, we refund everything you paid.</span>
   <a class="btn btn-blue" href="/account/insurance.php?q=${encodeURIComponent(ins.no||'')}">Fill in the questionnaire now</a></div>`;
  if(insStep==='form'){const pill=(k,opts)=>`<div class="pills" role="radiogroup">${opts.map(v=>`<button type="button" class="pill" data-q="${k}" data-v="${v}" aria-pressed="${ins[k]===v}">${v}</button>`).join('')}</div>`;
    const fe=k=>ins.errs&&ins.errs[k]?`<span class="errm">${esc(ins.errs[k])}</span>`:'';
    const today=new Date().toISOString().slice(0,10);const pn=esc(ins.pet_name!=null?ins.pet_name:S.name||'');
    const block=ins.ill==='Yes'?`The insurer can't cover a pet who is ill or on treatment right now. Please apply once the treatment is over and your vet says ${nm} is well.`:ins.vacc==='No'?`The insurer needs ${nm}'s vaccinations to be up to date. Please vaccinate ${nm} first, then come back to apply.`:'';
    return `<div class="blk-h"><div><span class="eyebrow">Insurance · step 2 of 2</span><h3>A few quick questions</h3></div></div>
   <div class="ins-sum"><span>${esc(ins.planName||'Custom')} plan for ${nm}</span><b id="iPrice">${P(ins.price)}/year</b><button type="button" class="linkbtn" id="iBack">Change plan</button></div>
   <p class="hint">Answer carefully: the insurer checks these against ${nm}'s records, and a wrong answer can mean a claim isn't paid.</p>
   <div class="ins-q6">
    <div class="two"><div class="fld"><label for="iPet">Pet's name on the policy</label><input class="inp" id="iPet" value="${pn}">${fe('pet_name')}</div>
     <div class="fld"><label for="iDob">${nm}'s date of birth</label><input class="inp" id="iDob" type="date" max="${today}" value="${esc(ins.pet_dob!=null?ins.pet_dob:(S.dobMode==='dob'?S.dob:''))}">${fe('pet_dob')||'<span class="hint">An estimate is fine for adopted pets. The price follows the exact age.</span>'}</div></div>
    <div class="fld"><span class="lb">Are ${nm}'s vaccinations up to date (within the last 12 months)?</span>${pill('vacc',['Yes','No'])}${fe('vacc')}</div>
    ${ins.vacc==='Yes'?`<div class="fld"><label for="iVd">Date of the last vaccination</label><input class="inp" id="iVd" type="date" max="${today}" value="${esc(ins.vacc_date!=null?ins.vacc_date:S.rabies||'')}">${fe('vacc_date')||'<span class="hint">Check the vaccination card. Keep it handy: the questionnaire asks for a photo of it.</span>'}</div>`:''}
    <div class="fld"><span class="lb">Is ${nm} ill, injured or on treatment right now?</span>${pill('ill',['No','Yes'])}${fe('ill')}</div>
    <div class="fld"><span class="lb">Any illness, injury or surgery in the last 12 months?</span>${pill('pre',['No','Yes'])}${fe('pre')}<span class="hint">Conditions from before the policy aren't covered. Telling us now avoids claim problems later.</span></div>
    <div class="two"><div class="fld"><label for="iName">Your full name as on PAN</label><input class="inp" id="iName" autocomplete="name" value="${esc(ins.full_name!=null?ins.full_name:S.oName||'')}">${fe('full_name')}</div>
     <div class="fld"><label for="iEmail">Email for the policy</label><input class="inp" id="iEmail" type="email" autocomplete="email" inputmode="email" value="${esc(ins.email!=null?ins.email:S.oEmail||'')}">${fe('email')}</div></div>
    <label class="consent"><input type="checkbox" id="iAgree" ${ins.agree?'checked':''}> <span>These answers are true. I understand the insurer decides whether to accept ${nm}, and I get a full refund if they decline.</span></label>${fe('agree')}
   </div>
   ${block?`<div class="note err-note" role="alert">${block}</div>`:''}
   <span class="errm" id="iErr" role="alert"></span>
   <div class="ins-acts"><button class="btn btn-saffron" type="button" id="iPay" ${block?'disabled':''}>Pay ${P(ins.price)} securely</button></div>
   <p class="hint">Paid securely with Razorpay. After payment we'll send a short questionnaire for ${nm}'s photos and your KYC.</p>`}
  return `<div class="blk-h"><div><span class="eyebrow">Insurance · step 1 of 2</span><h3>Protect ${nm}</h3></div><span class="hint">Prices for ${nm}'s breed and age.</span></div>
   <div id="insB"></div>`}
function jump(k){const el=$('#b-'+k);el&&el.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})}
function bindResult(){
  $('#resFlip').onclick=()=>$('#resFlip').classList.toggle('flipped');$('#resFlipBtn').onclick=()=>$('#resFlip').classList.toggle('flipped');
  Q.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>jump(b.dataset.jump));
  Q.querySelectorAll('[data-toast]').forEach(b=>b.onclick=()=>toast(b.dataset.toast));
  $('#addAnother').onclick=()=>{order={prod:'kit',size:'M',pay:'online'};const keep={oName:S.oName,oMobile:S.oMobile,oEmail:S.oEmail,oHouse:S.oHouse,oLocality:S.oLocality,oCity:S.oCity,oState:S.oState,oPin:S.oPin};S={...blank(),...keep};MEM.photo='';MEM.docs=[];MEM.kycFiles=[];MEM.angles={};orderStep='';insStep='';step=0;view='steps';save();Q.removeAttribute('style');render()};
  setupDownload();bindOrder();bindIns();
}
function placeLabel(){const P=inr(KP().price);if(order.pay==='cod')return `Place order · ${P} on delivery`;return order.pending?`Try payment again · ${P}`:`Pay ${P} securely`}
/* ---- Razorpay Standard Checkout ---- */
function loadCheckout(){return new Promise((res,rej)=>{if(window.Razorpay)return res();const old=document.getElementById('rzp-js');if(old)old.remove();const sc=document.createElement('script');sc.id='rzp-js';sc.src='https://checkout.razorpay.com/v1/checkout.js';sc.async=true;sc.onload=()=>window.Razorpay?res():rej(new Error('no Razorpay'));sc.onerror=()=>rej(new Error('load failed'));document.head.appendChild(sc)})}
function paidDone(no,pid){(window.ipiTrack||function(){})('purchase',{transaction_id:no,value:KP().price,currency:'INR',payment_type:'online',items:[kitItem()]});order.paid=true;order.paymentId=pid||'';order.no=no;order.pending='';orderStep='done';const b=$('#b-order');b.innerHTML=orderHTML();bindOrder();confetti(120);jump('order')}
// Instagram, Facebook and other in-app browsers can't show Razorpay's pop-up, so they use Razorpay's own payment page
const IN_APP=/Instagram|FBAN|FBAV|FB_IAB|FBIOS|Snapchat|Line\/|LinkedInApp|; wv\)/i.test(navigator.userAgent||'');
async function payOnline(no,useRedirect){(window.ipiTrack||function(){})('begin_checkout',{value:KP().price,currency:'INR',items:[kitItem()]});
  const redirect=!!useRedirect||IN_APP;
  const errEl=()=>$('#oErr');
  const err=(t,offerRedirect)=>{const e=errEl();if(!e)return;e.textContent=t;if(offerRedirect){const bt=document.createElement('button');bt.type='button';bt.className='btn btn-blue btn-sm';bt.style.marginTop='10px';bt.style.display='flex';bt.textContent='Pay on Razorpay\'s secure page →';bt.onclick=()=>{e.textContent='';const p=$('#oPlace');if(p){p.disabled=true;p.textContent='Opening Razorpay…'}payOnline(no,true)};e.appendChild(bt)}};
  const reset=lbl=>{const p=$('#oPlace');if(p){p.disabled=false;p.textContent=lbl||placeLabel()}};
  try{await loadCheckout()}catch(e){reset();err('Could not load the payment window. Check your internet and try again'+(KP().cod?', or choose cash on delivery.':'.'));return}
  let o;
  try{o=await api('create-order',{order_no:no})}
  catch(e){if(e.code==='already_paid'){paidDone(no,'');return}reset();err(e.error||'Could not start the payment. Please try again'+(KP().cod?', or choose cash on delivery.':'.'));return}
  let settled=false,openedAt=0;
  const opts={
    key:o.key_id,amount:o.amount,currency:o.currency,order_id:o.order_id,
    name:o.name,description:o.description,image:SITE+'/assets/icon-192.png',
    prefill:o.prefill,notes:{order_no:no},theme:{color:'#2457F5'},
    handler:async r=>{settled=true;const p=$('#oPlace');if(p){p.disabled=true;p.textContent='Confirming payment…'}err('');
      try{const v=await api('verify-payment',{razorpay_order_id:r.razorpay_order_id,razorpay_payment_id:r.razorpay_payment_id,razorpay_signature:r.razorpay_signature});paidDone(v.order_no||no,v.payment_id)}
      catch(e){reset('Payment not confirmed');err((e.error||'We could not confirm this payment.')+` Your order number is ${no}. Write to support@indiapetinsurance.com if money was deducted.`)}},
    modal:{ondismiss:()=>{if(settled)return;reset();
      if(Date.now()-openedAt<3500)err('The payment window closed by itself. This happens in some browsers and apps. Try Razorpay\'s secure page instead'+(KP().cod?', or choose cash on delivery.':'.'),true);
      else err('Payment cancelled. Nothing was charged. You can try again'+(KP().cod?', or switch to cash on delivery.':'.'),true)}}
  };
  if(redirect){opts.callback_url=o.callback_url;opts.redirect=true;save()}
  let rzp;
  try{rzp=new window.Razorpay(opts)}catch(e){console.error('Razorpay init',e);reset();err('The payment window could not start.',true);return}
  rzp.on('payment.failed',r=>{const d=(r&&r.error)||{};console.warn('Razorpay payment.failed',d);err('Payment failed'+(d.description?': '+d.description:'.')+' Try another method in the payment window'+(KP().cod?', or close it and choose cash on delivery.':'.'))});
  openedAt=Date.now();
  try{rzp.open()}catch(e){console.error('Razorpay open',e);reset();err('The payment window could not open.',true)}
  if(redirect){const p=$('#oPlace');if(p)p.textContent='Opening Razorpay…'}}
function bindOrder(){const b=$('#b-order');if(!b)return;
  if(!bindOrder.seen){bindOrder.seen=1;(window.ipiTrack||function(){})('safety_kit_viewed',{item_id:order.prod in KITS?order.prod:'kit',where:'id_form'})}
  b.querySelectorAll('[data-prod]').forEach(x=>x.onclick=()=>{if(order.prod===x.dataset.prod)return;order.prod=x.dataset.prod;order.pending='';if(!KP().cod)order.pay='online';(window.ipiTrack||function(){})('select_item',{item_list_name:'Safety kits',items:[kitItem()]});b.innerHTML=orderHTML();bindOrder();const f=b.querySelector(`[data-prod="${order.prod}"]`);if(f)f.focus({preventScroll:true})});
  b.querySelectorAll('[data-size]').forEach(x=>x.onclick=()=>{order.size=x.dataset.size;order.sizeSet=true;b.innerHTML=orderHTML();bindOrder()});
  b.querySelectorAll('[data-pay]').forEach(x=>x.onclick=()=>{order.pay=x.dataset.pay;b.querySelectorAll('[data-pay]').forEach(y=>y.setAttribute('aria-pressed',y===x));const p=$('#oPlace');if(p)p.textContent=placeLabel();const t=$('#oTotLbl');if(t)t.textContent=order.pay==='cod'?'Total, pay on delivery':'Total, pay now';const e=$('#oErr');if(e)e.textContent=''});
  const n=$('#oNext');if(n)n.onclick=()=>{orderStep='addr';b.innerHTML=orderHTML();bindOrder();jump('order')};
  const bk=$('#oBack');if(bk)bk.onclick=()=>{orderStep='';b.innerHTML=orderHTML();bindOrder()};
  const pl=$('#oPlace');if(pl)pl.onclick=()=>{const m=$('#oa2').value.replace(/\D/g,''),p=$('#oa6').value.replace(/\D/g,''),a=$('#oa3').value,errEl=$('#oErr');
    if(!/^[6-9]\d{9}$/.test(m)){errEl.textContent='Enter a valid 10-digit mobile.';return}if(!/^\d{6}$/.test(p)){errEl.textContent='PIN codes are 6 digits.';return}if(!a.trim()){errEl.textContent='Add a delivery address.';return}
    errEl.textContent='';pl.disabled=true;pl.textContent=order.pay==='cod'?'Placing…':'Opening secure payment…';
    const codDone=no=>{(window.ipiTrack||function(){})('purchase',{transaction_id:no,value:KP().price,currency:'INR',payment_type:'cod',items:[kitItem()]});order.no=no;order.paid=false;order.pending='';orderStep='done';b.innerHTML=orderHTML();bindOrder();confetti(90);jump('order')};
    const fail=e=>{pl.disabled=false;pl.textContent=placeLabel();errEl.textContent=e.error||'Could not place the order. Please try again.'};
    if(!S.saved){if(order.pay==='cod'){codDone('ORD-'+(hash(S.idNo+Date.now())%90000+10000));return}fail({error:(KP().cod?'Online payment needs your ID saved to an account. Choose cash on delivery, or make the ID again when you are online.':'Online payment needs your ID saved to an account. Make the ID again when you are online.')});return}
    if(order.pending){ // an earlier online attempt exists for this order
      if(order.pay==='cod'){api('order.php',{order_no:order.pending,payment:'cod'}).then(j=>j.payment==='paid'?paidDone(j.order_no,''):codDone(j.order_no)).catch(fail);return}
      payOnline(order.pending);return}
    api('order.php',{id_no:S.idNo,product:order.prod in KITS?order.prod:'kit',size:order.size,name:$('#oa1').value,mobile:m,address:a,city:$('#oa4').value,state:$('#oa5').value,pin:p,payment:order.pay==='cod'?'cod':'online'})
      .then(j=>{if(j.payment==='online'){order.pending=j.order_no;payOnline(j.order_no)}else codDone(j.order_no)})
      .catch(fail)}}
function bindIns(){const b=$('#b-insure');if(!b)return;const I=window.INS;const rer=()=>{b.innerHTML=insHTML();bindIns()};
  const box=$('#insB');
  if(box&&I){const lp=I.loadPick();const pet=I.petFromS(S);
    I.mount(box,{pet,locked:true,pick:ins.pick||(lp&&lp.pick),ctaLabel:()=>'Continue with this plan',onChange:st=>{ins.pick=I.availablePick(st.p,st.pick)},
      onCta:x=>{ins.pick=x.pick;ins.plan=x.plan;ins.price=x.price;ins.planName=x.plan==='custom'?'Custom':I.PLANS[x.plan].name;(window.ipiTrack||function(){})('add_to_cart',{value:x.price,currency:'INR',items:[{item_id:'insurance_'+(ins.plan||'custom'),item_name:(ins.planName||'Custom')+' plan',item_category:'Insurance',price:ins.price,quantity:1}]});insStep='form';(window.ipiTrack||function(){})('insurance_quote_started',{plan:ins.plan||'custom',value:ins.price});rer();jump('insure')}})}
  else if(box){box.innerHTML='<p class="hint">Loading plans…</p>';setTimeout(()=>{if(window.INS)rer()},800)}
  const bk=$('#iBack');if(bk)bk.onclick=()=>{insStep='';rer()};
  const keep=()=>{const g=id=>{const el=$('#'+id);return el?el.value.trim():null};const pv=g('iPet'),dv=g('iDob'),vd=g('iVd'),nv=g('iName'),ev=g('iEmail');if(pv!=null)ins.pet_name=pv;if(dv!=null)ins.pet_dob=dv;if(vd!=null)ins.vacc_date=vd;if(nv!=null)ins.full_name=nv;if(ev!=null)ins.email=ev;const ag=$('#iAgree');if(ag)ins.agree=ag.checked};
  b.querySelectorAll('[data-q]').forEach(x=>x.onclick=()=>{keep();ins[x.dataset.q]=x.dataset.v;if(ins.errs)delete ins.errs[x.dataset.q];if(x.dataset.q==='vacc'||x.dataset.q==='ill'){const y=window.scrollY;rer();window.scrollTo(0,y)}else{b.querySelectorAll(`[data-q="${x.dataset.q}"]`).forEach(y=>y.setAttribute('aria-pressed',y===x));const m=x.closest('.fld')&&x.closest('.fld').querySelector('.errm');if(m)m.remove()}});
  const clr=(el,k)=>{if(ins.errs)delete ins.errs[k];const f=el.closest('.fld');const m=f?f.querySelector('.errm'):(el.closest('label')&&el.closest('label').nextElementSibling);if(m&&m.classList.contains('errm'))m.remove()};
  const nmI=$('#iName'),emI=$('#iEmail'),ag=$('#iAgree');
  const KEYS={iPet:'pet_name',iDob:'pet_dob',iVd:'vacc_date',iName:'full_name',iEmail:'email'};
  Object.entries(KEYS).forEach(([id,k])=>{const el=$('#'+id);if(el)el.oninput=()=>{keep();clr(el,k)}});if(ag)ag.onchange=()=>{keep();if(ag.checked)clr(ag,'agree')};
  const pay=$('#iPay');if(!pay)return;
  pay.onclick=async()=>{
    const err=t=>{const e=$('#iErr');if(e)e.textContent=t||''};err('');
    keep();
    const e={};if((ins.pet_name||'').length<2)e.pet_name='Enter your pet\'s name.';if(!/^\d{4}-\d{2}-\d{2}$/.test(ins.pet_dob||'')||new Date(ins.pet_dob)>new Date())e.pet_dob='Enter the date of birth (an estimate is fine).';
    if(!ins.vacc)e.vacc='Please answer this question.';else if(ins.vacc==='Yes'&&(!/^\d{4}-\d{2}-\d{2}$/.test(ins.vacc_date||'')||new Date(ins.vacc_date)>new Date()))e.vacc_date='Enter the date of the last vaccination.';
    if(!ins.ill)e.ill='Please answer this question.';if(!ins.pre)e.pre='Please answer this question.';
    if(ins.full_name.length<3)e.full_name='Enter your full name as on your PAN or Aadhaar.';if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ins.email))e.email='Enter a valid email. We send the policy here.';if(!ins.agree)e.agree='Please confirm the declaration.';
    if(Object.keys(e).length){ins.errs=e;rer();const f=b.querySelector('.errm');f&&f.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});return}
    if(!S.saved||!S.idNo){err('Please finish making the ID first.');return}
    const label=pay.textContent;const reset=()=>{pay.disabled=false;pay.textContent=label};
    pay.disabled=true;pay.textContent='Opening payment…';
    let j;try{j=await api('quote.php',{id_no:S.idNo,pick:ins.pick,pet_name:ins.pet_name,pet_dob:ins.pet_dob,vacc:ins.vacc,vacc_date:ins.vacc_date,ill:ins.ill,pre:ins.pre,full_name:ins.full_name,email:ins.email,agree:true,price:ins.price})}
    catch(x){reset();if(x.code==='price_changed'&&x.price){ins.price=x.price;rer();err(x.error);return}if(x.fields){ins.errs=x.fields;rer()}err(x.error||'Could not start. Please try again.');return}
    ins.no=j.quote_no;ins.orderNo=j.order_no;if(j.price)ins.price=j.price;(window.ipiTrack||function(){})('insurance_quote_completed',{value:ins.price,currency:'INR',plan:ins.plan||'custom'});(window.ipiTrack||function(){})('begin_checkout',{value:ins.price,currency:'INR',items:[{item_id:'insurance_'+(ins.plan||'custom'),item_name:(ins.planName||'Custom')+' plan',item_category:'Insurance',price:ins.price,quantity:1}]});
    try{await loadCheckout()}catch(x){reset();err('Could not load the payment window. Check your internet and try again.');return}
    let o;try{o=await api('create-order',{order_no:j.order_no})}catch(x){if(x.code==='already_paid'){insStep='done';rer();return}reset();err(x.error||'Could not start the payment. Please try again.');return}
    let settled=false;
    const opts={key:o.key_id,amount:o.amount,currency:o.currency,order_id:o.order_id,name:o.name,description:o.description,image:SITE+'/assets/icon-192.png',prefill:{...o.prefill,email:ins.email},notes:{order_no:j.order_no},theme:{color:'#2457F5'},
      handler:async r=>{settled=true;pay.textContent='Confirming payment…';
        try{const v=await api('verify-payment',{razorpay_order_id:r.razorpay_order_id,razorpay_payment_id:r.razorpay_payment_id,razorpay_signature:r.razorpay_signature});ins.paymentId=v.payment_id;(window.ipiTrack||function(){})('purchase',{transaction_id:j.order_no,value:ins.price,currency:'INR',payment_type:'online',items:[{item_id:'insurance_'+(ins.plan||'custom'),item_name:(ins.planName||'Custom')+' plan',item_category:'Insurance',price:ins.price,quantity:1}]});insStep='done';rer();confetti(90);jump('insure')}
        catch(x){reset();err((x.error||'We could not confirm this payment.')+` Your request number is ${j.quote_no}. Write to support@indiapetinsurance.com if money was deducted.`)}},
      modal:{ondismiss:()=>{if(settled)return;reset();err('Payment window closed. Nothing was charged. You can try again.')}}};
    if(IN_APP){opts.callback_url=o.callback_url;opts.redirect=true;save()}
    try{const rzp=new window.Razorpay(opts);rzp.on('payment.failed',r=>{const d=(r&&r.error)||{};err('Payment failed'+(d.description?': '+d.description:'.')+' Try another method in the payment window.')});rzp.open()}
    catch(x){reset();err('The payment window could not open. Please try again.')}
  }}

/* ---- Download card as PNG (front + back) ---- */
let dl=null;
(async()=>{try{dl=window.claude&&window.claude.use?await window.claude.use('downloads'):null}catch(e){dl=null}})();
function setupDownload(){const btn=$('#dlBtn'),note=$('#dlNote');
  btn.onclick=async()=>{
    btn.disabled=true;btn.textContent='Preparing…';
    try{const blob=await renderPNG(),fname=`${(S.name||'pet').replace(/[^\w-]+/g,'_')}_ID_${S.idNo}.png`;
      if(dl){await dl.save({filename:fname,data:blob})}else if(IN_APP){const f=new File([blob],fname,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:`${S.name}'s ID card`})}else{showCardImage(blob);btn.disabled=false;btn.textContent='⬇ Download card';(window.ipiTrack||function(){})('pet_id_downloaded',{method:'in_app_image'});return}}else{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=fname;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}(window.ipiTrack||function(){})('pet_id_downloaded',{method:IN_APP?'share':'file'});note.textContent='Saved. Print it on card stock, or keep it on your phone.';toast('Card saved ✓')}
    catch(e){note.textContent=e&&e.code==='declined'?'Download cancelled.':'Couldn\'t save the file here. Try again, or order a printed card.'}
    btn.disabled=false;btn.textContent='⬇ Download card'}}
/* Instagram / Facebook in-app browsers can't save files: show the card as an image the owner can press and hold */
function showCardImage(blob){const u=URL.createObjectURL(blob);const o=document.createElement('div');o.className='imgsave';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-label','Save your ID card');
  o.innerHTML=`<div class="imgsave-in"><p><b>Press and hold the card, then tap Save image.</b><br>Or open this page in Chrome or Safari to download it.</p><img src="${u}" alt="${esc(S.name)}'s ID card, front and back"><button type="button" class="btn btn-blue">Done</button></div>`;
  document.body.appendChild(o);const close=()=>{o.remove();URL.revokeObjectURL(u)};o.querySelector('button').onclick=close;o.addEventListener('click',e=>{if(e.target===o)close()});o.querySelector('button').focus()}
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src})}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
async function renderPNG(){
  try{await document.fonts.ready}catch(e){}
  const W=1012,H=638,G=40,cv=document.createElement('canvas');cv.width=W;cv.height=H*2+G;const c=cv.getContext('2d');
  c.fillStyle='#FFFFFF';c.fillRect(0,0,cv.width,cv.height);
  const F='"Plus Jakarta Sans", Arial, sans-serif',M='"JetBrains Mono", monospace';
  const bg=(y)=>{c.save();rr(c,0,y,W,H,56);c.clip();const g=c.createRadialGradient(0,y,10,0,y,W*1.3);g.addColorStop(0,'#2B5BFF');g.addColorStop(.45,'#1739B0');g.addColorStop(1,'#0D1B3E');c.fillStyle=g;c.fillRect(0,y,W,H);
    c.strokeStyle='rgba(255,255,255,.05)';c.lineWidth=2;for(let r=40;r<1300;r+=18){c.beginPath();c.arc(W*1.15,y+H*1.2,r,0,Math.PI*2);c.stroke()}
    const sg=c.createLinearGradient(0,0,W,0);sg.addColorStop(0,'#FF7A2F');sg.addColorStop(1,'#FFB37E');c.fillStyle=sg;c.fillRect(0,y+H-22,W,22);c.restore()};
  const lbl=(t,x,y)=>{c.fillStyle='rgba(255,255,255,.65)';c.font=`700 19px ${F}`;c.fillText(t.toUpperCase().split('').join(String.fromCharCode(8202)),x,y)};
  const val=(t,x,y,max,size=31)=>{c.fillStyle='#fff';c.font=`700 ${size}px ${F}`;let s=String(t);while(c.measureText(s).width>max&&s.length>3)s=s.slice(0,-2)+'…';c.fillText(s,x,y)};
  const header=(y)=>{c.fillStyle='#fff';rr(c,56,y+44,60,60,16);c.fill();c.fillStyle='#2457F5';c.font=`800 34px ${F}`;c.fillText('🐾',63,y+88);c.fillStyle='#fff';c.font=`800 33px ${F}`;c.fillText('IndiaPetInsurance.com',132,y+86);
    const k=KIND_LABEL(S).toUpperCase();c.font=`800 22px ${F}`;const kw=c.measureText(k).width+40;c.fillStyle='rgba(255,255,255,.14)';rr(c,W-56-kw,y+52,kw,44,22);c.fill();c.fillStyle='#fff';c.fillText(k,W-56-kw+20,y+82)};
  // FRONT
  bg(0);header(0);
  c.save();rr(c,56,150,272,334,34);c.clip();const pg=c.createLinearGradient(56,150,328,484);pg.addColorStop(0,'#FFE7D3');pg.addColorStop(1,'#FFC9A3');c.fillStyle=pg;c.fillRect(56,150,272,334);
  try{if(MEM.photo){const im=await loadImg(MEM.photo);const s=Math.max(272/im.width,334/im.height);c.drawImage(im,56+(272-im.width*s)/2,150+(334-im.height*s)/2,im.width*s,im.height*s)}else{const svg=portraitSVG(S.species,S.breed,'dl').replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="360" height="333" ');const im=await loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));c.drawImage(im,56-44,150+18,360,333)}}catch(e){}
  c.restore();c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=6;rr(c,56,150,272,334,34);c.stroke();
  const X=374;c.fillStyle='#fff';c.font=`800 74px ${F}`;let n=S.name;while(c.measureText(n).width>W-X-56&&n.length>3)n=n.slice(0,-2)+'…';c.fillText(n,X,222);
  lbl(isOther()?'Type':'Breed',X,268);val((S.breed==='Other'&&S.otherKind)||S.breed,X,304,W-X-56);
  lbl('Sex',X,350);val((S.gender==='m'?'Male':S.gender==='f'?'Female':S.gender==='u'?'Not sure':'—')+(S.neutered==='yes'?(S.gender==='f'?' · Spayed':' · Neutered'):''),X,386,280);
  lbl('Age',X+300,350);val(ageText(S)||'—',X+300,386,280);
  lbl('ID No.',X,432);c.fillStyle='#fff';c.font=`700 31px ${M}`;c.fillText(S.idNo,X,468);
  // badges
  let bx=56;const bd=[['Vaccinated',!!(S.rabies||S.records==='yes')],['Licensed',S.lic==='yes'],['Chip',S.chip==='yes']];if(S.kci==='yes')bd.splice(2,0,['KCI',true]);
  c.font=`800 20px ${F}`;bd.forEach(([t,on])=>{const s=(on?'✓ ':'○ ')+t,w=c.measureText(s).width+36;c.fillStyle=on?'#fff':'rgba(255,255,255,.14)';rr(c,bx,530,w,44,22);c.fill();c.fillStyle=on?'#0E9F58':'#fff';c.fillText(s,bx+18,559);bx+=w+12});
  // QR
  c.fillStyle='#fff';rr(c,W-56-172,H-60-172,172,172,20);c.fill();const m=qrFor(S.idNo),cs=148/m.length;c.fillStyle='#0D1B3E';m.forEach((row,y)=>row.forEach((v,x)=>{if(v)c.fillRect(W-56-172+12+x*cs,H-60-172+12+y*cs,cs+.3,cs+.3)}));
  // BACK
  const y0=H+G;bg(y0);
  c.fillStyle='#fff';c.font=`800 38px ${F}`;c.fillText('If found, please scan the QR',56,y0+90);c.fillText(`or call ${S.oName?S.oName.split(' ')[0]:'my family'}.`,56,y0+136);
  const ph=S.pubPhone&&S.oMobile?`+91 ${S.oMobile.slice(0,5)} ${S.oMobile.slice(5)}`:'Hidden by owner';
  const ad=(S.pubAddr==='exact'?[S.oHouse,S.oLocality,S.oCity]:[S.oLocality,S.oCity]).filter(Boolean).join(', ')||'—';
  const vet=S.pubVet?(S.doctor?'Dr. '+S.doctor.replace(/^dr\.?\s*/i,''):(S.clinic||'—')):'Hidden';
  lbl('Owner phone',56,y0+200);val(ph,56,y0+238,420);lbl('Area',530,y0+200);val(ad,530,y0+238,426);
  lbl('Primary vet',56,y0+296);val(vet,56,y0+334,420);lbl('Clinic',530,y0+296);val(S.pubVet?(S.clinic||'—'):'Hidden',530,y0+334,426);
  lbl('Allergies / notes',56,y0+392);val(S.pubAllergy?(S.conditions||'None declared'):'Hidden',56,y0+430,900);
  c.fillStyle='rgba(255,255,255,.55)';c.font=`500 22px ${M}`;c.fillText((`IPI<${S.idNo.replace(/-/g,'<')}<<${S.name.toUpperCase().replace(/[^A-Z]/g,'<')}`+'<'.repeat(40)).slice(0,52),56,y0+H-52);
  return await new Promise(r=>cv.toBlob(r,'image/png'));
}

/* ---- toast + confetti ---- */
function toast(t){const o=$('.toast');o&&o.remove();const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),3200)}
function confetti(n=160){if(reduce)return;const cv=$('#confetti');cv.hidden=false;const c=cv.getContext('2d');cv.width=innerWidth;cv.height=innerHeight;
  const cols=['#2457F5','#FF7A2F','#0E9F58','#FFC94A','#FFFFFF'];const P=Array.from({length:n},()=>({x:innerWidth/2+(Math.random()-.5)*200,y:innerHeight*.35,vx:(Math.random()-.5)*16,vy:-Math.random()*14-4,r:Math.random()*6+4,c:cols[Math.random()*5|0],a:Math.random()*6,va:(Math.random()-.5)*.4}));let t=0;
  (function f(){c.clearRect(0,0,cv.width,cv.height);P.forEach(p=>{p.vy+=.4;p.x+=p.vx;p.y+=p.vy;p.vx*=.99;p.a+=p.va;c.save();c.translate(p.x,p.y);c.rotate(p.a);c.fillStyle=p.c;c.fillRect(-p.r,-p.r/2,p.r*2,p.r);c.restore()});if(++t<150)requestAnimationFrame(f);else{c.clearRect(0,0,cv.width,cv.height);cv.hidden=true}})()}

/* ================= WALKING PETS (home page only) ================= */
if($('#duo')){
$('#duoSvg').innerHTML=`<g>${dogArt('d')}</g><g transform="translate(318 20) scale(.92)">${catArt('c')}</g>`;
const duo=$('#duo'),flipEl=duo.querySelector('.flip'),lane=$('#lane'),bubble=$('#bubble'),spot=$('#spot'),hero=$('#top');
const legs=[...duo.querySelectorAll('[data-leg]')];
if(reduce)$$('svg').forEach(s=>s.pauseAnimations&&s.pauseAnimations());
const secs=$$('section[data-mark]');
$('#marks').innerHTML=secs.map((s,i)=>`<button class="lmk" type="button" data-i="${i}" aria-label="Go to ${s.dataset.mark}"><span>${s.dataset.mark}</span><i></i></button>`).join('');
const mks=$$('.lmk');mks.forEach(m=>m.onclick=()=>secs[+m.dataset.i].scrollIntoView({behavior:reduce?'auto':'smooth'}));
const NW=560,NH=280,FEET=262/280;let G={};
function layout(){const r=spot.getBoundingClientRect();const lh=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lane'))||96;
  G={sx:r.left,sy:r.top+scrollY,sw:r.width,heroH:hero.offsetHeight,maxS:Math.max(1,document.documentElement.scrollHeight-innerHeight),tops:secs.map(s=>s.getBoundingClientRect().top+scrollY),lh,safe:Math.max(0,lane.offsetHeight-lh)};G.s1=G.heroH*.38;G.s2=G.heroH*.66}
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
let lastX=null,facing=1,phase=0,amp=0,lastSay='',sayLock=0;
// Runs only while something moves (scrolling, legs settling): idle pages cost nothing, which keeps phones smooth.
let running=false,prevS=-1,bubbleW=0;
function kick(){if(!running){running=true;requestAnimationFrame(frame)}}
function frame(){
  if(!wiz.hidden){running=false;return}
  const s=scrollY;if(s===prevS&&amp<.01){running=false;return}const moved=s!==prevS;prevS=s;
  const vw=document.documentElement.clientWidth,vh=innerHeight,lh=G.lh;
  const k0=G.sw/NW,x0=G.sx,y0=G.sy-s,k1=(lh-14)/NH,w1=NW*k1,y1=vh-G.safe-14-NH*k1*FEET,gut=16,xS=gut,xE=Math.max(gut,vw-w1-gut),xD=clamp(x0+G.sw/2-w1/2,gut,xE);
  let x,y,k,t1;
  if(s<=G.s1){const t=ease(clamp(s/G.s1,0,1));x=lerp(x0,xD,t);y=lerp(y0,y1,t);k=lerp(k0,k1,t);t1=t}
  else if(s<=G.s2){const t=ease((s-G.s1)/(G.s2-G.s1));x=lerp(xD,xS,t);y=y1;k=k1;t1=1}
  else{const p=clamp((s-G.s2)/(G.maxS-G.s2),0,1);x=lerp(xS,xE,p);y=y1;k=k1;t1=1}
  lane.style.transform=`translateY(${(1-t1)*105}%)`;
  const dx=lastX===null?0:x-lastX;lastX=x;if(Math.abs(dx)>.4&&t1>.6)facing=dx>0?1:-1;if(t1<.6)facing=1;
  if(!reduce&&t1>.5){phase+=Math.abs(dx)*.11;amp=Math.min(1,amp+Math.abs(dx)*.08)}amp*=.9;
  const ang=Math.sin(phase)*26*amp,bob=-Math.abs(Math.sin(phase))*10*amp;
  legs.forEach(l=>l.setAttribute('transform',`rotate(${l.dataset.leg==='a'?ang:-ang})`));
  duo.style.transform=`translate(${x}px,${y+bob*k}px) scale(${k})`;flipEl.style.transform=`scaleX(${facing})`;duo.style.opacity=1;
  const bw=bubbleW;let bx=facing>0?x+w1+10:x-bw-10;if(bx+bw>vw-gut)bx=x-bw-10;if(bx<gut)bx=x+w1+10;bubble.style.left=bx+'px';
  const span=xE-xS;if(moved)mks.forEach((m,i)=>{const st=G.tops[i]-vh*.55,p=clamp((st-G.s2)/(G.maxS-G.s2),0,1),mx=xS+p*span+w1*.75;m.style.left=mx+'px';m.classList.toggle('on',s>=st);m.classList.toggle('near',mx>x-40&&mx<x+w1+40)});
  if(Date.now()>sayLock){let txt='';if(s>G.s2*.9)for(let i=0;i<secs.length;i++){if(G.tops[i]<=s+vh*.55)txt=secs[i].dataset.say}
    if(txt!==lastSay){lastSay=txt;bubble.textContent=txt;bubble.classList.toggle('show',!!txt);bubble.classList.remove('pop');void bubble.offsetWidth;if(txt)bubble.classList.add('pop');bubbleW=bubble.offsetWidth;prevS=-1}}
  requestAnimationFrame(frame)}
duo.addEventListener('click',()=>{['#sayDog','#sayCat'].forEach(q=>{const e=$(q);e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')});if(scrollY>G.s2*.9){bubble.textContent='Woof! Meow! Make our IDs!';bubble.classList.add('show');lastSay='__';sayLock=Date.now()+1600;bubbleW=bubble.offsetWidth;prevS=-1;kick()}});
window.__ipiKick=()=>{prevS=-1;kick()};
// Pause looping effects that are off screen
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('anim-off',!e.isIntersecting)),{rootMargin:'100px'});
  const watch=()=>$$('.idc,.scan-box,.hot,.marq,.sr-qr,.floaty').forEach(el=>{if(!el.__io){el.__io=1;io.observe(el)}});watch();setTimeout(watch,1500)}
duo.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();duo.click()}});
let lt=0;const relayout=()=>{cancelAnimationFrame(lt);lt=requestAnimationFrame(()=>{layout();prevS=-1;kick()})};
let lastH=0;const ro=new ResizeObserver(()=>{const h=document.body.offsetHeight;if(Math.abs(h-lastH)>40){lastH=h;relayout()}});
layout();kick();addEventListener('scroll',kick,{passive:true});addEventListener('resize',relayout);addEventListener('load',relayout);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(relayout);ro.observe(document.body);
// returning visitor nudge
}
load();if(S.idNo){$$('[data-start]').forEach(b=>{if(b.closest('nav')&&!b.dataset.goal)b.textContent=`${S.name}'s ID`})}
refreshMe();
function hashOpen(){if(location.hash==='#make-id'){S.idNo&&S.saved&&(S={...blank()},save());open('dog');history.replaceState(null,'',location.pathname)}}
hashOpen();addEventListener('hashchange',hashOpen);
// Older browsers without container query units: size ID cards from their width
if(!(window.CSS&&CSS.supports&&CSS.supports('width','1cqw'))&&window.ResizeObserver){const ro=new ResizeObserver(es=>es.forEach(en=>en.target.style.setProperty('--cq',(en.contentRect.width/100)+'px')));const watch=()=>$$('.idc-wrap').forEach(w=>{if(!w.__ro){w.__ro=1;ro.observe(w)}});watch();new MutationObserver(watch).observe(document.body,{childList:true,subtree:true})}
// shared with assets/ins.js (insurance plans)
window.IPI={openWizard:(sp,goal)=>open(sp,goal),closeWizard:()=>{if(!wiz.hidden)close()},wizardOpen:()=>!wiz.hidden,me:()=>ME,breeds:{INDIAN_DOGS,WORLD_DOGS,CATS,POP}};
})();
