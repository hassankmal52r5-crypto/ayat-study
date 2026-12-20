import json, csv, sys, re, os

AYAT = '/tmp/ayat/'
LABELS = ['رسم توضيحي', 'صورة شعاعية', 'صورة فوتوغرافية', 'صورة مقطعية',
          'صورة رنين مغناطيسي', 'صورة سونار', 'صورة نووية', 'صورة مجهرية']
DASH = '—'

def load(f):
    return open(AYAT + f + '.js', encoding='utf-8').read()

def find_section(s, sec):
    i = s.find('{"id": "%s"' % sec)
    if i < 0:
        return None, None, None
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
        return list(csv.DictReader(f, delimiter='\t'))

def strip_paren(a):
    return re.sub(r'\s*\([^)]*\)\s*$', '', a).strip()

def relabel(cap, target):
    if DASH in cap:
        head, tail = cap.rsplit(DASH, 1)
        m = re.search(r'\([^)]*\)\s*$', tail)
        suffix = m.group(0) if m else ''
        body = tail[:m.start()] if m else tail
        for L in LABELS:
            if L in body:
                body = body.replace(L, target)
                break
        else:
            body = ' ' + target + ' '
        return head + DASH + body.rstrip() + (' ' + suffix.strip() if suffix else '')
    return cap

def main(dry):
    d = rows('/downloads/defects-60d752f0.tsv')
    lb = rows('/downloads/labels-c49d2c8c.tsv')
    files = sorted({r['file'] for r in d})
    for f in files:
        s = load(f)
        plan = {}
        notes = []
        for r in d:
            if r['file'] != f:
                continue
            cls = r['class']
            if cls == 'F':
                continue
            if cls == 'A' and f == 's1-elec':
                continue
            if cls in os.environ.get('SKIP', '').split(','):
                continue
            plan.setdefault(r['section'], {'rm': [], 'lab': []})
            plan[r['section']]['rm'].append((int(r['figure_index']), cls, r['what_is_wrong'][:55]))
        for r in lb:
            if r['file'] != f:
                continue
            v = r['should_be']
            if r['verdict'] == 'correct':
                continue
            sec = r['section']
            if v in ('SLIDE-REMOVE',):
                plan.setdefault(sec, {'rm': [], 'lab': []})
                if not any(x[0] == int(r['figure_index']) for x in plan[sec]['rm']):
                    plan[sec]['rm'].append((int(r['figure_index']), 'L', r['note'][:55]))
                continue
            if v in ('unsure',):
                notes.append('LEAVE UNSURE %s#%s %s' % (sec, r['figure_index'], r['note'][:50]))
                continue

            plan.setdefault(sec, {'rm': [], 'lab': []})
            plan[sec]['lab'].append((int(r['figure_index']), v, r['note'][:45]))

        out = []
        empties = []
        for sec, p in plan.items():
            i, j, o = find_section(s, sec)
            if o is None:
                notes.append('MISSING SECTION ' + sec)
                continue
            figs = o.get('figs', [])
            before = len(figs)
            for idx, target, note in p['lab']:
                if idx >= len(figs):
                    notes.append('LAB OOR %s#%d' % (sec, idx))
                    continue
                cap = figs[idx].get('cap') or ''
                cur = strip_paren(cap.rsplit(DASH, 1)[-1].strip()) if DASH in cap else ''
                if cur == target:
                    continue
                if f == 's1-path' and sec == 'path3_signs':
                    target = 'صورة مجهرية'
                figs[idx]['cap'] = relabel(cap, target)
                notes.append('LAB %s#%d %s -> %s' % (sec, idx, cur[:20], target[:20]))
            for idx, cls, desc in sorted(p['rm'], reverse=True):
                if idx >= len(figs):
                    notes.append('RM OOR %s#%d (%d figs)' % (sec, idx, len(figs)))
                    continue
                fg = figs.pop(idx)
                notes.append('RM %s %s#%d %dx%d %s' % (cls, sec, idx, fg.get('w', 0), fg.get('h', 0), desc))
            o['figs'] = figs
            if before and not figs:
                txt = ' '.join((b.get('en') or '') for b in o.get('blocks', []))
                refs = [w for w in ('below', 'shown', 'figure', 'image', 'diagram', 'الصور', 'الشكل') if w in txt.lower()]
                empties.append((sec, o.get('title_en', '')[:40], len(o.get('blocks', [])), refs))
            if not dry:
                s = s[:i] + json.dumps(o, ensure_ascii=False, separators=(', ', ': ')) + s[j:]
        if not dry:
            open(AYAT + f + '.js', 'w', encoding='utf-8').write(s)
        print('=== %s  (%d notes)' % (f, len(notes)))
        for n in notes:
            print('   ' + n)
        for e in empties:
            print('   !! EMPTY NOW: %-28s | %-40s | blocks=%d refs=%s' % (e[0], e[1], e[2], ','.join(e[3])))

if __name__ == '__main__':
    main(dry='--apply' not in sys.argv)
