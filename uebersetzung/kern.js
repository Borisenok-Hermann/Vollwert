// Übersetzt Texte im Quellcode: gleiche App, je Sprache eine eigene Datei. Schlüssel = deutscher Text, {0} {1} = eingesetzte Werte
const a=require('acorn');
const ATT=/\b(aria-label|placeholder|title|alt)="([^"]*)"/g;
const hat=s=>/[A-Za-zÄÖÜäöüßµ]{2}/.test(s.replace(/\{\d+\}/g,''));
function lauf(src,T,melde){
  const ast=a.parse(src,{ecmaVersion:'latest'});
  // Knoten je Bereich einsammeln
  const kinder=n=>{const o=[];for(const k in n){const v=n[k];if(k=='type')continue;if(Array.isArray(v))v.forEach(x=>x&&x.type&&o.push([x,k]));else if(v&&v.type)o.push([v,k])}return o};
  function gen(n){ // Quelltext von n mit Ersetzungen
    const e=[];sammle(n,e);e.sort((x,y)=>x[0]-y[0]);let p=n.start,o='';for(const[s,t,r]of e){o+=src.slice(p,s)+r;p=t}return o+src.slice(p,n.end)}
  function sammle(n,e){
    if(n.type=='Literal'){if(typeof n.value=='string'){const r=lit(n.value);if(r!=null)e.push([n.start,n.end,JSON.stringify(r).replace(/<\//g,'<\\/')])}return}
    if(n.type=='TemplateLiteral'){tmpl(n,e);return}
    for(const[k,w]of kinder(n)){if(n.type=='Property'&&w=='key'&&!n.computed)continue;sammle(k,e)}}
  function seg(s,ph){ // s mit {n}; ph: Ersatzquelltext je n
    if(/\n/.test(s.trim())&&s.includes('|')){let d=false;const r=s.split('\n').map(l=>{const f=l.split('|');return f.map((x,i)=>{if(i==0&&f.length>3||!hat(x))return x;const t=T[x.trim()];melde(x.trim(),t!=null);if(t!=null)d=true;return t??x}).join('|')}).join('\n');return d?r:null}
    if(/\w="/.test(s)){let d=false;const r=s.replace(ATT,(g,n,v)=>{const x=seg(v);if(x==null)return g;d=true;return`${n}="${x.replace(/"/g,'&quot;')}"`});return d?r:null}
    const m=s.match(/^([\s\u00a0·,.:;–]*)([^]*?)([\s\u00a0·,:;–]*)$/),k=m[2];
    if(!hat(k))return null;const r=T[k];melde(k,r!=null);return r==null?null:m[1]+r+m[3]}
  function html(s){let aend=false;const r=s.replace(/<[^>]*>|[^<]+/g,t=>{if(t[0]=='<')return t.replace(ATT,(g,n,v)=>{const x=seg(v);if(x==null)return g;aend=true;return`${n}="${x.replace(/"/g,'&quot;')}"`});const x=seg(t);if(x==null)return t;aend=true;return x});return aend?r:null}
  const lit=v=>hat(v)?html(v):null;
  function tmpl(n,e){
    let s='';n.quasis.forEach((q,i)=>{s+=q.value.cooked;if(i<n.expressions.length)s+=`\u0001${i}\u0002`});
    const ex=n.expressions.map(gen);
    // Ausdrücke innerhalb eines Abschnitts neu nummerieren
    const num=(t,f)=>{const l=[];const u=t.replace(/\u0001(\d+)\u0002/g,(_,i)=>{l.push(+i);return`{${l.length-1}}`});const r=f(u);if(r==null)return t;
      return r.replace(/\{p(\d+):([^}]*)\}/g,(_,i,w)=>`\u0003_pl(${ex[l[+i]]},${w.split('|').map(x=>JSON.stringify(x)).join(',')})\u0004`).replace(/\{(\d+)\}/g,(_,i)=>`\u0001${l[+i]}\u0002`)};
    // Tags können Ausdrücke mit > nicht enthalten, da ersetzt
    s=s.replace(/<[^>]*>|[^<]+/g,t=>t[0]=='<'?t.replace(ATT,(g,nn,v)=>`${nn}="${num(v,seg)}"`):num(t,seg));
    const roh=t=>t.replace(/\\/g,'\\\\').replace(/`/g,'\\`').replace(/\$\{/g,'\\${');
    let o='`';for(const t of s.split(/(\u0001\d+\u0002|\u0003[^\u0004]*\u0004)/)){const m=t.match(/^\u0001(\d+)\u0002$/);o+=m?'${'+ex[+m[1]]+'}':t[0]=='\u0003'?'${'+t.slice(1,-1)+'}':roh(t)}
    e.push([n.start,n.end,o+'`'])}
  return gen(ast)}
module.exports={lauf};
