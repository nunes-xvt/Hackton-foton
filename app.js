'use strict';
const $=id=>document.getElementById(id);
const URL_KP='https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json';
const scaleLabels=['Sem tempestade na escala G','G1 · Menor','G2 · Moderada','G3 · Forte','G4 · Severa','G5 · Extrema'];
function normalizeKp(data){
  if(!Array.isArray(data)) throw Error('Formato inesperado');
  return data.map(row=>{
    const time=Array.isArray(row)?row[0]:row.time_tag;
    const raw=Array.isArray(row)?row[1]:(row.Kp??row.kp??row.k_index);
    if(typeof time!=='string'||raw===null||raw===undefined||raw==='')return null;
    const kp=Number(raw); const date=new Date(/(?:Z|[+-]\d\d:?\d\d)$/i.test(time)?time:time.replace(' ','T')+'Z');
    return Number.isFinite(kp)&&kp>=0&&kp<=9&&Number.isFinite(date.getTime())?{kp,date}:null;
  }).filter(Boolean).sort((a,b)=>a.date-b.date);
}
let loading=false;
async function refresh(){
  if(loading)return;loading=true;$('refresh').disabled=true;
  try{
    const response=await fetch(URL_KP,{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('HTTP '+response.status);
    const records=normalizeKp(await response.json()); if(!records.length)throw Error('Sem dados válidos');
    const last=records.at(-1);const stale=Date.now()-last.date.getTime()>6*3600000;
    $('kp').textContent=last.kp.toLocaleString('pt-BR',{maximumFractionDigits:2});
    const level=Math.max(0,Math.min(5,Math.round(last.kp)-4));
    $('status').textContent=(stale?'Medição antiga · ':'')+scaleLabels[level];
    $('status').style.color=stale||level>0?'var(--accent)':'var(--green)';
    $('observed').textContent=stale?'Último dado recebido há mais de 6 horas.':'Último Kp publicado pela NOAA.';
    $('source-time').textContent='Medição: '+last.date.toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+' (Brasília)';
    $('scale').replaceChildren(...Array.from({length:10},(_,i)=>{const e=document.createElement('i');if(i<=Math.round(last.kp))e.className='active';return e;}));
    $('history').replaceChildren(...records.slice(-12).map(r=>{const e=document.createElement('div');e.style.height=Math.max(3,r.kp/9*100)+'%';e.title=r.date.toISOString()+' · Kp '+r.kp;return e;}));
    $('history-note').textContent='Até 12 medições mais recentes · escala Kp de 0 a 9.';
  }catch(error){
    $('kp').textContent='—';$('status').textContent='Dados indisponíveis';$('status').style.color='var(--accent)';$('observed').textContent='Não foi possível consultar a fonte.';$('source-time').textContent='Verifique a conexão e tente atualizar.';$('history').replaceChildren();$('history-note').textContent='Nenhuma medição exibida.';$('scale').replaceChildren();
  }finally{loading=false;$('refresh').disabled=false;}
}
const sectors=[{name:'Energia elétrica',weight:1.1,benefits:[.58,.06,.02,.05]},{name:'Comunicação',weight:.95,benefits:[.16,.55,.02,.04]},{name:'Serviços de saúde',weight:.72,benefits:[.18,.09,.55,.03]},{name:'Abastecimento',weight:.83,benefits:[.15,.08,.03,.53]}];
function calculate(severity,vulnerability,measures){return sectors.map(s=>{const loss=Math.min(95,severity*12*[.75,1,1.25][vulnerability-1]*s.weight);const before=Math.round(100-loss);const mitigation=s.benefits.reduce((sum,b,i)=>sum+(measures[i]?b:0),0);return {name:s.name,before,after:Math.min(100,Math.round(before+loss*mitigation))};});}
function labels(){ $('severity-value').textContent='G'+$('severity').value;$('vulnerability-value').textContent=['Baixa','Média','Alta'][Number($('vulnerability').value)-1]; }
function simulate(){labels();const severity=Number($('severity').value),vulnerability=Number($('vulnerability').value);const measures=['energy','communication','health','supply'].map(id=>$(id).checked);const results=calculate(severity,vulnerability,measures);$('scenario-name').textContent=$('city').value+' · G'+severity;$('gain').textContent='+'+Math.round(results.reduce((s,r)=>s+r.after-r.before,0)/results.length);$('bars').replaceChildren(...results.map(r=>{const box=document.createElement('div');box.className='metric';const name=document.createElement('div');name.className='metric-name';name.textContent=r.name;box.append(name);for(const [kind,value,label] of [['before',r.before,'Sem medidas'],['after',r.after,'Com medidas']]){const row=document.createElement('div');row.className='bar-row';row.setAttribute('aria-label',label+': '+value+' pontos');const track=document.createElement('div');track.className='track';const bar=document.createElement('div');bar.className='bar '+kind;bar.style.width=value+'%';const n=document.createElement('span');n.textContent=value;track.append(bar);row.append(track,n);box.append(row);}return box;}));}
$('scenario').addEventListener('submit',e=>{e.preventDefault();simulate();});['severity','vulnerability'].forEach(id=>$(id).addEventListener('input',labels));$('refresh').addEventListener('click',refresh);simulate();refresh();setInterval(refresh,300000);
