#!/usr/bin/env python3
"""cron-retry boş kuyruk kapısı (26 Eki): Postgres v2 boş sonuçta da tek öğe ({success:true}) üretir; cron-retry o
öğeyle send-mail'i message_id'siz çağırıp her gün 400 message_id_invalid alıyordu. Canlı akışa yalnız
"Mesaj var mı?" IF düğümünü ekler ve sorgu → kapı → çağrı diye yeniden bağlar; başka düğüme, kimliğe dokunmaz.

  prova (varsayılan): canlıyı okur, ne yapılacağını yazar.
  --uygula: yedek (akış JSON'u; credential değeri akışta yoktur) → PUT → önceden aktifse yeniden aktive → yapısal ölçüm.
Ölçüm: akış elle tetiklenmez (gerçek kuyruğu koşturur); doğrulama yapısal + sonraki 02:30 UTC çalışma kaydı.
"""
import argparse, datetime, json, os, sys, urllib.request, uuid

WID = "3dUD81SljDJ7sJUi"
Q, G, T = "Queued mesajlar (TR uyum + batch filtreli)", "Mesaj var mı?", "Mail outbound workflow tetikle"
B = os.environ.get("N8N_API_URL", "https://n8n.recla.app").rstrip("/")
K = os.environ.get("N8N_API_KEY", "")
AYAR = ("executionOrder", "saveManualExecutions", "saveExecutionProgress", "saveDataErrorExecution",
        "saveDataSuccessExecution", "executionTimeout", "errorWorkflow", "timezone", "callerPolicy")


def api(yontem, yol, govde=None):
    r = urllib.request.Request(B + yol, data=json.dumps(govde).encode() if govde is not None else None, method=yontem,
                               headers={"X-N8N-API-KEY": K, "accept": "application/json", "content-type": "application/json"})
    with urllib.request.urlopen(r, timeout=60) as y:
        return json.load(y)


def bag(akis, ad):
    return [x["node"] for dal in (akis["connections"].get(ad, {}).get("main") or []) for x in (dal or [])]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--uygula", action="store_true")
    ap.add_argument("--yedek", required=True)
    a = ap.parse_args()
    if not K:
        sys.exit("N8N_API_KEY yok (kasa.sh n8n-api ile koş)")
    print(f"cron-retry boş kuyruk kapısı · kip {'UYGULA' if a.uygula else 'PROVA'} · {datetime.datetime.now():%Y-%m-%d %H:%M}")
    akis = api("GET", f"/api/v1/workflows/{WID}")
    adlar = {n["name"] for n in akis["nodes"]}
    print(f"== {akis['name']} · {WID} · {'AKTİF' if akis.get('active') else 'PASİF'} · sorgu → {bag(akis, Q)}")
    if G in adlar:
        print(f"   kapı zaten var · kapı → {bag(akis, G)}")
        print("BİTTİ")
        return
    if Q not in adlar or T not in adlar or bag(akis, Q) != [T]:
        sys.exit("DUR: beklenen yapı yok (sorgu → çağrı); canlı tanım değişmiş, elle bakılmalı")
    if not a.uygula:
        print(f"   PROVA — eklenecek: '{G}' (IF, {{{{ !!($json.id) }}}}) · sorgu → kapı → çağrı · yanlış dal boş")
        print("BİTTİ")
        return
    os.makedirs(a.yedek, exist_ok=True)
    with open(os.path.join(a.yedek, f"cron-retry-{WID}.json"), "w") as f:
        json.dump(akis, f, ensure_ascii=False, indent=2)
    by = {n["name"]: n for n in akis["nodes"]}
    tx, ty = by[T].get("position", [0, 0])
    by[T]["position"] = [tx + 220, ty]
    akis["nodes"].append({"parameters": {"conditions": {"boolean": [{"value1": "={{ !!($json.id) }}", "value2": True}]}},
                          "id": str(uuid.uuid4()), "name": G, "type": "n8n-nodes-base.if", "typeVersion": 1,
                          "position": [tx, ty]})
    akis["connections"][Q] = {"main": [[{"node": G, "type": "main", "index": 0}]]}
    akis["connections"][G] = {"main": [[{"node": T, "type": "main", "index": 0}], []]}
    govde = {k: akis[k] for k in ("name", "nodes", "connections") if k in akis}
    govde["settings"] = {k: v for k, v in (akis.get("settings") or {}).items() if k in AYAR}
    aktifti = bool(akis.get("active"))
    api("PUT", f"/api/v1/workflows/{WID}", govde)
    if aktifti and not api("GET", f"/api/v1/workflows/{WID}").get("active"):
        api("POST", f"/api/v1/workflows/{WID}/activate")
    son = api("GET", f"/api/v1/workflows/{WID}")
    tamam = bag(son, Q) == [G] and bag(son, G) == [T] and son.get("active") == aktifti
    print(f"   yazıldı · aktif {son.get('active')} · sorgu → {bag(son, Q)} · kapı → {bag(son, G)}")
    print("BİTTİ" if tamam else "DUR: yapı beklendiği gibi değil · geri alma: yedek JSON'u PUT ile geri yükle")
    sys.exit(0 if tamam else 1)


if __name__ == "__main__":
    main()
