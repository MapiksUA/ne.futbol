'use strict';
// НЕфутбол. Zero-dependency Node.js server; ESPN is an optional independent data source.
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const ROOT=__dirname, PUB=path.join(ROOT,'public');
const DATA_DIR=process.env.DATA_DIR || path.join(ROOT,'data');
const SAVE_PATH=path.join(DATA_DIR,'room.json');
const PORT=Number(process.env.PORT||3000), APP_PASSWORD=process.env.APP_PASSWORD||'';
const USE_ESPN=process.env.DISABLE_ESPN!=='1';
fs.mkdirSync(DATA_DIR,{recursive:true});
let room={version:0,updatedAt:null,state:null, logos:{}};
try{let f=JSON.parse(fs.readFileSync(SAVE_PATH,'utf8'));if(f&&Number.isInteger(f.version))room={...room,...f};}catch(e){if(e.code!=='ENOENT')console.error('Could not read data',e.message)}
if(!room.state){try{room.state=JSON.parse(fs.readFileSync(path.join(PUB,'assets','default.json'),'utf8'));}catch(err){console.error('Could not read default predictions',err.message)}}
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json; charset=utf-8','.ico':'image/x-icon'};
function reply(res,status,data){let str=JSON.stringify(data);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(str),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(str)}
function isAuthorized(req){if(!APP_PASSWORD)return false;let pwd=req.headers['x-room-password'];if(typeof pwd!=='string')return false;let a=crypto.createHash('sha256').update(pwd).digest(), b=crypto.createHash('sha256').update(APP_PASSWORD).digest();return crypto.timingSafeEqual(a,b)}
async function readBody(req){let bufs=[],size=0;for await(const chunk of req){size+=chunk.length;if(size>3e6)throw new Error('Завеликий запит');bufs.push(chunk)}return JSON.parse(Buffer.concat(bufs).toString('utf8'))}
async function persist(){const tmp=SAVE_PATH+'.tmp';await fs.promises.writeFile(tmp,JSON.stringify(room),'utf8');await fs.promises.rename(tmp,SAVE_PATH)}
let inProgress=false;let lastUpdate=null;
const CANON={
 'arsenal':'Arsenal','arsenal fc':'Arsenal','arsenal f c':'Arsenal',
 'manchester city':'Manchester City','manchester city fc':'Manchester City','man city':'Manchester City',
 'manchester united':'Manchester United','manchester united fc':'Manchester United','man united':'Manchester United','man utd':'Manchester United',
 'tottenham hotspur':'Tottenham','tottenham hotspur fc':'Tottenham','tottenham':'Tottenham',
 'chelsea fc':'Chelsea','liverpool fc':'Liverpool','newcastle united':'Newcastle','newcastle united fc':'Newcastle',
 'nottingham forest':'Nottingham','nottingham forest fc':'Nottingham',
 'brighton and hove albion':'Brighton','brighton hove albion':'Brighton',
 'afc bournemouth':'Bournemouth','west ham united':'West Ham',
 'crystal palace fc':'Crystal Palace','ipswich town':'Ipswich','hull city':'Hull','coventry city':'Coventry','leeds united':'Leeds',
 'fulham fc':'Fulham','brentford fc':'Brentford','everton fc':'Everton','sunderland afc':'Sunderland',
 'fc barcelona':'Barcelona','barcelona':'Barcelona','real madrid cf':'Real Madrid',
 'real madrid':'Real Madrid','fc bayern munich':'Bayern Munich','bayern munich':'Bayern Munich','bayern munchen':'Bayern Munich','bayern münchen':'Bayern Munich',
 'paris saint germain':'Paris Saint-Germain','psg':'Paris Saint-Germain','inter milan':'Inter','internazionale':'Inter','internazionale milano':'Inter',
 'atletico de madrid':'Atletico Madrid','atletico madrid':'Atletico Madrid','as roma':'Roma','roma':'Roma',
 'fc porto':'Porto','fc sporting':'Sporting CP','sporting lisbon':'Sporting CP','sporting cp':'Sporting CP',
 'lille osc':'Lille','lille':'Lille','borussia dortmund':'Borussia Dortmund','b dortmund':'Borussia Dortmund',
 'bodo glimt':'Bodo/Glimt','bodo/glimt':'Bodo/Glimt','fk bodo glimt':'Bodo/Glimt',
 'psv eindhoven':'PSV','villarreal cf':'Villarreal','real betis':'Real Betis','real betis balompie':'Real Betis',
 'fenerbahce':'Fenerbahce','galatasaray':'Galatasaray','rc lens':'Lens','club brugge':'Club Brugge','club brugge kv':'Club Brugge',
 'ssc napoli':'Napoli','napoli':'Napoli','vfb stuttgart':'Stuttgart','stuttgart':'Stuttgart','slavia prague':'Slavia Prague','slavia praž':'Slavia Prague',
 'aek athens':'AEK Athens','aek':'AEK Athens','fc slovan bratislava':'Slovan Bratislava',
 'viking fk':'Viking','feyenoord rotterdam':'Feyenoord','rb leipzig':'RB Leipzig','rbl':'RB Leipzig','lask linz':'LASK','sabah fc':'Sabah',
 'shakhtar donetsk':'Shakhtar','fc shakhtar donetsk':'Shakhtar','shakhtar':'Shakhtar',
 'dynamo kyiv':'Dynamo','dinamo kyiv':'Dynamo','metalist 1925 kharkiv':'Kharkiv','metalist 1925':'Kharkiv',
 'polissya zhytomyr':'Polissya','lnz cherkasy':'LNZ','karpaty lviv':'Karpaty','kolos kovalivka':'Kolos',
 'kryvbas kryvyi rih':'Kryvbas','bukovyna chernivtsi':'Bukovyna','epicentr kamianets podilskyi':'Epicentr',
 'zorya luhansk':'Zorya','veres rivne':'Veres','chornomorets odesa':'Chornomorets','livyi bereh':'Livyi Bereg','obolon kyiv':'Obolon','kudrivka':'Kudrivka'
};
function norm(str){return String(str||'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/&/g,' and ').replace(/\b(fc|f c|cf)\b/g,'').replace(/[^a-z0-9\u0400-\u04ff ]+/g,' ').replace(/\s+/g,' ').trim()}
function matchName(n, teams){let x=CANON[norm(n)]||n;let needle=norm(x);return teams.find(t=>norm(t)===needle)||null}
function standingsEntries(o){
 let list=[];
 const recurse=x=>{if(!x||typeof x!=='object')return; if(Array.isArray(x.entries)){list.push(...x.entries);return;} if(Array.isArray(x))return x.forEach(recurse); if(x.standings?.entries) return recurse(x.standings);if(x.children)recurse(x.children)};
 recurse(o.children||o.standings||[]);
 return list;
}
async function externalJson(url){let r=await fetch(url,{headers:{'User-Agent':'NEfutbol/2.0 (personal football predictions)','Accept':'application/json'},signal:AbortSignal.timeout(16000)});if(!r.ok)throw new Error('HTTP '+r.status+' / '+new URL(url).pathname);return r.json()}
const ESPN_CODES={epl:'eng.1',upl:'ukr.1',ucl:'uefa.champions'};
async function updateFromEspn(base){
 const year=Number(String(base.season||'2026/27').slice(0,4));
 let report={provider:'ESPN (не Flashscore)',date:new Date().toISOString(),leagues:{},matches:{added:0,updated:0,unmatched:0},logos:0,errors:[]};
 for(const [lg,code] of Object.entries(ESPN_CODES)){
  try{
   const info=await externalJson(`https://site.api.espn.com/apis/v2/sports/soccer/${code}/standings?season=${year}`);
   const reportedYear=Number(info.season?.year);
   if(Number.isFinite(reportedYear)&&reportedYear!==year)throw new Error(`джерело повернуло сезон ${reportedYear}, потрібен ${year}`);
   const entries=standingsEntries(info);
   if(!entries.length)throw new Error('Турнірна таблиця недоступна');
   const tbl=base.tables[lg],actual={}, unmatched=[];
   for(const [index,e] of entries.entries()){
    const teamName=e.team?.displayName||e.team?.name||e.team?.shortDisplayName||'';
    const team=matchName(teamName,tbl.teams);
    if(!team){unmatched.push(teamName);continue;}
    const s=(e.stats||[]).find(x=>['rank','standing','position'].includes(x.name));
    const pos=Number(s?.value||e.stats?.find(x=>x.name==='rank')?.displayValue||index+1);
    if(Number.isInteger(pos)&&pos>=1&&pos<=tbl.teams.length)actual[team]=pos;
    const logo=e.team?.logos?.[0]?.href||e.team?.logo||null;
    if(logo&&/^https:\/\//.test(logo)){room.logos[team]=logo;report.logos++}
   }
   // partial tables are allowed; never erase unknown ones or make ranks up
   if(!Object.keys(actual).length)throw new Error('Немає збігів клубів із вашим списком');
   const prev=tbl.actual||{};tbl.actual={...prev,...actual};
   report.leagues[lg]={matched:Object.keys(actual).length,total:tbl.teams.length,unmatched:unmatched.slice(0,8)};
  }catch(e){report.errors.push(`${lg.toUpperCase()}: ${e.message}`)}
 }
 // Fixture syncing: update only if exact home/away pair and competition stage match; never assign guessed rounds.
 try{
  const code='uefa.champions';
  const seasons=[`${year}0801-${year}1231`,`${year+1}0101-${year+1}0630`];
  for(const dates of seasons){
   let evs=await externalJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${dates}&limit=1000`);
   for(const ev of evs.events||[]){
    const comp=ev.competitions?.[0];if(!comp)continue;
    const home=comp.competitors?.find(x=>x.homeAway==='home');
    const away=comp.competitors?.find(x=>x.homeAway==='away');
    if(!home||!away)continue;
    const h=matchName(home.team?.displayName||home.team?.name,base.tables.ucl.teams);
    const a=matchName(away.team?.displayName||away.team?.name,base.tables.ucl.teams);
    if(!h||!a){report.matches.unmatched++;continue}
    const weekNum=Number(ev.week?.number||comp.week?.number||ev.week?.displayValue||0);
    const isLeague=weekNum>=1&&weekNum<=8;
    if(!isLeague){report.matches.unmatched++;continue} // do not guess a stage or round
    const stage='league';
    let f=base.fixtures.find(x=>x.home===h&&x.away===a&&x.stage===stage&&(!isLeague || Number(x.round)===weekNum)&&(!x.date||String(x.date).slice(0,10)===String(ev.date).slice(0,10)))||null;
    if(!f){
      f={id:'espn-'+String(ev.id).replace(/[^0-9]/g,''),stage,round:isLeague?String(weekNum):'ПО',home:h,away:a,date:ev.date||'',predictions:{artur:'',vova:''},actual:{home:null,away:null},source:'ESPN'};
      if(!base.fixtures.some(x=>x.id===f.id)){base.fixtures.push(f);report.matches.added++}
    }
    f.date=ev.date||f.date||'';
    const finished=comp.status?.type?.completed===true || ev.status?.type?.completed===true;
    if(finished){let hs=Number(home.score?.value??home.score),as=Number(away.score?.value??away.score);if(Number.isInteger(hs)&&Number.isInteger(as)&&hs>=0&&as>=0){f.actual={home:hs,away:as};report.matches.updated++}}
   }
  }
 }catch(e){report.errors.push('Матчі ЛЧ: '+e.message)}
 return report;
}
async function updateLogos(){
 // Best-effort logo discovery from ESPN. Each value is an actual image URL supplied by ESPN.
 let found=0;
 const leagues=['eng.1','eng.2','ukr.1','uefa.champions','esp.1','ita.1','ger.1','fra.1','por.1','tur.1','ned.1','bel.1','nor.1','gre.1','aut.1'];
 const teams=[...new Set(Object.values(room.state.tables).flatMap(t=>t.teams))];
 for(let i=0;i<leagues.length;i+=4){
  await Promise.all(leagues.slice(i,i+4).map(async code=>{
   try{const info=await externalJson(`https://site.api.espn.com/apis/site/v2/sports/soccer/${code}/teams`);
    const list=(info.sports||[]).flatMap(s=>(s.leagues||[]).flatMap(l=>l.teams||[]));
    for(const entry of list){const t=entry.team||entry;const can=matchName(t.displayName||t.name||'',teams); const img=t.logos?.[0]?.href;if(can&&img&&img.startsWith('https://')){if(!room.logos[can])found++;room.logos[can]=img}}
   }catch(e){} }));
 }

 // TheSportsDB public league catalogue: real badges only, no guessed images.
 for(const lg of ['English_Premier_League','English_Championship','Ukrainian_Premier_League','Ukrainian_First_League','UEFA_Champions_League']){
  try{
   const info=await externalJson('https://www.thesportsdb.com/api/v1/json/123/search_all_teams.php?l='+encodeURIComponent(lg));
   for(const item of info.teams||[]){
    const t=matchName(item.strTeam||'', teams),src=item.strBadge||item.strTeamBadge;
    if(t&&src&&/^https:\/\//.test(src)){if(!room.logos[t])found++;room.logos[t]=src}
   }
  }catch(e){}
 }
 return found;
}
let updateQueue=Promise.resolve();
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1');const p=url.pathname;
  if(req.method==='GET'&&p==='/api/health')return reply(res,200,{online:true,auth:!!APP_PASSWORD,provider:'ESPN',lastUpdate});
  if(req.method==='GET'&&p==='/api/state')return reply(res,200,{state:room.state,version:room.version,logos:room.logos,lastUpdate});
  if(req.method==='PUT'&&p==='/api/state'){
   if(!isAuthorized(req))return reply(res,401,{error:'Потрібен пароль редактора'});
   const body=await readBody(req);
   if(!body.state?.tables?.epl || !body.state?.tables?.upl || !body.state?.tables?.ucl || !Array.isArray(body.state.fixtures))return reply(res,400,{error:'Неправильна структура даних'});
   if(body.version!==room.version)return reply(res,409,{error:'Дані на сервері змінилися. Онови сторінку перед збереженням.'});
   room.state=body.state;room.version++;room.updatedAt=new Date().toISOString();await persist();
   return reply(res,200,{version:room.version});
  }
  if(req.method==='POST'&&p==='/api/update'){
   if(!isAuthorized(req))return reply(res,401,{error:'Введи пароль редактора'});
   if(!USE_ESPN)return reply(res,503,{error:'ESPN-джерело вимкнено на цьому сервері'});
   if(inProgress)return reply(res,409,{error:'Оновлення вже виконується'});
   if(!room.state)return reply(res,400,{error:'Спочатку завантажте початкові прогнози на сервер'});
   inProgress=true;
   try{
    let copy=JSON.parse(JSON.stringify(room.state));
    let report=await updateFromEspn(copy);
    let foundLogos=await updateLogos().catch(()=>0);
    report.logos+=foundLogos;
    const changed=Object.keys(report.leagues).length>0||report.matches.updated>0||report.matches.added>0;
    if(changed){room.state=copy;room.version++;room.updatedAt=new Date().toISOString();}
    lastUpdate=report;await persist();
    return reply(res,200,{version:room.version,report,logos:room.logos,state:room.state});
   }finally{inProgress=false}
  }
  if(req.method==='GET' && (p==='/' || p==='/index.html' || p.startsWith('/assets/') || p==='/app.js'||p==='/style.css'||p==='/seed.js')){
    let file=path.resolve(PUB,'.'+(p==='/'?'/index.html':p));
    if(!file.startsWith(PUB+path.sep))return reply(res,403,{error:'Заборонено'});
    try{let stat=await fs.promises.stat(file);if(!stat.isFile())throw Error('not file');let ext=path.extname(file);res.writeHead(200,{'Content-Type':MIME[ext]||'application/octet-stream','Cache-Control':ext==='.html'?'no-cache':'public, max-age=3600','X-Content-Type-Options':'nosniff'});return fs.createReadStream(file).pipe(res)}catch(e){return reply(res,404,{error:'Не знайдено'})}
  }
  return reply(res,404,{error:'Не знайдено'});
 }catch(e){console.error(e);if(!res.headersSent)return reply(res,e instanceof SyntaxError?400:500,{error:e.message||'Помилка сервера'});}
});
server.listen(PORT,'0.0.0.0',()=>console.log(`NEфутбол listening on ${PORT}; data: ${SAVE_PATH}; edit password: ${APP_PASSWORD?'set':'NOT SET'}`));
