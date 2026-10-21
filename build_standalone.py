from pathlib import Path
import re,json,base64,shutil
root=Path(__file__).parent
pub=root/'public'
html=(pub/'index.html').read_text(encoding='utf-8')
css=(pub/'style.css').read_text(encoding='utf-8')
seed=(pub/'seed.js').read_text(encoding='utf-8')
js=(pub/'app.js').read_text(encoding='utf-8')
# Embed uploaded real club crests: portable even without network
for path in (pub/'assets/clubs').glob('*.png'):
 src='/assets/clubs/'+path.name
 dat='data:image/png;base64,'+base64.b64encode(path.read_bytes()).decode('ascii')
 seed=seed.replace(src,dat)
photo='data:image/jpeg;base64,'+base64.b64encode((pub/'assets/hosts.jpg').read_bytes()).decode('ascii')
js=js.replace('./assets/hosts.jpg',photo)
html=html.replace('<link rel="stylesheet" href="./style.css">','<style>'+css+'</style>')
html=html.replace('<script src="./seed.js"></script><script src="./app.js"></script>','<script>'+seed+'</script><script>'+js+'</script>')
assert len(html)>600000
out=Path('/mnt/data/NEFUTBOL_PRO_2026-27.html')
out.write_text(html,encoding='utf-8')
print('standalone',out,'bytes',out.stat().st_size)
