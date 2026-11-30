import {analysis,diff,fmt,today,validDate} from './domain.js';

// Stato delle sole mestruazioni: distinto dal conteggio del ciclo intero.
// Legge le date confermate, senza chiudere o spostare registrazioni.
export function homePeriodStatus(state,asOf=today()){
 const latest=state.periods.filter(p=>validDate(p.start)&&p.start<=asOf).slice().sort((a,b)=>a.start.localeCompare(b.start)).at(-1);
 if(!latest)return null;
 const closed=validDate(latest.end)&&latest.end>=latest.start&&latest.end<=asOf;
 return {id:latest.id,start:latest.start,end:closed?latest.end:null,closed,duration:closed?diff(latest.start,latest.end)+1:null};
}
export function closedPeriodHTML(status){
 if(!status?.closed)return '';
 return `<p class="period-finished" data-cycle-status="closed">Mestruazioni terminate il <strong>${fmt(status.end,true)}</strong> · <span class="finished-duration">${status.duration} ${status.duration===1?'giorno registrato':'giorni registrati'}</span></p>`;
}
export function missingPredictionText(state,asOf=today()){
 const a=analysis(state,asOf),n=a.used.length;
 return `${n} ${n===1?'intervallo utilizzabile':'intervalli utilizzabili'}. Per la stima servono almeno 3 intervalli fra 4 inizi registrati, non esclusi.`;
}
