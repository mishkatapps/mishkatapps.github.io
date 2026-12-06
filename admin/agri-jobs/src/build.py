# يبني ملفًا واحدًا مكتفيًا بذاته: index.html (البيانات والصور مضمّنة)
import base64, io, json, os, re, sys
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__)); R=os.path.dirname(D)
data=open(os.path.join(D,'data.js'),encoding='utf-8').read()
imgs={}
for p in sorted(set(re.findall(r"img/[\w\-\.]+\.jpg",data))):
    im=Image.open(os.path.join(R,p)).convert('RGB'); im.thumbnail((900,900))
    b=io.BytesIO(); im.save(b,'JPEG',quality=68,optimize=True)
    imgs[p]='data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
html=open(os.path.join(D,'app.html'),encoding='utf-8').read()
app=open(os.path.join(D,'app.js'),encoding='utf-8').read()
html=html.replace('/*DATA*/',data).replace('/*IMGS*/','window.AGRI_IMGS='+json.dumps(imgs)+';').replace('/*APP*/',app)
open(os.path.join(R,'index.html'),'w',encoding='utf-8').write(html)
print('images',len(imgs),'size KB',len(html.encode())//1024)
