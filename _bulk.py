import json, csv, sys, re, os, glob

AYAT = '/tmp/ayat/'
LABELS = sorted(['رسم توضيحي', 'صورة شعاعية', 'صورة فوتوغرافية', 'صورة مقطعية',
                 'صورة رنين مغناطيسي', 'صورة سونار', 'صورة نووية', 'صورة مجهرية',
                 'صورة مركبة'], key=len, reverse=True)
DELETE_CLASSES = {'A', 'D', 'G', 'H'}
HOLD = set()

def realfile(name):
    n = name.replace('.js', '')
    p = AYAT + n + '.js'
    return p if os.path.exists(p) else None

import difflib
def find_section(s, sec):
    i = s.find('{"id": "%s"' % sec)
    if i < 0:
        ids = re.findall(r'\{"id": "([^"]+)"', s)
        cand = difflib.get_close_matches(sec, ids, n=1, cutoff=0.95)
        if cand:
            print('   FUZZY %s -> %s' % (sec, cand[0]))
            sec = cand[0]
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

def relabel(cap, target):
    for L in LABELS:
        if L in cap:
            return cap.replace(L, target, 1)
    return cap + ' — ' + target

def rows(path):
    with open(path, encoding='utf-8') as f:
        return list(csv.DictReader(f, delimiter='\t'))

def plan_for(path):
    plan = {}
    for r in rows(path):
        cls = (r.get('class') or '').strip()
        f = r['file'].strip()
        sec = r['section'].strip()
        idx = int(r['figure_index'])
        if 'verdict' in r:  # labels table
            if r['verdict'] == 'wrong':
                plan.setdefault(f, {}).setdefault(sec, {'rm': [], 'lab': []})['lab'].append((idx, r['should_be'].strip(), r.get('note', '')[:40]))
            elif r['verdict'] == 'remove':
                plan.setdefault(f, {}).setdefault(sec, {'rm': [], 'lab': []})['rm'].append((idx, 'REMOVE', r.get('note', '')[:40]))
            continue
        if cls not in DELETE_CLASSES:
            continue
        if '%s#%d' % (sec, idx) in HOLD:
            continue
        plan.setdefault(f, {}).setdefault(sec, {'rm': [], 'lab': []})['rm'].append((idx, cls, r['what_is_wrong'][:50]))
    return plan

def main(dry, paths):
    agg = {}
    for p in paths:
        for f, secs in plan_for(p).items():
            for sec, v in secs.items():
                tgt = agg.setdefault(f, {}).setdefault(sec, {'rm': [], 'lab': []})
                for x in v['rm']:
                    if not any(y[0] == x[0] for y in tgt['rm']):
                        tgt['rm'].append(x)
                for x in v['lab']:
                    if not any(y[0] == x[0] for y in tgt['lab']):
                        tgt['lab'].append(x)
    for f in sorted(agg):
        path = realfile(f)
        if not path:
            print('!! NO FILE for %s' % f)
            continue
        s = open(path, encoding='utf-8').read()
        total_before = total_after = 0
        nrm = nlab = 0
        empties = []
        # figure count before
        for sec, v in agg[f].items():
            i, j, o = find_section(s, sec)
            if o is None:
                print('   MISSING SECTION %s %s' % (f, sec))
                continue
            total_before += len(o.get('figs', []))
        # safety: keep one figure per file
        all_del = sum(len(v['rm']) for v in agg[f].values())
        if all_del and total_before - all_del <= 0:
            best = None
            for sec, v in agg[f].items():
                i, j, o = find_section(s, sec)
                if o is None:
                    continue
                for idx, cls, desc in v['rm']:
                    if idx < len(o.get('figs', [])):
                        fg = o['figs'][idx]
                        a = int(float(fg.get('w') or 0)) * int(float(fg.get('h') or 0))
                        if best is None or a > best[0]:
                            best = (a, sec, idx)
            if best:
                agg[f][best[1]]['rm'] = [x for x in agg[f][best[1]]['rm'] if x[0] != best[2]]
                print('   KEPT LAST FIGURE %s %s#%d (would have emptied the file)' % (f, best[1], best[2]))
        for sec, v in agg[f].items():
            i, j, o = find_section(s, sec)
            if o is None:
                continue
            figs = o.get('figs', [])
            before = len(figs)
            for idx, target, note in v['lab']:
                if idx >= len(figs):
                    continue
                cap = figs[idx].get('cap') or ''
                if target in cap:
                    continue
                figs[idx]['cap'] = relabel(cap, target)
                nlab += 1
            for idx, cls, desc in sorted(v['rm'], reverse=True):
                if idx >= len(figs):
                    continue
                figs.pop(idx)
                nrm += 1
            o['figs'] = figs
            total_after += len(figs)
            if before and not figs:
                txt = ' '.join(((b.get('en') or '') + ' ' + (b.get('ar') or '')) for b in o.get('blocks', []))
                refs = [w for w in ('shown below', 'below', 'the images', 'الصور', 'الشكل', 'figure') if w in txt.lower()]
                empties.append((sec, o.get('title_en', '')[:34], refs))
            if not dry:
                s = s[:i] + json.dumps(o, ensure_ascii=False, separators=(', ', ': ')) + s[j:]
        if not dry:
            open(path, 'w', encoding='utf-8').write(s)
        print('=== %-22s figs %d -> %d | rm=%d lab=%d' % (f, total_before, total_after, nrm, nlab))
        for e in empties:
            print('    empty: %-24s %-34s refs=%s' % e)

if __name__ == '__main__':
    main(dry='--apply' not in sys.argv, paths=[a for a in sys.argv[1:] if a != '--apply'])
