#!/usr/bin/env python3
"""Builds assets/ins-rates.json from Bajaj General portal measurements (tools/bajaj_sweep.json).
Each row holds the net premium (excl. GST) of one cover at its middle option for a pet type/size/age.
curves hold each cover's premium at every option for a 2-year-old Labrador, so any option can be scaled."""
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
sw = json.load(open(os.path.join(here, 'bajaj_sweep.json')))
curves = {
 'A': {'10000': 500, '20000': 731, '30000': 885, '40000': 1000, '50000': 1077, '100000': 1269, '200000': 1462, '300000': 1654},
 'B': {'5000/250': 92, '10000/500': 150, '12000/500': 158, '15000/1000': 203, '20000/1000': 212, '30000/1500': 249, '50000/2500': 300},
 'C': {'10000': 722, '20000': 1278, '30000': 1833, '50000': 2944, '100000': 5722},
 'D': {'5000': 167, '10000': 333, '20000': 667, '30000': 1000, '50000': 1667},
 'E': {'5000': 385, '10000': 770, '20000': 1540, '30000': 2311, '50000': 3851},
 'F': {'cp0': 2213, 'cp10': 1992, 'cp20': 1770, 'cp30': 1549},
 'G': {'10000': 23, '25000': 58, '50000': 115, '100000': 231, '300000': 692, '500000': 1154, '1000000': 1846, '1500000': 2423},
 'H': {'10000': 381, '20000': 727, '30000': 1073, '50000': 1765}}
mid = {'A': 50000, 'B': '20000/1000', 'C': 30000, 'D': 20000, 'E': 20000, 'F': 'cp0', 'G': 100000, 'H': 20000}
YOUNG_ONLY = ['C', 'E', 'F', 'H']   # death, long-term care, OPD, lost/stolen: new policies only below these ages
EST = sw.get('_est', {})   # ages whose values are not fully measured yet: shown on the site as an estimate
def rows(src, cut, name=''):
    out = []
    for a in sorted(src, key=float):
        r = dict(src[a])
        if a in EST.get(name, []) or r.get('_e'): r['_e'] = 1
        a = float(a)
        if a >= cut:
            for k in YOUNG_ONLY: r[k] = None
        out.append([a, r])
    return out
def merged(young, own):
    d = {k: v for k, v in young.items() if float(k) < 5}; d.update({k: v for k, v in own.items() if float(k) >= 5}); return d
groups = {
 'dog-s': rows(merged(sw['Pug'], sw['Pug']), 7, 'Pug'),
 'dog-m': rows(merged(sw['Pug'], sw['Spitz']), 7, 'Pug'),
 'dog-l': rows(merged(sw['Pug'], sw['Labrador']), 7, 'Pug'),
 'dog-g': rows(sw['Great Dane'], 4, 'Great Dane')}
for k, name in (('cat-i', 'Indigenous Breed'), ('cat-e', 'Exotic Breed')):
    if name in sw: groups[k] = rows(sw[name], sw.get('_catCut', {}).get(name, 99), name)
if 'cat-e' not in groups and 'cat-i' in groups:
    # Not measured yet: pedigree cats cost about 1.5x Indian cats on the portal (Dec 2026 plan checks). Shown as an estimate.
    groups['cat-e'] = [[a, {**{k: (round(v * 1.5) if isinstance(v, (int, float)) else v) for k, v in r.items() if k != '_e'}, '_e': 1}] for a, r in groups['cat-i']]
# Highest age actually measured per group; older pets get an estimate until it is measured.
upto = {g: max(a for a, r in rs) for g, rs in groups.items()}
missing = [(g, a, k) for g, rs in groups.items() for a, r in rs for k, v in r.items() if v is None and k not in YOUNG_ONLY]
if missing: print('WARNING missing values:', missing, file=sys.stderr)
sizes = {
 'small': r"Affenpinscher|Australian Terrier|Beagle|Bichon|Boston Terrier|Brussels|Cairn|Cavalier|Chihuahua|Chinese Crested|Cockapoo|Coton|Dachshund|Havanese|Italian Greyhound|Jack Russell|Japanese Chin|Lhasa|Maltese|Miniature|Norfolk|Norwich|Papillon|Parson|Pekingese|Pomeranian|Poodle \((Toy|Miniature)\)|Pug|Rat Terrier|Schipperke|Scottish Terrier|Shih Tzu|Silky|Toy|West Highland|Yorkshire",
 'medium': r"American Bully|American Cocker|American Eskimo|American Pit|American Staff|Australian Shepherd|Basenji|Basset|Bearded Collie|Bedlington|Border Collie|Border Terrier|Brittany|Bull Terrier|Bulldog|Cardigan|Chow Chow|Clumber|Cocker|Collie|Corgi|Dandie|English Springer|Eurasier|Field Spaniel|Finnish Spitz|French Bulldog|German Pinscher|German Spitz|Gull Terrier|Indian Spitz|Irish Terrier|Keeshond|Kerry|Pembroke|Pit ?bull|Portuguese|Shar|Shetland|Shiba|Soft Coated|Spitz|Staffordshire|Tibetan Terrier|Welsh|Whippet|Wire Fox|Fox Terrier|Kombai|Pandikona|Jonangi|Vikhan",
 'giant': r"Great Dane|Mastiff|St\.? Bernard|Saint Bernard|Irish Wolfhound|Newfoundland|Leonberger|Great Pyrenees|Bernese|Bullmastiff|Cane Corso|Dogue de Bordeaux|Neapolitan|Anatolian|Caucasian|Kangal|Bakharwal|Gaddi|Bully Kutta|Boerboel|Tibetan Mastiff",
 'indianCat': r"Indian Domestic|Indie|Bombay|Mixed|Not sure"}
out = {'source': 'Bajaj General Insurance pet policy (product 9935), intermediary portal, measured Dec 2026',
       'gst': 0.18, 'markup': 0.35, 'maxAge': 14, 'mid': mid, 'curves': curves, 'sizes': sizes, 'groups': groups, 'measuredTo': upto}
json.dump(out, open(os.path.join(root, 'assets', 'ins-rates.json'), 'w'), separators=(',', ':'))
print('wrote assets/ins-rates.json', {g: len(r) for g, r in groups.items()})
