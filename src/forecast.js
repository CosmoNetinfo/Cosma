import {addD,analysis,diff,fmt,today} from './domain.js';

// Previsioni mostrate in Oggi e Calendario. Non modifica i dati registrati.
// Soglie di prodotto, non validazione clinica (FONTI S20).
export const MIN_INTERVALS=3, MAX_SPREAD=9, OVULATION_MIN=10, OVULATION_MAX=16, SPERM_DAYS=5;
const periodDays=s=>Number.isInteger(s.periodLen)&&s.periodLen>=1&&s.periodLen<=15?s.periodLen:5;

// Prossimo inizio: fascia osservata con almeno 3 intervalli, altrimenti stima iniziale.
export function nextPeriod(state,asOf=today()){
 const a=analysis(state,asOf);if(!a.record)return null;
 const pr=a.prediction,n=a.used.length;
 const low=pr?pr.low:addD(a.record.ls,a.cycle),high=pr?pr.high:low;
 return {kind:pr?'range':'initial',intervals:n,length:a.cycle,start:a.record.ls,low,high,end:addD(high,periodDays(state)-1),past:high<asOf};
}
export function initialBasis(next){return next.intervals?`media di ${next.intervals} ${next.intervals===1?'intervallo registrato':'intervalli registrati'}: ${next.length} giorni`:`durata di riferimento delle preferenze: ${next.length} giorni (28 è il valore iniziale, se non l’hai cambiato)`;}

// Periodo fertile stimato dal calendario: fascia ampia, mai un giorno certo.
export function fertileWindow(state,asOf=today()){
 const off=(code,reason)=>({status:'off',code,reason});
 if(state.mode!=='concepimento')return off('mode','Attiva “Conoscere la mia fertilità” per vedere una stima.');
 if(state.method!=='Nessuno')return off('method','Con un metodo contraccettivo registrato non stimiamo il periodo fertile: il calendario non descrive il suo effetto.');
 if(state.ageGroup==='adolescente')return off('age','In adolescenza i cicli possono variare molto: non stimiamo il periodo fertile.');
 const a=analysis(state,asOf);
 if(!a.prediction)return off('data',`Servono almeno 3 intervalli fra 4 inizi registrati. Ora: ${a.used.length}.`);
 if(a.spread>MAX_SPREAD)return off('spread',`I tuoi ultimi cicli differiscono di ${a.spread} giorni: sono troppo variabili per una stima.`);
 const {ls,low,high}=a.prediction;
 if(Object.entries(state.log).some(([d,l])=>d>=ls&&d<=asOf&&l.pregnancy==='Positivo'))return off('pregnancy','Hai registrato un test di gravidanza positivo: la stima è sospesa. Parlane con un professionista sanitario.');
 if(high<asOf)return off('past','La fascia del prossimo inizio è passata. Registra il nuovo inizio per aggiornare la stima.');
 const from=addD(low,-OVULATION_MAX-SPERM_DAYS),start=from<ls?ls:from,end=addD(high,-OVULATION_MIN);
 if(end<start)return off('short','Con cicli così brevi non è possibile una stima.');
 return {status:'ok',start,end,ovulationStart:addD(low,-OVULATION_MAX)<ls?ls:addD(low,-OVULATION_MAX),ovulationEnd:end,past:end<asOf};
}
// Un test LH positivo recente è un segnale: non sposta le date.
export function recentPositiveLH(state,asOf=today()){return [0,1,2].some(n=>state.log[addD(asOf,-n)]?.lh==='Positivo');}

export const FERTILE_WARNING='Stima dal calendario: l’ovulazione può cadere fuori da questi giorni. Cosma non è un contraccettivo: nessun giorno è da considerare sicuro.';
const range=(a,b,year=false)=>a===b?fmt(a,year):fmt(a,year)+' – '+fmt(b,year);
export function fertileHTML(state,{button},asOf=today()){
 const f=fertileWindow(state,asOf),lh=state.mode==='concepimento'&&state.method==='Nessuno'&&recentPositiveLH(state,asOf)?'<p class="lh-signal">Test LH positivo: segnale compatibile con ovulazione nei prossimi giorni.</p>':'';
 const body=f.status==='ok'?`<p class="estimated-date">${range(f.start,f.end)}</p><p class="secondary-text">${f.past?'Il periodo stimato di questo ciclo è passato.':asOf>=f.start?'Oggi rientra nella fascia stimata.':'Inizio stimato tra '+diff(asOf,f.start)+(diff(asOf,f.start)===1?' giorno.':' giorni.')}</p><p class="hint">${FERTILE_WARNING}</p>${button('fertile-method','Come l’ho calcolato?','method-link')}`:`<p class="secondary-text">${f.reason}</p>${f.code==='mode'?button('life-mode','Attiva il periodo fertile','secondary'):button('fertile-method','Come l’ho calcolato?','method-link')}`;
 return `<section class="card fertile-estimate" data-fertile="${f.status==='ok'?'ok':f.code}"><h2>Periodo fertile stimato</h2>${body}${lh}</section>`;
}
