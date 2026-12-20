import json, csv, sys, re, os

AYAT = '/tmp/ayat/'
LABELS = sorted(['رسم توضيحي', 'صورة شعاعية', 'صورة فوتوغرافية', 'صورة مقطعية',
                 'صورة رنين مغناطيسي', 'صورة سونار', 'صورة نووية', 'صورة مجهرية',
                 'صورة مركبة'], key=len, reverse=True)

def load(f):
    return open(AYAT + f.replace('.js','') + '.js', encoding='utf-8').read()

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

def relabel(cap, target):
    for L in LABELS:
        if L in cap:
            return cap.replace(L, target, 1)
    return cap + ' — ' + target

HOLD_H = {'path22_f#1', 'phys21_thomson#1', 'l13_production#3'}
SKIP_G = {38, 60, 109}
DELETE_CLASSES = {'A', 'D', 'G', 'H'}

def main(dry, dpath, lpath):
    d = rows(dpath)
    lb = rows(lpath)
    files = sorted({r['file'] for r in d})
    total_rm = 0
    total_lab = 0
    for f in files:
        s = load(f)
        plan = {}
        notes = []
        for r in d:
            if r['file'] != f:
                continue
            cls = r['class']
            if cls not in DELETE_CLASSES:
                continue
            if cls == 'G' and int(r['n']) in SKIP_G:
                notes.append('SKIP-G(censor) %s#%s' % (r['section'], r['figure_index']))
                continue
            key = '%s#%s' % (r['section'], r['figure_index'])
            if key in HOLD_H:
                notes.append('HOLD-H %s %s' % (key, r['what_is_wrong'][:45]))
                continue
            plan.setdefault(r['section'], {'rm': [], 'lab': []})
            plan[r['section']]['rm'].append((int(r['figure_index']), cls, r['what_is_wrong'][:50]))
        for r in lb:
            if r['file'] != f:
                continue
            sec = r['section']
            idx = int(r['figure_index'])
            if r['verdict'] == 'remove':
                plan.setdefault(sec, {'rm': [], 'lab': []})
                if not any(x[0] == idx for x in plan[sec]['rm']):
                    plan[sec]['rm'].append((idx, 'REMOVE', r['note'][:45]))
                continue
            if r['verdict'] != 'wrong':
                continue
            plan.setdefault(sec, {'rm': [], 'lab': []})
            plan[sec]['lab'].append((idx, r['should_be'], r['note'][:45]))
        if not plan:
            print('=== %s: nothing to do' % f)
            continue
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
                if target and target in cap:
                    continue
                figs[idx]['cap'] = relabel(cap, target)
                total_lab += 1
                notes.append('LAB %s#%d -> %s' % (sec, idx, target))
            for idx, cls, desc in sorted(p['rm'], reverse=True):
                if idx >= len(figs):
                    notes.append('RM OOR %s#%d (%d)' % (sec, idx, len(figs)))
                    continue
                figs.pop(idx)
                total_rm += 1
                notes.append('RM %s %s#%d %s' % (cls, sec, idx, desc))
            o['figs'] = figs
            if before and not figs:
                empties.append((sec, o.get('title_en', '')[:38]))
            if not dry:
                s = s[:i] + json.dumps(o, ensure_ascii=False, separators=(', ', ': ')) + s[j:]
        if not dry:
            open(AYAT + f + '.js', 'w', encoding='utf-8').write(s)
        print('=== %s  rm=%d lab=%d' % (f, len([n for n in notes if n.startswith('RM ')]), len([n for n in notes if n.startswith('LAB ')])))
        for n in notes:
            print('   ' + n)
        for sec, t in empties:
            print('   !! EMPTY NOW: %s | %s' % (sec, t))
    print('TOTAL rm=%d lab=%d' % (total_rm, total_lab))

if __name__ == '__main__':
    main(dry='--apply' not in sys.argv, dpath=sys.argv[1], lpath=sys.argv[2])
