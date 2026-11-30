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
 return `<section class="cycle-indicator period-finished" data-cycle-status="closed" aria-label="Mestruazioni terminate"><svg class="finished-mark" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="var(--tint)"/><path d="m14 24 7 7 14-15" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><h2>Mestruazioni<br>terminate</h2><p>Fine registrata<br><strong>${fmt(status.end,true)}</strong></p><p class="finished-duration">${status.duration} ${status.duration===1?'giorno registrato':'giorni registrati'}</p></section>`;
}
export function missingPredictionText(state,asOf=today()){
 const a=analysis(state,asOf),n=a.used.length;
 return `${n} ${n===1?'intervallo utilizzabile':'intervalli utilizzabili'}. Per la stima servono almeno 3 intervalli fra 4 inizi registrati, non esclusi.`;
}
