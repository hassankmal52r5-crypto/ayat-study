import json, csv, sys, re

AYAT = '/tmp/ayat/'

def load(fname):
    return open(AYAT + fname + '.js', encoding='utf-8').read()

def find_section(s, sec):
    i = s.find('{"id": "%s"' % sec)
    if i < 0:
        i = s.find('"id": "%s"' % sec)
        if i < 0:
            return None, None, None
        i = s.rfind('{', 0, i)
    d = 0
    for m in range(i, len(s)):
        if s[m] == '{':
            d += 1
        elif s[m] == '}':
            d -= 1
            if d == 0:
                return i, m + 1, json.loads(s[i:m + 1])
    return None, None, None

def rows(path):
    with open(path, encoding='utf-8') as f:
        r = list(csv.DictReader(f, delimiter='\t'))
    return r

if __name__ == '__main__':
    d = rows('/downloads/defects-60d752f0.tsv')
    lb = rows('/downloads/labels-c49d2c8c.tsv')
    files = sorted({r['file'] for r in d})
    for f in files:
        s = load(f)
        print('=== %s ===' % f)
        for r in d:
            if r['file'] != f:
                continue
            cls = r['class']
            if cls == 'F':
                continue
            if cls == 'A' and f == 's1-elec':
                continue
            i, j, o = find_section(s, r['section'])
            if o is None:
                print('  MISSING SECTION', r['section'])
                continue
            n = int(r['figure_index'])
            figs = o.get('figs', [])
            if n >= len(figs):
                print('  %s %s#%d  INDEX OUT OF RANGE (%d figs) | %s' % (cls, r['section'], n, len(figs), r['what_is_wrong'][:60]))
                continue
            fg = figs[n]
            print('  %s %s#%d %dx%d | %s | cap=%s' % (cls, r['section'], n, fg.get('w', 0), fg.get('h', 0), r['what_is_wrong'][:70], (fg.get('cap') or '')[:45]))
    for f in sorted({r['file'] for r in lb}):
        s = load(f)
        print('=== LABELS %s ===' % f)
        for r in lb:
            if r['file'] != f:
                continue
            if r['verdict'] == 'correct':
                continue
            i, j, o = find_section(s, r['section'])
            if o is None:
                print('  MISSING SECTION', r['section'])
                continue
            n = int(r['figure_index'])
            figs = o.get('figs', [])
            if n >= len(figs):
                print('  %s#%d OUT OF RANGE (%d figs) %s' % (r['section'], n, len(figs), r['note'][:50]))
                continue
            cap = figs[n].get('cap') or ''
            print('  %-18s #%d  cur=[%s] -> [%s]  %s | %s' % (r['section'], n, cap.split('—')[-1].strip()[:32], r['should_be'][:24], r['verdict'], r['note'][:40]))
