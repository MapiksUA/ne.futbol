const vm=require('node:vm'),fs=require('node:fs');
const dom={};
function el(id){if(!dom[id])dom[id]={innerHTML:'',textContent:'',style:{},value:'',disabled:false,classList:{toggle(){},add(){},remove(){}},addEventListener(){},set onclick(fn){this.cb=fn},append(){},remove(){}};return dom[id]}
const context=vm.createContext({
 window:{},document:{getElementById:el,addEventListener(){},documentElement:{style:{setProperty(){}}},body:{classList:{toggle(){}}},querySelectorAll(){return[]},createElement(){return {style:{},append(){},className:'',textContent:'',remove(){}}}},
 localStorage:{getItem(){return null},setItem(){}},sessionStorage:{getItem(){return null},setItem(){},removeItem(){}},
 location:{protocol:'file:',search:''},URLSearchParams,crypto:{randomUUID(){return'fake-id'}},console,Math,Number,Date,Set,JSON,String,Array,Blob,URL,Promise,
 confirm(){return true},alert(){},setTimeout(){},clearTimeout(){},Intl,fetch(){}
});
vm.runInContext(fs.readFileSync(__dirname+'/public/seed.js','utf8'),context);
vm.runInContext(fs.readFileSync(__dirname+'/public/app.js','utf8'),context);
let test=(n,expr)=>{if(!vm.runInContext(expr,context))throw Error('FAIL '+n+' '+expr);console.log('PASS',n)};
test('title',`$('view').innerHTML.includes('ДВА ХАРАКТЕРИ')`);
test('36 clubs Artur',`data.tables.ucl.predictions.artur.length===36`);
test('36 clubs Vova',`data.tables.ucl.predictions.vova.length===36`);
test('first Artur Barcelona',`data.tables.ucl.predictions.artur[0]==='Barcelona'`);
test('first Vova Arsenal',`data.tables.ucl.predictions.vova[0]==='Arsenal'`);
test('all 18 fixtures round 8',`data.fixtures.filter(f=>f.stage==='league'&&f.round==='8').length===18`);
test('initial 0 pts',`stats('artur').total===0&&stats('vova').total===0`);
test('no 0-0 score by default',`data.fixtures.every(f=>f.actual.home===null&&f.actual.away===null)`);
vm.runInContext(`page='ucl';tableMode='comparison';render()`,context);
test('comparison visible 36*2',`($('view').innerHTML.match(/class="compare-entry"/g)||[]).length===72`);
test('36 logos',`($('view').innerHTML.match(/class="teamlogo /g)||[]).length===72`);
vm.runInContext(`page='matches';round=1;render()`,context);
test('eight buttons',`($('view').innerHTML.match(/data-round="[1-8]"/g)||[]).length===8`);
test('round1 empty clearly',`$('view').innerHTML.includes('ПОКИ ЩО ПУСТО')`);
vm.runInContext(`round=8;render()`,context);
test('round8 shows 18 matches',`($('view').innerHTML.match(/class="match-card"/g)||[]).length===18`);
vm.runInContext(`data.tables.epl.actual['Manchester City']=2;`,context);
test('ManCity 4th actual 2nd => -2 Artur',`leaguePoints('epl','artur').pts===-2`);
vm.runInContext(`data.fixtures[0].actual.home=3;data.fixtures[0].actual.away=0;`,context);
test('correct score +3',`pointsForMatch(data.fixtures[0],'artur').pts===3`);
test('outcome +1',`pointsForMatch(data.fixtures[0],'vova').pts===1`);
vm.runInContext(`data.playoff.ties.push({id:'test',teamA:'Barcelona',teamB:'Arsenal',actualWinner:'Barcelona',predictions:{artur:'Barcelona',vova:'Arsenal'}})`,context);
test('two leg bonus',`bonusPoints('artur')===2&&bonusPoints('vova')===0`);
for(const p of ['overview','epl','upl','ucl','matches','playoff','history','settings']){vm.runInContext(`page='${p}';render()`,context);test(p+' page loads',`$('view').innerHTML.length>200`)}
console.log('ALL TESTS PASSED');
