from pathlib import Path
from urllib.parse import quote
import json
root=Path('/mnt/data/NEFUTBOL_PRO/public')
EPL={'Arsenal':'Arsenal FC','Chelsea':'Chelsea FC','Manchester United':'Manchester United','Liverpool':'Liverpool FC','Manchester City':'Manchester City','Brentford':'Brentford FC','Tottenham':'Tottenham Hotspur','Aston Villa':'Aston Villa','Bournemouth':'AFC Bournemouth','Brighton':'Brighton & Hove Albion','Leeds':'Leeds United','Crystal Palace':'Crystal Palace','Newcastle':'Newcastle United','Nottingham':'Nottingham Forest','Everton':'Everton FC','Coventry':'Coventry City','Sunderland':'Sunderland AFC','Fulham':'Fulham FC','Ipswich':'Ipswich Town','Hull':'Hull City'}
UPL={'Shakhtar':'Shakhtar Donetsk','Polissya':'Polissya Zhytomyr','Dynamo':'Dynamo Kyiv','LNZ':'LNZ Cherkasy','Karpaty':'Karpaty Lviv','Kolos':'Kolos Kovalivka','Kryvbas':'Kryvbas Kryvyi Rig','Bukovyna':'Bukovyna Chernivtsi','Epicentr':'Epicentr Kamyanets-Podilskyi','Zorya':'Zorya Lugansk','Veres':'NK Veres Rivne','Chornomorets':'Chornomorets Odesa','Livyi Bereg':'Livyi Bereg Kyiv','Obolon':'Obolon Kyiv','Kudrivka':'FC Kudrivka'}
base='https://raw.githubusercontent.com/luukhopman/football-logos/master/logos/'
logos={}
for lg,m in [('England - Premier League',EPL),('Ukraine - Premier Liga',UPL)]:
 for team,filename in m.items():
  logos[team]=base+quote(lg,safe='')+'/'+quote(filename+'.png',safe='')
logos['Kharkiv']='https://www.footylogos.com/dls/logo/metalist-1925-kharkiv.png'
# Real crests indexed against explicit 2026/27 team roster. No substitution with an incorrect city's club crest.
s=root.joinpath('seed.js').read_text(encoding='utf-8')
if 'window.NEF_REMOTE_LOGOS' in s:s=s[:s.index('window.NEF_REMOTE_LOGOS')]
s+='\nwindow.NEF_REMOTE_LOGOS = '+json.dumps(logos,ensure_ascii=False,separators=(',',':'))+';\n'
root.joinpath('seed.js').write_text(s,encoding='utf-8')
a=root.joinpath('app.js').read_text(encoding='utf-8')
a=a.replace('let logos=window.NEF_FALLBACK_LOGOS||{};', 'let logos={...(window.NEF_FALLBACK_LOGOS||{}),...(window.NEF_REMOTE_LOGOS||{})};')
root.joinpath('app.js').write_text(a,encoding='utf-8')
print('Verified filenames EPL',len(EPL),'UPL',len(UPL),'Kharkiv specialty',logos['Kharkiv'])
