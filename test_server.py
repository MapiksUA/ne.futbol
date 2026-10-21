import subprocess, time, urllib.request, urllib.error, json, os, tempfile, socket
from pathlib import Path
r=Path(__file__).parent
s=socket.socket();s.bind(('127.0.0.1',0));port=s.getsockname()[1];s.close()
with tempfile.TemporaryDirectory() as d:
 proc=subprocess.Popen(['node','server.js'],cwd=r,env={**os.environ,'PORT':str(port),'APP_PASSWORD':'testpw','DATA_DIR':d},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True)
 try:
  def get(path,method='GET',payload=None,pw=None):
   u=f'http://127.0.0.1:{port}'+path
   headers={'Content-Type':'application/json'}
   if pw:headers['X-Room-Password']=pw
   req=urllib.request.Request(u,method=method,headers=headers,data=json.dumps(payload).encode() if payload is not None else None)
   try:
    with urllib.request.urlopen(req,timeout=3) as resp:return resp.status,json.load(resp)
   except urllib.error.HTTPError as e:return e.code,json.load(e)
  for _ in range(25):
   try: h=get('/api/health');break
   except Exception:time.sleep(.08)
  status,room=get('/api/state')
  assert status==200 and len(room['state']['tables']['ucl']['predictions']['artur'])==36
  status,j=get('/api/state',method='PUT',payload={'version':room['version'],'state':room['state']})
  assert status==401
  status,j=get('/api/state',method='PUT',payload={'version':room['version'],'state':room['state']},pw='testpw')
  assert status==200 and j['version']==1
  status,j=get('/api/state',method='PUT',payload={'version':room['version'],'state':room['state']},pw='testpw')
  assert status==409
  assert Path(d,'room.json').exists()
  print('PASS server startup, seed, auth, write, version conflicts and persistence')
 finally:proc.terminate();proc.wait(timeout=3)
