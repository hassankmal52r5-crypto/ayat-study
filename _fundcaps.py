import json, csv, sys, re, hashlib

AYAT = '/tmp/ayat/'
ORIG = '/tmp/orig_fund.js'
FILE = 's1-fund.js'

def secs(path):
    s = open(path, encoding='utf-8').read()
    out = {}
    for sec in re.findall(r'\{"id": "([^"]+)"', s):
        i = s.find('{"id": "%s"' % sec)
        d = 0
        for m in range(i, len(s)):
            if s[m] == '{':
                d += 1
            elif s[m] == '}':
                d -= 1
                if d == 0:
                    out[sec] = json.loads(s[i:m + 1])
                    break
    return out

def h(f):
    return hashlib.sha1(f['src'].encode()).hexdigest()

def main(tsv, dry=False):
    orig = secs(ORIG)
    cur = secs(AYAT + FILE)
    s = open(AYAT + FILE, encoding='utf-8').read()
    applied = 0
    skipped = []
    for r in csv.DictReader(open(tsv, encoding='utf-8'), delimiter='\t'):
        sec = r['section']
        idx = int(r['figure_index'])
        en = (r['caption_en'] or '').strip()
        ar = (r['caption_ar'] or '').strip()
        if not en or not ar:
            skipped.append((sec, idx, 'empty caption'))
            continue
        of = orig.get(sec, {}).get('figs', [])
        cf = cur.get(sec, {}).get('figs', [])
        if idx >= len(of):
            skipped.append((sec, idx, 'no orig row'))
            continue
        target = h(of[idx])
        hit = [n for n, x in enumerate(cf) if h(x) == target]
        if not hit:
            skipped.append((sec, idx, 'figure deleted'))
            continue
        n = hit[0]
        if not dry:
            i = s.find('{"id": "%s"' % sec)
            d = 0
            for m in range(i, len(s)):
                if s[m] == '{':
                    d += 1
                elif s[m] == '}':
                    d -= 1
                    if d == 0:
                        j = m + 1
                        break
            o = json.loads(s[i:j])
            o['figs'][n]['cap'] = en + ' — ' + ar
            s = s[:i] + json.dumps(o, ensure_ascii=False, separators=(', ', ': ')) + s[j:]
            cur[sec] = o
        applied += 1
    if not dry:
        open(AYAT + FILE, 'w', encoding='utf-8').write(s)
    print('applied %d skipped %d' % (applied, len(skipped)))
    for x in skipped:
        print('  skip', x)

if __name__ == '__main__':
    main(sys.argv[1], dry='--dry' in sys.argv)
