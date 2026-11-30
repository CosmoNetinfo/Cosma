import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,analysis,clone} from '../src/domain.js';
import {homePeriodStatus,closedPeriodHTML,missingPredictionText} from '../src/home-period-status.js';
const sample=()=>({...initial(),periods:[{id:'a',start:'2026-11-07'},{id:'b',start:'2026-12-06',end:'2026-12-13'}]});
test('Caso sintetico: otto giorni registrati, due giorni dopo la fine la Home mostra la chiusura',()=>{
 const s=sample(),v=homePeriodStatus(s,'2026-12-15');assert.equal(v.closed,true);assert.equal(v.duration,8);const html=closedPeriodHTML(v);assert.match(html,/Mestruazioni<br>terminate/);assert.match(html,/13 dic 2026/);assert.match(html,/8 giorni registrati/);assert.doesNotMatch(html,/Giorno del ciclo|ring-label|cycle-ring/);
});
test('Durata chiusa ferma anche dopo settimane; il ciclo intero resta corretto internamente',()=>{
 const s=sample(),before=clone(s);for(const day of ['2026-12-15','2026-12-16','2027-01-04']){assert.equal(homePeriodStatus(s,day).duration,8);assert.equal(homePeriodStatus(s,day).end,'2026-12-13');}assert.equal(analysis(s,'2026-12-15').record.day,10);assert.deepEqual(s,before);
});
test('Una fine non crea intervalli fra inizi: con un solo intervallo nessuna data inventata',()=>{
 const s=sample();assert.equal(analysis(s,'2026-12-15').prediction,null);assert.match(missingPredictionText(s,'2026-12-15'),/1 intervallo utilizzabile/);assert.match(missingPredictionText(s,'2026-12-15'),/4 inizi/);
});
test('Con storico sufficiente la previsione resta dai primi giorni, senza ripartire dalla fine',()=>{
 const s=sample();s.periods.unshift({id:'x',start:'2026-09-08'},{id:'y',start:'2026-10-08'});const p=analysis(s,'2026-12-15').prediction;assert.equal(p.low,'2027-01-04');assert.equal(p.high,'2027-01-05');s.periods.at(-1).end='2026-12-12';assert.deepEqual(analysis(s,'2026-12-15').prediction,p);assert.equal(homePeriodStatus(s,'2026-12-15').duration,7);
});
test('Nuovo inizio riapre lo stato; rimuovere la fine non mantiene un riepilogo chiuso',()=>{
 const s=sample();s.periods.push({id:'c',start:'2027-01-04'});assert.equal(homePeriodStatus(s,'2027-01-04').closed,false);s.periods.pop();delete s.periods.at(-1).end;assert.equal(homePeriodStatus(s,'2026-12-15').closed,false);assert.equal(closedPeriodHTML(homePeriodStatus(s,'2026-12-15')),'');assert.equal(homePeriodStatus(initial(),'2026-12-15'),null);
});
