# -*- coding: utf-8 -*-
"""Hareket sınıflayıcısı: bir araç çağrısını (araç adı + girdi + sonuç) 29-HAREKET-ANAYASASI §2 sınıflarına ayırır.

NEDEN (kullanıcı 27 Eyl 16:09, birebir): "uretilen hareket ayri · yapian hareket ayri · denenen hareket ayri · okunan ayri ·
yuzlerce robot ve sistemler yuzlerce tool kullaniyor · … sadece uretilen hareket olamaz her sey hareket". Tarama A (27 Eyl 16:1x):
ana oturumların 31.768 araç çağrısının %100'ü toplayıcıda yok, 4.985 ret/hatanın %100'ü yok, alt ajanın 41.948 okuma Bash'i "komut".

SAF MODÜL: dosya okumaz, yazmaz, ağa çıkmaz. Girdi bellekte sınıflanır; DÖNÜŞTE yalnız sınıf kodları ve ret türü kodu vardır:
komut metni, dosya yolu, çıktı içeriği hiçbir dönüş değerine girmez (tools/kur/hareket.py pakete yalnız sayı koyar).

Sınıflar (anayasa §2): H1 okunan · H2 ölçülen · H3 denenen · H4 reddedilen/başarısız · H5 yapılan · H6 üretilen · H9 iletilen ·
H10 gelen · H11 devredilen · H12 tetiklenen · H13 bekleyen · H14 kapatılan · H15 yarım · H18 yayınlanan · H25 harcanan (jeton) ·
H26 kodlanan (satır). Kural:
  H3 = her tool_use. Sonucu gelmiş çağrı TAM OLARAK birine düşer: H4 (is_error ya da "Exit code N≠0") · H1 (okuma) · H5 (öteki).
  H2 ⊂ Bash (ölçüm/test/sınama deseni, hatasız) · H6 ⊂ H5 (eser) · H9 H11 H13 H14 H18 araç adı/komut desenine göre H3'ün alt
  kümeleri (üst üste binebilir; tarama A ile aynı tanım).
Bash okuma ayrımı (SEZGİSEL, tarama A kuralı): komut kabuk işleçleriyle parçalanır; HER parça okuma komutuysa ve dosyaya yönlendirme
yoksa H1, değilse H5. python3/node/bash betiği = H5. Türkçe eşleştirme Recla/CLAUDE.md §1-§2'ye göre: iki taraf katla() ile ASCII'ye
indirilir, Türkçe gövde `\\b` ile değil `(?<![a-z])gövde` ile aranır ("ölçüm" → "olcum" ⊃ "olc"; "sınama" → "sinama").
"""
import re, shlex

SURUM = 1   # sınıflayıcı sürümü (sv): kural değişirse artar; veritabanında eski sürümün sayacı silinmez, okuyucu en yenisini okur

# 5 Eki (şef da92227b, #138 denetçi 2. tur ◐1): H9 EN etiketi "sent" → "dispatched". "sent", 2 Eki satış kaydındaki bir aday işletme
# adının ayırt edici kelimesi; kur_log gizli-iğne kapısı (şef kararı 4) satış günlüğünün kalıcı koşular bölümünde bu etikete
# çarpıp basımı durduruyordu. İstisnaya almak kısa adı sızdırırdı. "dispatched" iletimi söyler, ulaştığını iddia etmez
# (sitede "delivered" /app'te alıcıya ulaşma durumu: app/index.html stMap). TR "iletilen" aynı kalır.
SINIF_AD = {
    "H1": ("okunan", "read"), "H2": ("ölçülen", "measured"), "H3": ("denenen", "attempted"),
    "H4": ("reddedilen/başarısız", "refused/failed"), "H5": ("yapılan", "done"), "H6": ("üretilen", "produced"),
    "H7": ("karar verilen", "decided"), "H8": ("onaylanan", "approved"), "H9": ("iletilen", "dispatched"), "H10": ("gelen", "received"),
    "H11": ("devredilen", "delegated"), "H12": ("tetiklenen", "triggered"), "H13": ("bekleyen", "waiting"),
    "H14": ("kapatılan", "closed"), "H15": ("yarım kalan", "unfinished"), "H16": ("atlanan", "skipped"),
    "H17": ("öğrenilen", "learned"), "H18": ("yayınlanan", "published"), "H19": ("taahhüt edilen", "committed"),
    "H20": ("devralınan", "inherited"), "H21": ("düşen", "dropped"), "H22": ("kırpılan", "trimmed"), "H23": ("çelişen", "conflicting"),
    "H24": ("hatırlanan", "remembered"), "H25": ("harcanan", "spent"), "H26": ("kodlanan", "coded"),
}
SINIF = tuple(SINIF_AD)
# Ret türü (H4 alt): izin/kapı reddi · çıkış kodu ≠ 0 · zaman aşımı · araç kullanım hatası · insan kesti · öteki
RET = ("izin", "cikis", "zaman", "arac", "kesilen", "diger")


def katla(s):
    """rcTrKatla'nın Python eşi (Recla/CLAUDE.md §2): İ·I·i·ı → i, aksan düşer, küçük harf. hareket.katla ile aynı."""
    t = str(s).replace("İ", "i").replace("I", "i").replace("ı", "i")
    for a, b in (("ş", "s"), ("Ş", "s"), ("ğ", "g"), ("Ğ", "g"), ("ç", "c"), ("Ç", "c"), ("ö", "o"), ("Ö", "o"),
                 ("ü", "u"), ("Ü", "u"), ("â", "a"), ("î", "i"), ("û", "u")):
        t = t.replace(a, b)
    return t.lower()


# ——— Araç adı tabloları ————————————————————————————————————————————————————————————————————————————————————————————
OKUMA_ARAC = frozenset(("Read", "NotebookRead", "Grep", "Glob", "LS", "WebFetch", "WebSearch", "ToolSearch", "ListAgents",
                        "Skill", "TaskOutput", "BashOutput", "TaskList", "TaskGet", "ListMcpResourcesTool", "ReadMcpResourceTool",
                        "ListSkills", "SearchSkills", "ListPlugins", "SearchPlugins"))
URETIM_ARAC = frozenset(("Write", "Edit", "MultiEdit", "NotebookEdit", "SendMessage", "SendUserFile", "Agent", "Task", "Workflow"))
ILETIM_ARAC = frozenset(("SendMessage", "SendUserFile", "SubagentHandback", "AskUserQuestion"))
DEVIR_ARAC = frozenset(("Agent", "Task", "Workflow"))
BEKLEME_ARAC = frozenset(("ScheduleWakeup", "Monitor", "BashOutput", "TaskOutput"))
KAPATMA_ARAC = frozenset(("TaskStop", "KillShell", "KillBash"))
# mcp aracının son parçası (sunucu adı atılır): okuma fiilleri. Tarayıcı "computer" eyleminin okuma olanları ayrıca.
_MCP_OKUMA = re.compile(r"^(read|get|list|find|search|query|export|fetch|guide|tabs_context|preview_list|preview_logs|"
                        r"read_page|get_page_text|read_console|read_network|read_widget|read_terminal|list_terminal|status)")
_MCP_ILETIM = re.compile(r"(^|_)send_message$|^reply|^post_message|^send_")
_MCP_DEVIR = re.compile(r"^spawn_task$|^create_scheduled_task$|^run_scheduled_task$")
_MCP_KAPATMA = re.compile(r"^(archive_session|stop_session|dismiss_task|delete_session|delete_scheduled_task)$")
_MCP_BEKLEME = re.compile(r"^(set_monitor|notify_when_idle|wait)")
_MCP_URETIM = re.compile(r"^(spawn_task|create|batch|update|upload|write|publish)")
COMPUTER_OKUMA = frozenset(("screenshot", "zoom", "wait", "cursor_position", "get_screenshot"))
ARTIFACT_OKUMA = frozenset(("read", "list", "open", "quickstart"))

# Yayına çıkan araç adı (H3 dökümü): YALNIZ bu listedeki yerleşik adlar küçük harfle; mcp aracı "mcp_<adım türü>"; öteki "diger".
# Liste YASAK kalıbına (hareket.py: claude · github · session · token …) takılan ad TAŞIMAZ (hareket_sinif_test ölçer).
ARAC_KOD = tuple(sorted(("Bash", "Read", "Write", "Edit", "MultiEdit", "Grep", "Glob", "LS", "WebFetch", "WebSearch", "ToolSearch",
                         "Agent", "Task", "Workflow", "SendMessage", "SendUserFile", "SubagentHandback", "ScheduleWakeup", "Monitor",
                         "TaskStop", "TaskOutput", "BashOutput", "KillShell", "NotebookEdit", "NotebookRead", "Skill", "TodoWrite",
                         "StructuredOutput", "ListAgents", "EnterWorktree", "ExitWorktree", "Artifact", "ArtifactComments",
                         "ArtifactData", "AskUserQuestion", "ExitPlanMode", "EnterPlanMode", "PowerShell")))
MCP_KOD = ("mcp_tarayici", "mcp_okuma", "mcp_yazma", "mcp_ileti", "mcp_devir", "mcp_kapatma", "mcp_bekleme")


def mcp_parca(ad):
    """'mcp__<sunucu>__<araç>' → ('<sunucu>', '<araç>'); mcp değilse (None, ad)."""
    if not ad.startswith("mcp__"):
        return None, ad
    p = ad.split("__")
    return (p[1] if len(p) > 1 else ""), (p[-1] if len(p) > 2 else "")


def arac_kodu(ad):
    """Pakete giden araç adı: izinli yerleşik ad küçük harfle; mcp aracı türüyle; öteki "diger". Sunucu adı/kimliği hiç gitmez."""
    ad = str(ad or "")
    if ad in ARAC_KOD:
        return ad.lower()
    sunucu, arac = mcp_parca(ad)
    if sunucu is None:
        return "diger"
    s, a = katla(sunucu), katla(arac)
    if "browser" in s or "chrome" in s or "computer" in s or "preview" in a:
        return "mcp_tarayici"
    if _MCP_ILETIM.search(a):
        return "mcp_ileti"
    if _MCP_DEVIR.search(a):
        return "mcp_devir"
    if _MCP_KAPATMA.search(a):
        return "mcp_kapatma"
    if _MCP_BEKLEME.search(a):
        return "mcp_bekleme"
    if _MCP_OKUMA.search(a):
        return "mcp_okuma"
    return "mcp_yazma"


# ——— Bash: okuma mı, yapma mı ——————————————————————————————————————————————————————————————————————————————————————
OKUMA_KOMUT = frozenset((
    "cat", "head", "tail", "less", "more", "wc", "ls", "find", "grep", "egrep", "fgrep", "rg", "ag", "sed", "awk", "gawk",
    "sort", "uniq", "cut", "tr", "jq", "yq", "diff", "cmp", "comm", "join", "paste", "column", "nl", "fold", "fmt", "rev", "tac",
    "file", "stat", "du", "df", "pwd", "which", "whereis", "type", "echo", "printf", "date", "env", "printenv", "id", "whoami",
    "hostname", "uname", "ps", "pgrep", "lsof", "test", "[", "[[", "true", "false", ":", "basename", "dirname", "realpath",
    "readlink", "tree", "od", "xxd", "hexdump", "strings", "md5", "md5sum", "shasum", "sha1sum", "sha256sum", "base64", "seq",
    "cd", "pushd", "popd", "export", "set", "unset", "local", "declare", "read", "sw_vers", "sysctl", "defaults-read", "plutil",
    "mdls", "mdfind", "xmllint", "tidy", "iconv", "expr", "bc", "dig", "nslookup", "host", "ping", "whois", "openssl-x509",
    "sleep", "wait", "cal", "uptime", "vm_stat", "top", "launchctl-list", "tput", "fc", "history", "command-v", "log-show",
    "pip-show", "npm-ls", "npm-view", "brew-list", "shellcheck", "exiftool", "sips-info", "pdftotext", "pdfinfo", "ffprobe",
    "osascript-e-read", "security-find", "xargs",
))
BEKLEME_KOMUT = frozenset(("sleep", "wait"))
SARMALAYICI = frozenset(("sudo", "env", "time", "nohup", "command", "builtin", "exec", "nice", "caffeinate"))
GIT_OKUMA = frozenset(("log", "show", "status", "diff", "rev-parse", "rev-list", "ls-files", "ls-tree", "ls-remote", "cat-file",
                       "describe", "blame", "shortlog", "reflog", "fetch", "grep", "for-each-ref", "merge-base", "name-rev",
                       "count-objects", "check-ignore", "var", "help", "version", "whatchanged", "show-ref", "show-branch",
                       "cherry", "range-diff", "fsck", "verify-commit", "annotate", "difftool-no"))
GH_OKUMA = {"pr": ("view", "list", "diff", "checks", "status"), "issue": ("view", "list", "status"), "run": ("view", "list"),
            "repo": ("view", "list"), "release": ("view", "list"), "workflow": ("view", "list"), "search": None,
            "auth": ("status",), "label": ("list",), "gist": ("view", "list"), "status": None, "browse-no": None,
            "cache": ("list",), "secret": ("list",), "variable": ("list",), "ruleset": ("view", "list", "check")}
KURU_BAYRAK = ("--kuru", "--dry-run", "--dry", "-n")
_ISLEC = frozenset(("&&", "||", ";", "|", "&", "|&", ";;", "(", ")", "{", "}", "!", "\n"))


_HEREDOC = re.compile(r"(?<!<)<<(?!<)-?\s*(['\"]?)([A-Za-z_][A-Za-z0-9_]*)\1")


def _heredocsuz(komut):
    """Heredoc GÖVDELERİ atılır, komut satırlarının TAMAMI kalır (denetçi #89 B2: işleç 2. satırda olabilir). Kapanış satırı
    bulunamayan gövde atılmaz (tırnak içindeki "<<" olabilir): şüphede satırlar komut sayılır (yapılan küçülmez)."""
    if "<<" not in komut:
        return komut
    satirlar, kalan, i = komut.split("\n"), [], 0
    while i < len(satirlar):
        kalan.append(satirlar[i])
        bekle = [m.group(2) for m in _HEREDOC.finditer(satirlar[i])]
        i += 1
        for d in bekle:
            j = i
            while j < len(satirlar) and satirlar[j].strip() != d:
                j += 1
            if j >= len(satirlar):
                break
            i = j + 1
    return "\n".join(kalan)


def _parcalar(komut):
    """Komut → kabuk işleçleriyle ayrılmış parça listeleri (her parça sözcük listesi) + yönlendirme hedefleri. shlex çözemezse
    (kapanmamış tırnak) kaba bölme: tırnak içi yine sözcük sayılır. Heredoc gövdesi komut değildir, öteki satırların hepsi
    sınanır. Dönüş (parçalar, yazma_yonlendirmesi)."""
    ilk = _heredocsuz(komut)
    try:
        lx = shlex.shlex(ilk.replace("\n", " ; "), posix=True, punctuation_chars=";&|()<>")
        lx.whitespace_split = True
        lx.commenters = ""
        toks = list(lx)
    except ValueError:
        toks = re.findall(r"[;&|()<>]+|[^\s;&|()<>]+", ilk)
    parcalar, parca, yaz, i = [], [], False, 0
    while i < len(toks):
        t = toks[i]
        if re.fullmatch(r"[<>&|;()]+", t) and ">" in t:
            # yönlendirme: '>' '>>' '&>' '>|' '2>' (sayı önceki sözcükte kalır) ; hedef /dev/null ya da &N değilse YAZMA
            hedef = toks[i + 1] if i + 1 < len(toks) else ""
            if t.endswith("&") or hedef.startswith("&") or hedef.lstrip("&") in ("/dev/null", "/dev/stderr", "/dev/stdout") \
                    or re.fullmatch(r"\d", hedef or "x"):
                i += 2
                continue
            yaz = True
            i += 2
            continue
        if t.startswith("<"):
            i += 2 if t in ("<", "<<", "<<<") else 1                   # girdi yönlendirmesi okuma; heredoc işareti atlanır
            continue
        if t in _ISLEC or re.fullmatch(r"[;&|()]+", t):
            if parca:
                parcalar.append(parca)
            parca = []
        else:
            parca.append(t)
        i += 1
    if parca:
        parcalar.append(parca)
    # "2>" gibi sayılı yönlendirmede sayı ayrı sözcük olarak kalabilir: tek rakamlı son sözcük atılır
    parcalar = [[w for j, w in enumerate(p) if not (j == len(p) - 1 and re.fullmatch(r"\d", w) and len(p) > 1)] for p in parcalar]
    return [p for p in parcalar if p], yaz


def _komut_ve_arg(p):
    """Parçanın asıl komutu ve argümanları: ortam atamaları (X=1) ve sarmalayıcılar (sudo · env · time · timeout N · nohup) atlanır."""
    i = 0
    while i < len(p):
        w = p[i]
        if re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*=.*", w):
            i += 1
            continue
        if w in SARMALAYICI:
            i += 1
            while i < len(p) and p[i].startswith("-"):
                i += 1
            continue
        if w in ("timeout", "gtimeout"):
            i += 1
            while i < len(p) and (p[i].startswith("-") or re.fullmatch(r"[\d.]+[smhd]?", p[i])):
                i += 1
            continue
        break
    if i >= len(p):
        return "", []
    return p[i].rsplit("/", 1)[-1], p[i + 1:]


def _parca_okuma_mi(cmd, arg):
    """Tek parça yalnız okuyorsa True. Bilinmeyen komut yapılandır (False)."""
    a = list(arg)
    if cmd == "sed":
        return not any(x == "-i" or x.startswith("-i") or x.startswith("--in-place") for x in a)
    if cmd == "find":
        if any(x in ("-delete", "-ok", "-okdir", "-fprint", "-fprintf", "-fls") for x in a):
            return False
        return all(j + 1 < len(a) and a[j + 1].rsplit("/", 1)[-1] in OKUMA_KOMUT and a[j + 1] != "xargs"
                   for j, x in enumerate(a) if x in ("-exec", "-execdir"))
    if cmd == "xargs":
        rest = [x for x in a if not x.startswith("-")]
        return bool(rest) and rest[0].rsplit("/", 1)[-1] in OKUMA_KOMUT and rest[0] != "xargs"
    if cmd in ("awk", "gawk"):
        return not any(re.search(r"(^|[^<>=!])>\s*\"", x) or "system(" in x for x in a)
    if cmd in ("base64",):
        return not any(x in ("-o", "--output") for x in a)
    if cmd in ("sort",):
        return not any(x == "-o" or x.startswith("--output") for x in a)
    if cmd == "env":
        return True
    if cmd in OKUMA_KOMUT:
        return True
    if cmd == "git":
        # "git -C <dizin> log": -C / -c değerini atla
        j = 0
        while j < len(a) and a[j] in ("-C", "-c", "--git-dir", "--work-tree", "--no-pager", "-P"):
            j += 2 if a[j] in ("-C", "-c", "--git-dir", "--work-tree") else 1
        sub = a[j] if j < len(a) else ""
        kalan = a[j + 1:]
        if sub in GIT_OKUMA:
            return True
        if sub == "branch":
            return all(x.startswith("-") and x not in ("-d", "-D", "-m", "-M", "-c", "-C", "--delete", "--move", "--copy",
                                                        "--set-upstream-to", "-u", "--unset-upstream", "--edit-description")
                       for x in kalan) or any(x in ("--list", "-l", "--show-current", "--contains", "--merged", "--no-merged")
                                              for x in kalan)
        if sub == "tag":
            return not kalan or any(x in ("-l", "--list", "--contains", "--points-at") for x in kalan)
        if sub in ("remote",):
            return not kalan or kalan[0] in ("-v", "show", "get-url")
        if sub == "config":
            return any(x in ("--get", "--get-all", "--list", "-l", "--get-regexp") for x in kalan)
        if sub == "worktree":
            return bool(kalan) and kalan[0] == "list"
        if sub == "stash":
            return bool(kalan) and kalan[0] in ("list", "show")
        return False
    if cmd == "gh":
        if not a:
            return False
        grup = a[0]
        if grup == "api":
            yontem = None
            for j, x in enumerate(a):
                if x in ("-X", "--method") and j + 1 < len(a):
                    yontem = a[j + 1].upper()
                elif x.startswith("--method="):
                    yontem = x.split("=", 1)[1].upper()
            if yontem and yontem not in ("GET", "HEAD"):
                return False
            govdeli = any(x in ("-f", "-F", "--field", "--raw-field", "--input") or x.startswith(("--field=", "--raw-field="))
                          for x in a)
            if len(a) > 1 and a[1] == "graphql":
                return not any("mutation" in katla(x) for x in a)
            return not govdeli
        if grup in GH_OKUMA:
            alt = GH_OKUMA[grup]
            return alt is None or (len(a) > 1 and a[1] in alt)
        return False
    if cmd == "curl":
        for j, x in enumerate(a):
            if x in ("-X", "--request") and j + 1 < len(a) and a[j + 1].upper() not in ("GET", "HEAD"):
                return False
            if re.fullmatch(r"-X(POST|PUT|PATCH|DELETE)", x):
                return False
            if x in ("-d", "-F", "-T", "-o", "-O", "--json", "--form", "--upload-file", "--output", "--remote-name") \
                    or x.startswith(("--data", "--form", "--json", "--output=")):
                return False
            if re.fullmatch(r"-[a-zA-Z]*[dFToO][a-zA-Z]*", x) and not x.startswith("--"):
                return False
        return True
    if cmd in ("supabase",):
        return any(x in ("list", "status", "inspect", "--version", "logs") for x in a) and not any(x in ("deploy", "push", "delete",
                                                                                                      "set", "unset") for x in a)
    if cmd in ("vercel",):
        return bool(a) and a[0] in ("ls", "list", "inspect", "logs", "whoami", "--version", "env-ls")
    if cmd in ("python", "python3", "node", "ruby", "perl", "bash", "sh", "zsh", "deno", "bun"):
        return len(a) == 1 and a[0] in ("--version", "-V", "-v")
    if cmd in ("npm", "pnpm", "yarn", "pip", "pip3", "brew"):
        return bool(a) and a[0] in ("ls", "list", "view", "info", "show", "outdated", "search", "--version", "-v", "config-get")
    if cmd == "launchctl":
        return bool(a) and a[0] in ("list", "print", "print-disabled", "blame")
    if cmd == "defaults":
        return bool(a) and a[0] in ("read", "read-type", "domains", "find")
    if cmd == "openssl":
        return bool(a) and a[0] in ("x509", "s_client", "version", "dgst")
    if cmd == "security":
        return bool(a) and a[0].startswith("find-")
    if cmd == "log":
        return bool(a) and a[0] in ("show", "stream")
    if cmd in ("tee",):
        return all(x.startswith("-") or x in ("/dev/null", "/dev/stderr") for x in a)
    return False


def bash_okuma(komut):
    """Bash komutu YALNIZ okuyorsa True (H1), bir şey yapıyorsa False (H5). Boş/çözülemeyen komut False (yapılandır: şüphede
    okuma sayılmaz, çünkü okuma sayacı şişerse yapılan küçülür; tarama A'nın kuralı)."""
    if not isinstance(komut, str) or not komut.strip():
        return False
    parcalar, yaz = _parcalar(komut)
    if yaz or not parcalar:
        return False
    for p in parcalar:
        cmd, arg = _komut_ve_arg(p)
        if not cmd:
            continue
        if not _parca_okuma_mi(cmd, arg):
            return False
    return True


def bash_komutlari(komut):
    """Parçaların asıl komut adları (sınama ve desen için; pakete gitmez)."""
    if not isinstance(komut, str):
        return []
    return [_komut_ve_arg(p)[0] for p in _parcalar(komut)[0]]


# H2 ölçülen (SEZGİSEL, tarama A kuralı): katlanmış komutta gövde araması. Türkçe gövde `\b` ile ARANMAZ (CLAUDE.md §1).
# Ölçen KOŞU: test koşucusu · sınama/kuru bayrağı · adı ölçüm gövdesi taşıyan betiğin ÇALIŞTIRILMASI (cat ile okunması değil) ·
# canlı ölçüm (lighthouse · http_code) · alıntı sınaması (grep -F; ham komutta aranır, katlama -F/-f ayrımını siler).
_OLCUM = re.compile(r"node\s+(?:--[\w-]+\s+)*--test|(?<![a-z])npm\s+(?:run\s+)?test(?![a-z])|(?<![a-z])pytest|-m\s+unittest"
                    r"|(?<![a-z])(?:python3?|node|bash|sh|zsh)\s+(?:-\S+\s+)*\S*(?:_test|\.test|(?<![a-z])(?:olc|denet|dogrula|sina|kontrol"
                    r"|calistir))[\w.-]*\.(?:py|sh|mjs|js)(?![\w])"
                    r"|--sina(?![a-z])|--kuru(?![a-z])|--dry-run|(?<![a-z])lighthouse|http_code|tsc\s+--noemit")
_ALINTI = re.compile(r"(?<![\w-])grep\s+(?:-\w+\s+)*-\w*F")
# H6 · H14 · H18 · H11 (Bash): katlanmış komutta
_URETIM_BASH = re.compile(r"(?<![a-z])git\s+(?:-c\s+\S+\s+|-c\s+\S+\s+)*(?:commit|push|merge|tag\s+-a|cherry-pick)(?![a-z-])"
                          r"|(?<![a-z])gh\s+(?:pr|release|issue|gist|repo)\s+(?:create|merge)(?![a-z])"
                          r"|(?<![a-z])vercel(?:\s+\S+)*\s+(?:deploy|--prod)|(?<![a-z])supabase\s+(?:functions\s+deploy|db\s+push)"
                          r"|n8n(?:\.sh|_araci\.py)?\s+import")
_YAYIN_BASH = re.compile(r"(?<![a-z])gh\s+pr\s+merge(?![a-z])|(?<![a-z])vercel(?:\s+\S+)*\s+--prod|(?<![a-z])vercel\s+deploy\s+.*--prod"
                         r"|(?<![a-z])supabase\s+functions\s+deploy|(?<![a-z])supabase\s+db\s+push|n8n(?:\.sh|_araci\.py)?\s+import")
_KAPATMA_BASH = re.compile(r"(?<![a-z])gh\s+(?:pr|issue)\s+close(?![a-z])|(?<![a-z])git\s+revert(?![a-z])")
_BEKLEME_BASH = re.compile(r"(?<![a-z])gh\s+(?:run\s+watch|pr\s+checks\s+.*--watch)")


def _basiz_mi(komut):
    """Başsız robot koşusu (claude -p / --print): işi başka bir yürütücüye devretmek (H11). Yalnız parçanın ASIL komutu "claude" ise."""
    for p in _parcalar(komut)[0]:
        c, a = _komut_ve_arg(p)
        if c == "claude" and any(x in ("-p", "--print") for x in a):
            return True
    return False


def ret_turu(icerik):
    """H4 alt türü: tool_result içeriğinin YALNIZ başından/deseninden (içerik saklanmaz, dönüşte yalnız kod)."""
    m = katla(_duz(icerik))[:4000]
    if re.match(r"\s*exit code\s+\d+", m) or re.search(r"(?<![a-z])exit(?:ed with)? code\s+[1-9]", m[:300]):
        return "cikis"
    if "request interrupted by user" in m or "interrupted by user" in m[:200]:
        return "kesilen"
    if re.search(r"permission|denied|not allowed|requires approval|multiple operation|shell expansion|user doesn.t want|rejected"
                 r"|classifier|blocked|declined|auto mode|not permitted|refus|haven.t granted|(?<![a-z])izin", m[:1500]):
        return "izin"
    if re.search(r"timed out|timeout|time limit|zaman asimi", m[:1500]):
        return "zaman"
    if re.search(r"inputvalidationerror|tool_use_error|has not been read|string to replace|does not exist|no such tool|not found"
                 r"|invalid|must be|required parameter|unknown|cannot|failed to parse|no such file", m[:1500]):
        return "arac"
    return "diger"


def _duz(icerik):
    """tool_result içeriği (metin ya da blok listesi) → düz metin (yalnız bellekte sınıflamak için)."""
    if isinstance(icerik, str):
        return icerik
    if isinstance(icerik, list):
        return " ".join(str(x.get("text", "")) for x in icerik if isinstance(x, dict) and x.get("type") == "text")
    return ""


def cikis_hatasi_mi(icerik):
    """is_error işaretlenmemiş ama 'Exit code N' (N≠0) ile başlayan sonuç da başarısızdır (anayasa §2 H4: exit≠0)."""
    return bool(re.match(r"\s*exit code\s+([1-9]\d*)", katla(_duz(icerik))[:40]))


def sinifla(arac, girdi=None, sonuc=None):
    """Bir araç çağrısı → (sınıf kümesi, ret türü | None). sonuc: None (sonuç gelmedi) ya da {"is_error": bool, "content": …}.
    Dönüşte komut/yol/içerik YOK: yalnız "H.." kodları ve RET'ten bir kod."""
    ad = str(arac or "")
    g = girdi if isinstance(girdi, dict) else {}
    s = {"H3"}
    sunucu, mcp_arac = mcp_parca(ad)
    ma = katla(mcp_arac) if sunucu is not None else ""
    komut = g.get("command") if ad in ("Bash", "PowerShell") and isinstance(g.get("command"), str) else None
    k = katla(komut) if komut else ""
    # sonuçtan bağımsız alt kümeler (girişimin türü)
    if ad in ILETIM_ARAC or (sunucu is not None and _MCP_ILETIM.search(ma)):
        s.add("H9")
    kler = bash_komutlari(komut) if komut else []
    if ad in DEVIR_ARAC or (sunucu is not None and _MCP_DEVIR.search(ma)) or (komut and _basiz_mi(komut)):
        s.add("H11")
    if ad in BEKLEME_ARAC or (sunucu is not None and _MCP_BEKLEME.search(ma)) \
            or (komut and (g.get("run_in_background") is True or _BEKLEME_BASH.search(k) or any(c in BEKLEME_KOMUT for c in kler))):
        s.add("H13")
    if ad in KAPATMA_ARAC or (sunucu is not None and _MCP_KAPATMA.search(ma)) or (komut and _KAPATMA_BASH.search(k)):
        s.add("H14")
    if sonuc is None:
        return s, None
    icerik = sonuc.get("content") if isinstance(sonuc, dict) else None
    if (isinstance(sonuc, dict) and sonuc.get("is_error") is True) or cikis_hatasi_mi(icerik):
        s.add("H4")
        return s, ret_turu(icerik)
    okuma = False
    if ad in OKUMA_ARAC:
        okuma = True
    elif komut is not None:
        okuma = bash_okuma(komut)
    elif ad == "Artifact":
        okuma = str(g.get("action") or "publish") in ARTIFACT_OKUMA
    elif sunucu is not None:
        if ma == "computer":
            okuma = str(g.get("action") or "") in COMPUTER_OKUMA
        elif ma in ("find", "read_page", "get_page_text") or _MCP_OKUMA.search(ma):
            okuma = True
    s.add("H1" if okuma else "H5")
    if komut and (_OLCUM.search(k) or _ALINTI.search(komut)):
        s.add("H2")
    if not okuma:
        if ad in URETIM_ARAC or (ad == "Artifact") or (sunucu is not None and _MCP_URETIM.search(ma) and "spawn_task" in ma) \
                or (sunucu is not None and _MCP_ILETIM.search(ma)) or (komut and _URETIM_BASH.search(k)):
            s.add("H6")
        if (ad == "Artifact") or (komut and _YAYIN_BASH.search(k)):
            s.add("H18")
    return s, None


# ——— H25 · harcanan (jeton) ——————————————————————————————————————————————————————————————————————————————————————————
JETON_ALAN = (("input_tokens", "girdi"), ("output_tokens", "cikti"), ("cache_read_input_tokens", "onbellek_okuma"),
              ("cache_creation_input_tokens", "onbellek_yazma"))
H25_ALT = tuple(a for _, a in JETON_ALAN) + ("mesaj",)
KATMAN = ("buyuk", "orta", "kucuk", "diger")   # model adı YAYINA ÇIKMAZ (araç adı, K51): yalnız katman kodu


def model_katmani(model):
    m = katla(model or "")
    if "opus" in m:
        return "buyuk"
    if "sonnet" in m:
        return "orta"
    if "haiku" in m:
        return "kucuk"
    return "diger"


def jeton_alanlari(usage):
    """usage sözlüğü → {girdi, cikti, onbellek_okuma, onbellek_yazma} (yalnız tamsayılar; bool ve eksik alan 0)."""
    out = {}
    if not isinstance(usage, dict):
        return out
    for k, a in JETON_ALAN:
        v = usage.get(k)
        out[a] = v if isinstance(v, int) and not isinstance(v, bool) and v >= 0 else 0
    return out


# ——— H10 · gelen (döküm) ve H12 · tetiklenen ————————————————————————————————————————————————————————————————————————
GELEN_KOKEN = {"human": "kullanici", "peer": "oturumlar_arasi", "task-notification": "bildirim"}
TETIK_OLAY = {"SessionStart": "oturum_basi", "UserPromptSubmit": "istem_kancasi", "PostToolUse": "arac_kancasi",
              "PreToolUse": "arac_kancasi", "Stop": "durma_kancasi", "SubagentStop": "durma_kancasi", "PreCompact": "sikistirma"}


def alt_kodlari():
    """Pakette izinli bütün alt kodları (veritabanı CHECK'i biçimle sınırlar; bu liste toplayıcının kendi kapısı)."""
    a = {""} | set(RET) | set(H25_ALT) | {"%s_%s" % (x, y) for x in H25_ALT[:4] for y in KATMAN}
    a |= {x.lower() for x in ARAC_KOD} | set(MCP_KOD) | {"diger"} | set(GELEN_KOKEN.values()) | set(TETIK_OLAY.values())
    a |= {"sonucsuz", "arka_plan"}
    return a
