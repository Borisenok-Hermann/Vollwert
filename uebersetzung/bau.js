// Baut alle Sprachfassungen: node bau.js
const fs=require('fs'),{lauf}=require('./kern.js');const W='/home/claude/vollwert/',B='/home/claude/bls/r_waistline-bls/waistline_bls_en.json';
const lies=f=>fs.readFileSync(__dirname+'/'+f,'utf8').trim().split('\n').map(l=>l.split('~'));
const DATEI=['app.js','scan.js','wissen.js','lexikon.js'],src={};DATEI.forEach(f=>src[f]=fs.readFileSync(W+f,'utf8'));
const alle=new Set();DATEI.forEach(f=>lauf(src[f],{},k=>alle.add(k)));
const EN={},RU={},A=[...alle];let schlecht=0;
for(const f of ['w.txt','l.txt','a1.txt','a2.txt','neu.txt'])if(fs.existsSync(__dirname+'/'+f))for(const[p,en,ru]of lies(f)){
  if(en===undefined||ru===undefined){console.log('Zeile kaputt',f,p);schlecht++;continue}
  if(p[0]=='='){EN[p.slice(1)]=en;RU[p.slice(1)]=ru;continue}
  let k=alle.has(p)?[p]:A.filter(x=>x.startsWith(p));
  if(k.length==1&&k[0]!=p&&p.length<14)console.log('KURZ',p,'=>',k[0].slice(0,50));if(k.length==1&&k[0]!=p){EN[p]??=en;RU[p]??=ru}
  if(k.length!==1){const g=new Set(['1 Schale']);console.log(f,k.length?'mehrdeutig':'fehlt',p);EN[p]=en;RU[p]=ru;if(k.length)schlecht++;continue}
  k=k[0];const ph=s=>(s.match(/\{\d+/g)||[]).map(x=>x+'}').sort().join();
  for(const t of[en,ru])if(ph(k)!==ph(t))console.log('Platzhalter',k,'|',t);
  EN[k]=en;RU[k]=ru}
const offen=A.filter(k=>EN[k]==null&&/[ÄÖÜäöüß]|^[A-Z][a-zé]{2,}( |$)|[a-z] [a-z]/.test(k)&&!/^#|^\[|https?:|^data-|^aria|^input|=/.test(k));
const mitSp={en:EN,ru:RU};
const zut=Object.fromEntries(lies('zut.txt').map(([d,e,r])=>[d,{en:e,ru:r}]));
const ger={en:Object.fromEntries(lies('ger_en.txt')),ru:Object.fromEntries(lies('ger_ru.txt'))};
const bls=Object.fromEntries(JSON.parse(fs.readFileSync(B,'utf8')).foodList.map(x=>[x.uniqueId,x.name.replace(/;/g,',')]));
const zl=fs.readFileSync(W+'gerichte.csv','utf8').trim().split('\n').slice(1).map(l=>{const o=[];let f='',q=false;for(const c of l){if(c=='"')q=!q;else if(c==';'&&!q){o.push(f);f=''}else f+=c}o.push(f);return o});
const LAND={Italien:['Italy','Италия'],Serbien:['Serbia','Сербия'],'Türkei':['Turkey','Турция'],USA:['USA','США'],Mexiko:['Mexico','Мексика'],Japan:['Japan','Япония'],Orient:['Middle East','Восток'],Spanien:['Spain','Испания'],Indien:['India','Индия']};
for(const sp of['en','ru']){const T=mitSp[sp];
  for(const f of DATEI){let r=lauf(src[f],T,()=>{});
    r=r.replace(/de\.wikipedia\.org/g,sp+'.wikipedia.org').replace("const SPR = \"de\"","const SPR = \""+sp+"\"").replace("const SPR = 'de'","const SPR = '"+sp+"'");
    if(f=='wissen.js')r=r.replace(/k: (['"])(Iodine|Йод)\1/,"k: 'I'");
    if(sp=='ru'&&f=='wissen.js'){const m=fs.readFileSync(__dirname+'/such_ru.txt','utf8').trim().split(/\s+/).map(x=>x.split('=')).map(([a,b])=>JSON.stringify(a)+':'+JSON.stringify(b.replace(/\+/g,' '))).join(',');r=r.replace('const AUCH = {','const AUCH = {'+m+', ')}
    if(sp=='en'&&f=='app.js')r=r.replace("String(v).replace('.', ',')",'String(v)');
    if(f=='app.js'&&!r.includes('const SPR = "'+sp+'"')&&!r.includes("const SPR = '"+sp+"'"))throw 'SPR';new Function(r);fs.writeFileSync(W+f.replace('.js','.'+sp+'.js'),r)}
  const o=[];const de=fs.readFileSync(W+'lebensmittel.csv','utf8').trim().split('\n').slice(1).map(l=>l.split(';')[0]);
  let fehlt=0;if(sp=='en')for(const c of de){if(bls[c])o.push([c,bls[c]]);else fehlt++}
  for(const r of zl){const c=r[0],cyr=/[А-Яа-яЁё]/.test(r[2]);const n=ger[sp][c]??(sp=='ru'&&cyr?r[2].split(', ')[0]:T[r[1]]??r[1]);
    const teil=x=>{const m=zut[x];if(x&&!m)console.log('Zutat fehlt',x);return m?m[sp]:x};
    if(r[6]&&T[r[6]]==null)console.log('Portion fehlt',r[6]);if(r[4]&&T[r[4]]==null)console.log('Küche fehlt',r[4]);
    const org=LAND[r[2]]?LAND[r[2]][sp=='en'?0:1]:sp=='ru'&&cyr?'':r[2];
    o.push([c,n,T[r[6]]??r[6],r[7]?r[7].split(/,\s*/).map(teil).join(', '):'',r[4]?T[r[4]]??r[4]:'',org])}
  fs.writeFileSync(W+'namen-'+sp+'.csv',o.map(x=>x.join(';')).join('\n')+'\n');console.log(sp,'Namen',o.length,'ohne Name',fehlt)}
console.log('Offen:',offen.length);console.log(offen.join('\n'));process.exitCode=schlecht?1:0;
