import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,clone,addD,diff} from '../src/domain.js';
import {nextPeriod,fertileWindow,fertileHTML,recentPositiveLH} from '../src/forecast.js';
import {menstrualDayInfo} from '../src/menstrual-days.js';
import {completeOnboarding,advanceOnboarding} from '../src/onboarding.js';
const make=(starts,extra={})=>({...initial(),mode:'concepimento',periods:starts.map(start=>({id:start,start,end:addD(start,4)<='2026-11-30'?addD(start,4):undefined,exclude:false})),...extra});
const regular=()=>make(['2026-09-01','2026-09-28','2026-10-25','2026-11-21'].map(d=>d));
const ui={button:(a,t)=>`<button data-action="${a}">${t}</button>`};

test('Senza date nessuna previsione; con una data stima iniziale dalle preferenze',()=>{
 assert.equal(nextPeriod(initial(),'2026-11-30'),null);
 const n=nextPeriod(make(['2026-11-21'],{cycleLen:30}),'2026-11-30');
 assert.equal(n.kind,'initial');assert.equal(n.low,'2026-12-21');assert.equal(n.high,n.low);
 assert.equal(fertileWindow(make(['2026-11-21']),'2026-11-30').code,'data');
});
test('Con un intervallo la stima iniziale usa il dato registrato',()=>{
 const n=nextPeriod(make(['2026-10-25','2026-11-21']),'2026-11-30');assert.equal(n.intervals,1);assert.equal(n.low,'2026-12-18');
});
test('Ciclo regolare di 27 giorni: fascia 27 novembre – 8 dicembre',()=>{
 const s=regular(),before=clone(s),f=fertileWindow(s,'2026-11-30');
 assert.equal(f.status,'ok');assert.equal(f.start,'2026-11-27');assert.equal(f.end,'2026-12-08');
 assert.equal(f.ovulationStart,'2026-12-02');assert.equal(f.ovulationEnd,'2026-12-08');
 assert.equal(menstrualDayInfo(s,'2026-11-30','2026-11-30').fertile,true);
 assert.equal(menstrualDayInfo(s,'2026-12-09','2026-11-30').fertile,false);
 assert.equal(menstrualDayInfo(s,'2026-12-18','2026-11-30').pred,true);
 assert.equal(menstrualDayInfo(s,'2026-12-22','2026-11-30').pred,true);
 assert.equal(menstrualDayInfo(s,'2026-12-23','2026-11-30').pred,false);
 assert.deepEqual(s,before);
});
test('Sei intervalli, cambio anno: la fascia usa minimo e massimo',()=>{
 const starts=['2026-08-10'];for(const n of [26,28,27,29,28,30])starts.push(addD(starts.at(-1),n));
 const last=starts.at(-1),f=fertileWindow(make(starts.map(d=>d)),last),n=nextPeriod(make(starts),last);
 assert.equal(diff(last,n.low),26);assert.equal(diff(last,n.high),30);assert.equal(diff(last,f.start),5);assert.equal(diff(last,f.end),20);
});
test('La fascia non precede il primo giorno e sparisce con cicli molto variabili',()=>{
 const short=make(['2026-09-27','2026-10-18','2026-11-08','2026-11-29']);assert.equal(fertileWindow(short,'2026-11-30').start,'2026-11-29');
 const irregular=make(['2026-08-01','2026-08-26','2026-10-01','2026-10-29']);assert.equal(fertileWindow(irregular,'2026-11-01').code,'spread');
});
test('Esclusioni: modalità spenta, contraccettivo, adolescenza, gravidanza, fascia passata',()=>{
 const day='2026-11-30',code=extra=>fertileWindow({...regular(),...extra},day).code;
 assert.equal(code({mode:'ciclo'}),'mode');
 for(const method of ['Pillola','Anello','Cerotto','Spirale','Altro'])assert.equal(code({method}),'method');
 assert.equal(code({ageGroup:'adolescente'}),'age');
 assert.equal(code({log:{'2026-11-29':{pregnancy:'Positivo'}}}),'pregnancy');
 assert.equal(fertileWindow(regular(),'2026-12-19').code,'past');
 assert.equal(menstrualDayInfo({...regular(),method:'Pillola'},'2026-11-30',day).fertile,false);
});
test('Testo con avviso, senza giorno certo né percentuali; LH non sposta le date',()=>{
 const s=regular(),html=fertileHTML(s,ui,'2026-11-30');
 assert.match(html,/non è un contraccettivo/);assert.doesNotMatch(html,/%|confermata|sei al sicuro/i);
 s.log['2026-11-29']={lh:'Positivo'};assert.equal(recentPositiveLH(s,'2026-11-30'),true);
 assert.match(fertileHTML(s,ui,'2026-11-30'),/compatibile con ovulazione/);assert.equal(fertileWindow(s,'2026-11-30').end,'2026-12-08');
});
test('Avvio guidato: il periodo fertile si attiva solo se scelto',()=>{
 const a=advanceOnboarding(2,{},{cycleLen:'',fertility:'on'}).answers;assert.equal(a.fertility,true);
 assert.equal(completeOnboarding(initial(),a).mode,'concepimento');
 assert.equal(completeOnboarding(initial(),advanceOnboarding(2,{},{cycleLen:''}).answers).mode,'ciclo');
});
