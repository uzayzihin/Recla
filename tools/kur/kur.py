from kur_ortak import yaz
from kur_k import kullanici
from kur_y import yatirimci
import re
for ad,html in (("sunum-kullanici.html",kullanici()),("sunum-yatirimci.html",yatirimci())):
    p,n=yaz(html,ad)
    govde=html.split("</style>",1)[1].split("<script>",1)[0]
    kaynak=len(re.findall(r'(?i)kamp\u00fcs|TRW|Real World|Dojo|cheatsheet|puzzle',govde))
    kim=govde.count('class="k"'); i18n=govde.count('data-i18n='); em=govde.count('\u2014')
    print(ad+": "+str(n)+" karakter · ders kimliği "+str(kim)+" · i18n "+str(i18n)+" · kaynak adı sızıntısı "+str(kaynak)+" · em dash "+str(em))
