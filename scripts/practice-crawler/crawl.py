#!/usr/bin/env python3
"""Find dental practices that the directory does not list yet, city by city.

Sources (both free to reuse):
  * NPPES NPI Registry, US government records of dental organizations
  * OpenStreetMap, (c) OpenStreetMap contributors, ODbL (opening hours, websites)

Nothing is copied from Google, Yelp or other directories, and no photos are taken.
The database is only read. New practices are written to src/dir/content/extra/.

  NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_ANON_KEY=... \
    python3 scripts/practice-crawler/crawl.py --cache /some/folder
"""
import argparse, collections, csv, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'src', 'dir', 'content', 'extra')
AGENT = 'dental-directory-audit/1.0'

STATES = {  # slug: first three ZIP digits used by the state
    'ca': range(900, 962),
    'ma': range(10, 28),
    'ct': range(60, 70),
    'nj': range(70, 90),
}
# NPI taxonomy codes for places a patient can book, with the specialty they imply.
DENTAL = {
    '122300000X': None, '1223G0001X': None, '1223D0001X': None, '1223X2210X': None, '261QD0000X': None,
    '1223X0400X': 'orthodontics', '1223P0221X': 'pediatric', '1223S0112X': 'surgery',
    '1223P0300X': 'periodontics', '1223E0200X': 'endodontics', '1223P0700X': 'prosthodontics',
}
FRESH_SINCE = '2018-01-01'
with open(os.path.join(ROOT, 'src', 'dir', 'content', 'not-dental.json')) as f:
    RULES = {k: re.compile(v, re.I) for k, v in json.load(f).items()}


def not_dental(name):
    return bool(RULES['never'].search(name) or (RULES['unlessDental'].search(name) and not RULES['dental'].search(name)))


NOT_PRACTICE = re.compile(r'\b(laborator(y|ies)|dental lab|supply|supplies|billing|staffing|anesthesi\w*|consult\w*|holdings?|management|mobile)\b', re.I)


def fetch(url, data=None, tries=4):
    for n in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers={'User-Agent': AGENT})
            with urllib.request.urlopen(req, timeout=120) as res:
                return json.load(res)
        except Exception as error:  # slow down and retry
            if n == tries - 1:
                raise error
            time.sleep(3 * (n + 1))


def cached(cache, name, load):
    path = os.path.join(cache, name)
    if os.path.exists(path):
        with open(path) as f:
            return json.load(f)
    value = load()
    with open(path, 'w') as f:
        json.dump(value, f)
    return value


# ---------- sources ----------

def npi_prefix(state, prefix, term):
    """All organizations under a ZIP prefix. The API stops at 1200, so split if needed."""
    out = []
    for skip in range(0, 1200, 200):
        query = urllib.parse.urlencode({
            'version': '2.1', 'enumeration_type': 'NPI-2', 'state': state.upper(), 'address_purpose': 'LOCATION',
            'postal_code': prefix + '*', 'taxonomy_description': term, 'limit': 200, 'skip': skip,
        })
        rows = fetch('https://npiregistry.cms.hhs.gov/api/?' + query).get('results', [])
        out += rows
        time.sleep(0.15)
        if len(rows) < 200:
            return out
    if len(prefix) < 5:
        return [row for d in '0123456789' for row in npi_prefix(state, prefix + d, term)]
    return out


def npi_state(cache, state):
    found = {}
    for p in STATES[state]:
        prefix = f'{p:03d}'
        rows = cached(cache, f'npi-{state}-{prefix}.json',
                      lambda: [r for term in ('Dent*', 'Dental') for r in npi_prefix(state, prefix, term)])
        for r in rows:
            found[r['number']] = r
    return list(found.values())


def osm_state(cache, state):
    query = (f'[out:json][timeout:110];area["ISO3166-2"="US-{state.upper()}"][admin_level=4]->.a;'
             '(nwr["amenity"="dentist"](area.a);nwr["healthcare"="dentist"](area.a););out center tags;')
    body = urllib.parse.urlencode({'data': query}).encode()
    return cached(cache, f'osm-{state}.json', lambda: fetch('https://overpass-api.de/api/interpreter', body)['elements'])


def listed(cache):
    url, key = os.environ['NEXT_PUBLIC_SUPABASE_URL'], os.environ['NEXT_PUBLIC_SUPABASE_ANON_KEY']

    def rows(path):
        out = []
        while True:
            req = urllib.request.Request(f'{url}/rest/v1/{path}&offset={len(out)}&limit=1000',
                                         headers={'apikey': key, 'Authorization': 'Bearer ' + key})
            with urllib.request.urlopen(req, timeout=120) as res:
                batch = json.load(res)
            out += batch
            if len(batch) < 1000:
                return out

    return cached(cache, 'listed.json', lambda: {
        'clinics': rows('clinics?select=id,name,slug,city_id,address,phone&is_active=eq.true&is_duplicate=eq.false&order=id'),
        'allSlugs': [r['slug'] for r in rows('clinics?select=slug&order=id') if r['slug']],
        'cities': rows('cities?select=id,name,slug,states!inner(slug)&is_active=eq.true&order=id'),
    })


# ---------- tidying ----------

def norm(s):
    return re.sub(r'[^a-z]', '', (s or '').lower())


def digits(phone):
    d = re.sub(r'\D', '', phone or '')
    d = d[1:] if len(d) == 11 and d.startswith('1') else d
    return d if len(d) == 10 and d[0] not in '01' and d[3:] != '0000000' else ''


def pretty_phone(d):
    return f'({d[:3]}) {d[3:6]}-{d[6:]}'


KEEP_UPPER = {'DDS', 'DMD', 'MS', 'MSD', 'MD', 'PHD', 'II', 'III', 'IV', 'USA', 'LA', 'TMJ', 'MPH', 'DR.'}
SMALL = {'of', 'and', 'the', 'for', 'at', 'in', 'on', 'by', 'a', 'an', 'de', 'del'}
# "Smith DDS, A Professional Dental Corporation" -> "Smith DDS"; "Smith Dental Corporation" -> "Smith Dental"
LEGAL = [
    re.compile(r'[\s,.]*\ban?\s+((california|professional|prof\.?|dental|dds|dmd|orthodontic|medical)\s+)*(corporation|corp)\.?$', re.I),
    re.compile(r'[\s,.]*\b((california|professional|prof\.?)\s+)*(corporation|corp|incorporated|inc|llc|l\.l\.c|pllc|llp|ltd|p\.c|pc|a\.p\.c|apc|p\.a|pa)\.?$', re.I),
]


def title(text):
    words = []
    for i, word in enumerate(text.split()):
        bare = word.strip('.,()').upper()
        if bare.replace('.', '') in KEEP_UPPER and bare != 'LA':
            words.append(bare.replace('.', '') + (',' if word.endswith(',') else ''))
            continue
        if i and bare.lower() in SMALL:
            words.append(word.lower())
            continue
        w = re.sub(r"(^|[-/(&.])([a-z])", lambda m: m[1] + m[2].upper(), word.lower())
        w = re.sub(r'\bMc([a-z])', lambda m: 'Mc' + m[1].upper(), w)
        words.append(w)
    return ' '.join(words)


def clean_name(raw):
    name = re.sub(r'\s+', ' ', raw).strip(' ,.')
    for _ in range(3):
        for pattern in LEGAL:
            name = pattern.sub('', name).strip(' ,.-&')
    if name.isupper() or name.islower():
        name = title(name)
    name = re.sub(r'\bD\.?\s?D\.?\s?S\b\.?', 'DDS', name, flags=re.I)
    name = re.sub(r'\bD\.?\s?M\.?\s?D\b\.?', 'DMD', name, flags=re.I)
    return name.strip(' ,')


STREET_WORDS = {'STREET': 'St', 'ST': 'St', 'AVENUE': 'Ave', 'AVE': 'Ave', 'BOULEVARD': 'Blvd', 'BLVD': 'Blvd', 'ROAD': 'Rd',
                'RD': 'Rd', 'DRIVE': 'Dr', 'DR': 'Dr', 'SUITE': 'Ste', 'STE': 'Ste', 'LANE': 'Ln', 'LN': 'Ln', 'COURT': 'Ct',
                'HIGHWAY': 'Hwy', 'HWY': 'Hwy', 'PARKWAY': 'Pkwy', 'PKWY': 'Pkwy', 'PLACE': 'Pl', 'UNIT': 'Unit', 'FLOOR': 'Fl'}


def street(text):
    out = []
    for word in (text or '').replace(',', ' ').split():
        bare = word.strip('.').upper()
        if bare in STREET_WORDS:
            out.append(STREET_WORDS[bare])
        elif re.fullmatch(r'[NSEW]|[NS][EW]', bare):
            out.append(bare)
        elif re.fullmatch(r'\d+(ST|ND|RD|TH)', bare):
            out.append(bare.lower())
        else:
            out.append(title(word) if word.isupper() else word)
    return re.sub(r'\b(Ste|Unit|Fl) \1\b', r'\1', ' '.join(out))


def building(address):
    """(house number, first street word, ZIP) identifies a building."""
    m = re.match(r'\s*(\d+)[A-Za-z]?[\s-]+(.*)', address or '')
    zips = re.findall(r'\b(\d{5})(?:-?\d{4})?\b', address or '')
    if not m or not zips:
        return None
    words = [w for w in re.findall(r'[a-z0-9]+', m[2].lower()) if w not in ('n', 's', 'e', 'w', 'north', 'south', 'east', 'west')]
    return (m[1], words[0], zips[-1]) if words else None


def suite(address):
    m = re.search(r'(?:\bste\b|\bsuite\b|\bunit\b|#)\.?\s*#?\s*([a-z0-9-]+)', (address or '').lower())
    return m[1] if m else ''


GENERIC = {'dental', 'dentistry', 'dentist', 'dds', 'dmd', 'dr', 'the', 'of', 'and', 'family', 'care', 'center', 'group',
           'office', 'smile', 'smiles', 'associates', 'practice', 'clinic', 'inc', 'orthodontics', 'pediatric'}


def name_words(name):
    return {w for w in re.findall(r'[a-z]+', name.lower()) if w not in GENERIC and len(w) > 1}


# ---------- opening hours (OpenStreetMap format) ----------

DAY = {'Su': 0, 'Mo': 1, 'Tu': 2, 'We': 3, 'Th': 4, 'Fr': 5, 'Sa': 6}


def week_from_osm(text):
    """Only plain rules such as "Mo-Fr 09:00-17:00; Sa 09:00-13:00". Anything else is left out."""
    week = [None] * 7
    for rule in filter(None, (r.strip() for r in (text or '').split(';'))):
        if rule.startswith('PH'):
            continue
        m = re.fullmatch(r'((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?,?\s*)+)\s+(off|closed|(\d{1,2}:\d\d)-(\d{1,2}:\d\d))', rule)
        if not m:
            return None
        for part in re.split(r'[,\s]+', m[1].strip(' ,')):
            a, _, b = part.partition('-')
            d = DAY[a]
            while True:
                week[d] = None if m[3] is None else [m[3].zfill(5), m[4].zfill(5)]
                if not b or d == DAY[b]:
                    break
                d = (d + 1) % 7
    return week if any(week) else None


# ---------- candidates ----------

def from_npi(row, state):
    basic = row['basic']
    primary = next((t['code'] for t in row['taxonomies'] if t.get('primary')), None)
    where = next((a for a in row['addresses'] if a['address_purpose'] == 'LOCATION'), None)
    if basic.get('status') != 'A' or primary not in DENTAL or not where or where.get('state') != state.upper():
        return None
    trade = next((o.get('organization_name') for o in row.get('other_names', []) if o.get('type') == 'Doing Business As'), None)
    name = clean_name(trade or basic.get('organization_name') or '')
    phone = digits(where.get('telephone_number'))
    line = street(' '.join(filter(None, [where.get('address_1'), where.get('address_2')])))
    town = title(where.get('city', ''))
    zip5 = (where.get('postal_code') or '')[:5]
    if len(name) < 4 or not phone or not town or not zip5 or not re.match(r'\d', line) or NOT_PRACTICE.search(name) or not_dental(name):
        return None
    specialties = {DENTAL[t['code']] for t in row['taxonomies'] if DENTAL.get(t['code']) and (t.get('primary') or t['code'] == primary)}
    return {'i': 'n' + str(row['number']), 'n': name, 'a': f'{line}, {town}, {state.upper()} {zip5}', 'p': phone,
            't': sorted(specialties), 'u': basic.get('last_updated', ''), 'town': town}


def from_osm(el, state):
    tags = el.get('tags', {})
    name = tags.get('name', '').strip()
    town = tags.get('addr:city', '').strip()
    number, road = tags.get('addr:housenumber'), tags.get('addr:street')
    if len(name) < 4 or not town or not number or not road or NOT_PRACTICE.search(name) or not_dental(name):
        return None
    unit = tags.get('addr:unit') or tags.get('addr:suite')
    line = street(f'{number} {road}' + (f' Ste {unit}' if unit else ''))
    point = el.get('center') or el
    web = tags.get('website') or tags.get('contact:website') or ''
    row = {'i': f"o{el['type'][0]}{el['id']}", 'n': name, 'a': f"{line}, {town}, {state.upper()} {tags.get('addr:postcode', '')[:5]}".strip(),
           'p': digits((tags.get('phone') or tags.get('contact:phone') or '').split(';')[0]), 't': [], 'town': town}
    if web.startswith('http'):
        row['w'] = web
    week = week_from_osm(tags.get('opening_hours'))
    if week:
        row['h'] = week
    if 'lat' in point:
        row['g'] = [round(point['lat'], 5), round(point['lon'], 5)]
    return row if row['p'] or web else None


def main():
    args = argparse.ArgumentParser()
    args.add_argument('--cache', required=True, help='folder for downloaded records')
    args.add_argument('--report', default=os.path.join(ROOT, 'rebuild', 'audit'), help='folder for the audit report')
    args = args.parse_args()
    os.makedirs(args.cache, exist_ok=True)
    os.makedirs(args.report, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)

    have = listed(args.cache)
    with open(os.path.join(ROOT, 'src', 'dir', 'content', 'towns.json')) as f:
        towns = json.load(f)
    cities = {}  # (state, normalised name) -> (display name, slug)
    for c in have['cities']:
        cities[(c['states']['slug'], norm(c['name']))] = (c['name'].strip(), c['slug'])
    for st, rows in towns.items():
        for slug, name in rows:
            cities.setdefault((st, norm(name)), (name, slug))
    by_id = {c['id']: (c['states']['slug'], norm(c['name'])) for c in have['cities']}

    with open(os.path.join(ROOT, 'src', 'dir', 'content', 'town-aliases.json')) as f:
        aliases = json.load(f)

    def city_key(state, town):
        for t in (town, re.sub(r'\s+(Township|Twp|Borough|Boro)$', '', town, flags=re.I)):
            t = aliases.get(state, {}).get(norm(t), t)
            if (state, norm(t)) in cities:
                return (state, norm(t))
        return None

    phones, buildings, existing = set(), collections.defaultdict(list), collections.defaultdict(list)
    hidden = [c for c in have['clinics'] if not_dental(unicodedata.normalize('NFKC', c['name']).strip())]
    skip = {c['id'] for c in hidden}
    with open(os.path.join(args.report, 'listed-but-not-dental.csv'), 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['name', 'page', 'address'])
        w.writerows([c['name'], f"/clinic/{c['slug']}", c['address']] for c in hidden)
    for c in have['clinics']:
        if digits(c['phone']):
            phones.add(digits(c['phone']))
        if building(c['address']):
            buildings[building(c['address'])].append((c['name'], suite(c['address'])))
        # the same rule as the site: the town in the address wins over the stored city link
        key = by_id.get(c['city_id'])
        m = re.search(r',\s*([^,]+),\s*([A-Z]{2})\s+\d{5}', c['address'] or '')
        if m:
            named = city_key(m[2].lower(), m[1].strip())
            key = named or (key if key and key[0] == m[2].lower() else None)
        if key and c['id'] not in skip:
            existing[key].append(c)

    def already(row):
        if row['p'] and row['p'] in phones:
            return True
        b = building(row['a'])
        for name, unit in buildings.get(b, []) if b else []:
            mine = suite(row['a'])
            if not mine or not unit or mine == unit or name_words(name) & name_words(row['n']):
                return True
        return False

    slugs = set(have['allSlugs'])

    def slug_for(name, town):
        base = re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', name.lower().replace("'", ''))).strip('-')[:70]
        for candidate in [base, f"{base}-{re.sub(r'[^a-z0-9]+', '-', town.lower())}"] + [f'{base}-{n}' for n in range(2, 99)]:
            if candidate not in slugs:
                slugs.add(candidate)
                return candidate

    audit, new_towns = {}, collections.Counter()
    for state in STATES:
        npi = npi_state(args.cache, state)
        osm = [r for r in (from_osm(e, state) for e in osm_state(args.cache, state)) if r]
        osm_phone = {r['p']: r for r in osm if r['p']}
        rows, seen_unit, seen_phone = [], set(), set()
        usable = [r for r in (from_npi(x, state) for x in npi) if r]
        usable.sort(key=lambda r: r['u'], reverse=True)  # newest record wins a tie
        for row in usable:
            twin = osm_phone.get(row['p'])
            if row['u'] < FRESH_SINCE and not twin:
                continue
            unit = (building(row['a']), suite(row['a']))
            if already(row) or row['p'] in seen_phone or (unit[0] and unit in seen_unit):
                continue
            if twin:
                for field in ('h', 'w', 'g'):
                    if field in twin:
                        row[field] = twin[field]
            seen_phone.add(row['p'])
            seen_unit.add(unit)
            rows.append(row)
        for row in osm:
            unit = (building(row['a']), suite(row['a']))
            if already(row) or row['p'] and row['p'] in seen_phone or (unit[0] and unit in seen_unit):
                continue
            seen_phone.add(row['p'])
            seen_unit.add(unit)
            rows.append(row)

        kept = []
        for row in rows:
            key = city_key(state, row['town'])
            if not key:
                new_towns[(state, row['town'])] += 1
                continue
            row['s'] = slug_for(row['n'], row['town'])
            row['p'] = pretty_phone(row['p']) if row['p'] else ''
            row.pop('town')
            row.pop('u', None)
            kept.append({k: v for k, v in row.items() if v not in ('', [], None)})
            audit.setdefault(key, [0, 0])[1] += 1
        kept.sort(key=lambda r: r['s'])
        with open(os.path.join(OUT, f'{state}.json'), 'w') as f:
            json.dump(kept, f, separators=(',', ':'), ensure_ascii=False)
        print(f'{state}: {len(npi)} government records, {len(osm)} usable map entries -> {len(kept)} new practices'
              f' ({sum("h" in r for r in kept)} with opening hours)')

    for key, rows in existing.items():
        audit.setdefault(key, [0, 0])[0] = len(rows)
    with open(os.path.join(args.report, 'city-audit.csv'), 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['state', 'city', 'page', 'listed_before', 'added', 'total', 'listed_without_phone', 'listed_without_address'])
        for key in sorted(cities, key=lambda k: (k[0], cities[k][0])):
            name, slug = cities[key]
            before, added = audit.get(key, [0, 0])
            w.writerow([key[0].upper(), name, f'/{key[0]}/{slug}', before, added, before + added,
                        sum(not digits(c['phone']) for c in existing.get(key, [])), sum(not c['address'] for c in existing.get(key, []))])
    with open(os.path.join(args.report, 'towns-without-a-page.csv'), 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['state', 'town', 'practices_found'])
        for (state, town), n in new_towns.most_common():
            w.writerow([state.upper(), town, n])
    print(f'cities audited: {len(cities)}; practices in towns without a page: {sum(new_towns.values())} in {len(new_towns)} towns')


if __name__ == '__main__':
    main()
