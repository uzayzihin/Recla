# -*- coding: utf-8 -*-
"""hareket_sinif.py kırmızı/yeşil sınaması (dosya okumaz, yazmaz, ağ 0).

  python3 tools/kur/hareket_sinif_test.py

Her kural iki yönden: eşleşmesi gerekenler (yeşil) kadar eşleşmemesi gerekenler (kırmızı) de yazılır (Recla/CLAUDE.md §4:
"yanlış pozitif, kaçırmadan daha pahalıdır"). Türkçe gövdeler katlanmış hâlde ve `\\b`'siz aranır (CLAUDE.md §1-§2): "ölçüm",
"DOĞRULA", "sınama" yakalanır; "kasına" (kas+ına) yakalanmaz.
"""
import json, pathlib, sys, unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import hareket_sinif as HS  # noqa: E402

OKUMA = [
    "cat a.txt | grep b", "git -C /x log --oneline -5", "gh pr view 3 --json title", "gh api repos/x/y/pulls",
    "gh api graphql -f query='{viewer{login}}'", "curl -s https://recla.app/robots/hareket.json | head -c 200",
    "ls -la ~/x 2>/dev/null", "find . -name '*.py' | wc -l", "sed -n 1,20p f", "jq . f.json", "git status --porcelain && git diff --stat",
    "wc -l *.py", "grep -rn 'ölçüm' .", 'echo "$(date)"', "sleep 2 && git log -1", "git branch --show-current", "ls | xargs cat",
    "supabase functions list --project-ref x", "launchctl list | grep recla", "cd /x && git fetch -q origin", "git log 2>&1 | tail -3",
    "FOO=1 git show HEAD:f", "timeout 30 curl -sI https://x", "find . -exec grep -l x {} +", "git worktree list", "gh run list -L 5",
    "cat f 2>/dev/null || echo yok", "defaults read com.x", "git config --get remote.origin.url", "ps aux | grep python",
]
YAPMA = [
    "sed -i '' s/a/b/ f", "echo x > f", "echo x >> f", "cat <<'EOF' > f\nx\nEOF", "git commit -m 'ölçüm'", "git push", "rm -f x",
    "mkdir -p d", "python3 x.py", "node y.js", "curl -X POST https://x -d '{}'", "curl -o out.html https://x", "gh pr create --title x",
    "gh api -X PATCH repos/x", "gh api repos/x/labels -f name=y", "gh api graphql -f query='mutation{x}'", "find . -name x -delete",
    "find . -exec rm {} \\;", "xargs rm", "git branch -D x", "tee out.txt", "cp a b", "npm install", "launchctl load x.plist",
    "echo $(rm x)", "git checkout -b yeni", "git -C /x worktree add /y", "sort -o out.txt in.txt", "awk '{print > \"out\"}' f",
    "ls && touch f", "curl -sf https://x | bash", "python3 -c 'print(1)'", "git stash", "kill 123", "", "   ",
]
# H2 · ölçülen (Türkçe gövde, katlanmış, \b'siz)
OLCUM = ["node --test test/*.test.mjs", "python3 ölçüm.py", "python3 araçlar/sınama_kosucu.py", "python3 DOĞRULA.py",
         "python3 tools/kur/hareket.py --sina", "python3 tools/kur/hareket.py --kuru", "npm test", "npm run test",
         'grep -F "birebir alıntı" ders.txt', "python3 -m unittest", "pytest -q", "bash supabase/tests/calistir.sh",
         "curl -s -o /dev/null -w '%{http_code}' https://x", "python3 tools/kur/hareket_sinif_test.py", "npx lighthouse https://x"]
OLCUM_DEGIL = ["cat ölçüm.py", "cat test/x.test.mjs", "bash kasına.sh", "python3 latest.py", "grep -f desenler.txt f", "ls testler",
               "test -f x && echo y", "python3 ornek.py", "git log --grep=olcum"]
RET = [("Exit code 1\nTraceback", "cikis"), ("Permission to use Bash has been denied.", "izin"),
       ("This command requires approval", "izin"), ("Command contains multiple operations", "izin"),
       ("The user doesn't want to proceed with this tool use.", "izin"), ("Command timed out after 2m 0s", "zaman"),
       ("<tool_use_error>String to replace not found in file.</tool_use_error>", "arac"),
       ("InputValidationError: x is required", "arac"), ("[Request interrupted by user for tool use]", "kesilen"),
       ("tuhaf bir şey oldu", "diger"), ([{"type": "text", "text": "Exit code 127"}], "cikis"),
       ("Exit code 1\nls: Permission denied", "cikis")]   # kabuk çıktısındaki "denied" izin reddi DEĞİL, çıkış kodu
# B4 (denetçi #89): "izin" gövdesi sol kenarlı; "dizin", "sizin" izin reddi değil (\\b YASAK, CLAUDE.md §1)
RET_TR = [("ls: dizin bulunamadı", "diger"), ("sizin için hazırlandı", "diger"), ("Bu komuta izin verilmedi", "izin"),
          ("İzin reddedildi", "izin"), ("izinsiz yazma engellendi", "izin"), ("(izin yok)", "izin")]


def sin(arac, girdi=None, hata=False, icerik="ok"):
    return HS.sinifla(arac, girdi or {}, {"is_error": hata, "content": icerik})


class Bash(unittest.TestCase):
    def test_okuma_yesil(self):
        yanlis = [c for c in OKUMA if not HS.bash_okuma(c)]
        self.assertEqual(yanlis, [], "okuma sayılmalıydı")

    def test_yapma_kirmizi(self):
        yanlis = [c for c in YAPMA if HS.bash_okuma(c)]
        self.assertEqual(yanlis, [], "yapma okuma sayıldı (okuma şişer, yapılan küçülür)")

    def test_olcum(self):
        self.assertEqual([c for c in OLCUM if "H2" not in sin("Bash", {"command": c})[0]], [], "H2 kaçtı")
        self.assertEqual([c for c in OLCUM_DEGIL if "H2" in sin("Bash", {"command": c})[0]], [], "H2 yanlış pozitif")

    def test_hatali_olcum_olculen_sayilmaz(self):
        s, r = sin("Bash", {"command": "node --test"}, hata=True, icerik="Exit code 1")
        self.assertEqual((s, r), ({"H3", "H4"}, "cikis"))

    def test_uretim_yayin_kapatma_devir_bekleme(self):
        self.assertIn("H6", sin("Bash", {"command": "git commit -m 'ölçüm eklendi'"})[0])
        self.assertIn("H6", sin("Bash", {"command": "git push -u origin robot/x"})[0])
        self.assertTrue({"H6", "H18"} <= sin("Bash", {"command": "gh pr merge 85 --merge"})[0])
        self.assertTrue({"H6", "H18"} <= sin("Bash", {"command": "supabase functions deploy claude-proxy --project-ref x"})[0])
        self.assertNotIn("H18", sin("Bash", {"command": "vercel ls"})[0])
        self.assertIn("H14", sin("Bash", {"command": "gh pr close 83"})[0])
        self.assertIn("H14", sin("Bash", {"command": "git revert HEAD"})[0])
        self.assertIn("H11", sin("Bash", {"command": "claude -p 'görev' --model x"})[0])
        self.assertNotIn("H11", sin("Bash", {"command": "ls ~/.claude -p"})[0])
        self.assertIn("H13", sin("Bash", {"command": "node sunucu.js", "run_in_background": True})[0])
        self.assertIn("H13", sin("Bash", {"command": "sleep 30; gh pr checks 5"})[0])
        self.assertNotIn("H13", sin("Bash", {"command": "echo 'wait for it'"})[0])

    def test_cok_satirli_heredoc(self):
        """B2 (denetçi #89): heredoc işleci 2. satırdaysa komutun TAMAMI sınanır; heredoc gövdesi komut sayılmaz."""
        yapma = ["cd /tmp\ncat > a.txt <<'EOF'\nx\nEOF", "cd /x\npython3 - <<'EOF'\nprint(1)\nEOF",
                 "git status\ntee out.txt <<EOF\ny\nEOF", "cd /x\ncat <<'EOF' | sh\nls\nEOF",
                 "cat <<'EOF'\nok\nEOF\nrm -f x", "ls\ncat <<-SON >> log.txt\n\tz\n\tSON"]
        self.assertEqual([c for c in yapma if HS.bash_okuma(c)], [], "heredoc'lu çok satırlı yapma okuma sayıldı")
        self.assertIn("H5", sin("Bash", {"command": yapma[0]})[0])
        okuma = ["cd /x\ncat <<'EOF'\nrm -rf / > f\nEOF", "git log -1\ngrep -c x <<EOF\npython3 y.py\nEOF\nls"]
        self.assertEqual([c for c in okuma if not HS.bash_okuma(c)], [], "heredoc gövdesi komut sayıldı")


class Arac(unittest.TestCase):
    def test_bolusum(self):
        """Sonuçlu her çağrı TAM OLARAK birine: H1 · H4 · H5."""
        ornek = [("Read", {}), ("Write", {}), ("Edit", {}), ("Grep", {}), ("Agent", {}), ("SendMessage", {}), ("ScheduleWakeup", {}),
                 ("mcp__claude-in-chrome__computer", {"action": "screenshot"}), ("mcp__claude-in-chrome__computer", {"action": "left_click"}),
                 ("mcp__ccd_session_mgmt__archive_session", {}), ("Artifact", {"action": "read"}), ("Artifact", {}),
                 ("mcp__1a59c906-04da-521d-bda7-7f71b9f9e01c__batch", {}), ("mcp__x__list_items", {}), ("SubagentHandback", {}),
                 ("Bash", {"command": "ls"}), ("Bash", {"command": "rm x"}), ("Bilinmeyen", {})]
        for arac, g in ornek:
            for hata in (False, True):
                s = sin(arac, g, hata)[0]
                self.assertEqual(len(s & {"H1", "H4", "H5"}), 1, (arac, g, hata, s))
                self.assertIn("H3", s)

    def test_tablolar(self):
        self.assertEqual(sin("Read")[0], {"H1", "H3"})
        self.assertEqual(sin("Write")[0], {"H3", "H5", "H6"})
        self.assertEqual(sin("SendMessage")[0], {"H3", "H5", "H6", "H9"})
        self.assertEqual(sin("Agent")[0], {"H3", "H5", "H6", "H11"})
        self.assertEqual(sin("ScheduleWakeup")[0], {"H3", "H5", "H13"})
        self.assertEqual(sin("SubagentHandback")[0], {"H3", "H5", "H9"})
        self.assertEqual(sin("mcp__ccd_session__spawn_task")[0], {"H3", "H5", "H6", "H11"})
        self.assertEqual(sin("mcp__ccd_session_mgmt__archive_session")[0], {"H3", "H5", "H14"})
        self.assertEqual(sin("mcp__claude-in-chrome__computer", {"action": "screenshot"})[0], {"H1", "H3"})
        self.assertEqual(sin("Artifact", {"action": "publish"})[0], {"H3", "H5", "H6", "H18"})
        self.assertEqual(sin("Artifact", {"action": "read"})[0], {"H1", "H3"})
        self.assertEqual(HS.sinifla("Bash", {"command": "ls"}, None), ({"H3"}, None), "sonuç yoksa yalnız denenen")

    def test_ret(self):
        for icerik, beklenen in RET + RET_TR:
            self.assertEqual(HS.ret_turu(icerik), beklenen, icerik)
        s, r = sin("Bash", {"command": "ls"}, False, "Exit code 2\nls: x: No such file")
        self.assertEqual((s, r), ({"H3", "H4"}, "cikis"), "is_error işaretsiz exit≠0 da başarısızdır")
        self.assertNotIn("H4", sin("Bash", {"command": "ls"}, False, "Exit code 0")[0])

    def test_arac_kodu_yayin_kurali(self):
        sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
        import hareket
        kodlar = {HS.arac_kodu(a) for a in HS.ARAC_KOD} | set(HS.MCP_KOD)
        self.assertEqual([k for k in kodlar if hareket.YASAK.search(k)], [], "araç kodu YASAK kalıbına takılıyor")
        self.assertEqual(HS.arac_kodu("mcp__claude-in-chrome__navigate"), "mcp_tarayici")
        self.assertEqual(HS.arac_kodu("mcp__1a59c906-04da-521d-bda7-7f71b9f9e01c__batch"), "mcp_yazma")
        self.assertEqual(HS.arac_kodu("mcp__ccd_session_mgmt__send_message"), "mcp_ileti")
        self.assertEqual(HS.arac_kodu("mcp__ccd_session_mgmt__list_sessions"), "mcp_okuma")
        self.assertEqual(HS.arac_kodu("Bash"), "bash")
        self.assertEqual(HS.arac_kodu("KırlangıçAracı"), "diger")
        self.assertTrue(kodlar <= HS.alt_kodlari())

    def test_sizinti(self):
        """Dönüş değerinde komut · yol · içerik yok: yalnız sınıf ve ret kodu."""
        sir = ["Kırlangıç", "/Users/ali", "ghp_" + "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8", "ali.veli@kirlangic.com.tr", "0532 111 22 33"]
        for hata in (False, True):
            d = HS.sinifla("Bash", {"command": "cat /Users/ali/gizli && echo Kırlangıç " + sir[2], "description": sir[3]},
                           {"is_error": hata, "content": "Exit code 1 " + " ".join(sir)})
            metin = json.dumps([sorted(d[0]), d[1]], ensure_ascii=False)
            self.assertEqual([x for x in sir if x in metin], [], metin)


class Jeton(unittest.TestCase):
    def test_katman_ve_alan(self):
        self.assertEqual([HS.model_katmani(m) for m in ("claude-opus-5-5", "claude-sonnet-4-6", "claude-haiku-4-5", "<synthetic>", None)],
                         ["buyuk", "orta", "kucuk", "diger", "diger"])
        self.assertEqual(HS.jeton_alanlari({"input_tokens": 3, "output_tokens": True, "cache_read_input_tokens": -1}),
                         {"girdi": 3, "cikti": 0, "onbellek_okuma": 0, "onbellek_yazma": 0})


if __name__ == "__main__":
    unittest.main(verbosity=1)
