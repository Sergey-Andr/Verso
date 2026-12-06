import unicodedata, re
CYR = {"а":"a","б":"b","в":"v","г":"g","ґ":"g","д":"d","е":"e","є":"e","ё":"e","ж":"z","з":"z","и":"i","і":"i","ї":"i","й":"i",
       "к":"k","л":"l","м":"m","н":"n","о":"o","п":"p","р":"r","с":"s","т":"t","у":"u","ф":"f","х":"h","ц":"c","ч":"c",
       "ш":"s","щ":"s","ь":"","ъ":"","ы":"i","э":"e","ю":"u","я":"a","'":"","’":"","ʼ":""}
def lat(s):
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    for a, b in (("ł","l"),("ß","s"),("đ","d"),("ı","i"),("ø","o"),("æ","e")):
        s = s.replace(a, b)
    return s
def cyr(s):
    return "".join(CYR.get(ch, ch) for ch in s.lower())
CLASS = [("ph","f"),("th","t"),("sh","s"),("ch","c"),("cz","c"),("sz","s"),("zs","z"),("gy","d"),("dz","c"),("ts","c"),("tz","c"),("ck","k"),("x","ks"),
         ("w","v"),("q","k"),("c","k"),("j","i"),("y","i"),("h","g"),("z","s")]
def skel(s):
    s = re.sub(r"[^a-z]", "", s)
    for a, b in CLASS:
        s = s.replace(a, b)
    s = s.replace("g", "k").replace("d", "t").replace("b", "p").replace("v", "f").replace("c", "s")
    s = re.sub(r"[aeiou]+", "", s)
    return re.sub(r"(.)\1+", r"\1", s)
def lev(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]
def similarity(source_latin, answer_cyr):
    a, b = skel(re.sub(r"aw|ow", "o", lat(source_latin))), skel(cyr(answer_cyr))
    if not a and not b:
        return 1.0
    return 1 - lev(a, b) / max(len(a), len(b))


def coarse(s):
    s = re.sub(r"[^a-z]", "", s)
    s = re.sub(r"aw|ow", "o", s)
    s = re.sub(r"^w|(?<=[aeiou])w", "u", s)
    for a, b in CLASS:
        s = s.replace(a, b)
    s = re.sub(r"[eiy]+", "i", s)
    s = re.sub(r"[ou]+", "o", s)
    return re.sub(r"(.)\1+", r"\1", s)


def similarity2(source_latin, answer_cyr):
    a, b = coarse(lat(source_latin)), coarse(cyr(answer_cyr))
    full = 1 - lev(a, b) / max(len(a), len(b), 1)
    return (full + similarity(source_latin, answer_cyr)) / 2
