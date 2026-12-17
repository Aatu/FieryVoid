#!/usr/bin/env python3
"""Copies 3D system positions (ships.json "systems") between ship classes that share a model.

Setting each weapon's place on the model is slow, and many classes share one hull (the Hyperion
variants, the G'Quan family...). This fills the gaps from the classes of the same model that have
positions set:

- only weapons and hangars (the positions the ship editor is used for);
- never overwrites a position a class already has;
- section by section (primary, front, aft, port, starboard), pairing a target's systems with a
  source's in this order:
    1. same weapon, same arc ("exact"),
    2. same arc, another weapon: the same mount ("arc"; hangars pair only with hangars),
    3. the rest by order, only when both have the same number left in that section ("order": a guess);
- a target with several sources takes, per system, the best pairing (then the source with most positions);
- a spot is used no more often on the target than on the source it comes from.

The classes' systems come from the local server's gamelobbyloader.php, the same data the lobby and
the ship editor use, so the Docker server must be running. It logs in as a local test account
(player1 / "password" by default; tests/client/data dumps). Replies are cached in --cache.

    python3 scripts/copy-system-positions.py            # report and write ships.json
    python3 scripts/copy-system-positions.py --dry-run  # report only
    python3 scripts/copy-system-positions.py --verbose  # each copied and missing system

Then look at the "arc" and "order" ones in the ship editor (Manage system locations).
"""
import argparse
import collections
import gzip
import http.cookiejar
import json
import os
import sys
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHIPS_JSON = os.path.join(ROOT, 'source/public/img/3d/ships.json')
SECTIONS = {0: 'primary', 1: 'front', 2: 'aft', 3: 'port', 4: 'starboard'}
QUALITY = ['exact', 'arc', 'order']
NOT_PLACED = ('jumpEngine', 'ReloadRack', 'cnC', 'RammingAttack')  # have weapon-like fields, but no mount


def fetch_factions(base, user, password, cache):
    """{faction: gamelobbyloader.php reply}, from the cache folder or the local server."""
    os.makedirs(cache, exist_ok=True)
    jar = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
    logged_in = False

    def read(response):
        body = response.read()
        return gzip.decompress(body) if body[:2] == b'\x1f\x8b' else body

    def login():
        opener.open(base + '/index.php').read()
        opener.open(base + '/index.php', urllib.parse.urlencode({'user': user, 'pass': password}).encode()).read()

    login()
    factions = json.loads(read(opener.open(base + '/getFactions.php')))
    replies = {}
    for faction in factions:
        name = faction if isinstance(faction, str) else faction.get('name') or faction.get('faction')
        path = os.path.join(cache, name.replace('/', '_') + '.json')
        if os.path.exists(path):
            replies[name] = json.load(open(path))
            continue
        request = urllib.request.Request(base + '/gamelobbyloader.php', json.dumps({'faction': name}).encode(),
                                         {'Content-Type': 'application/json', 'Accept-Encoding': 'gzip'})
        reply = json.loads(read(opener.open(request)))
        if isinstance(reply, dict) and reply.get('error'):
            sys.exit(f'gamelobbyloader.php: {reply["error"]} (is {user} / its password right?)')
        json.dump(reply, open(path, 'w'))
        replies[name] = reply
        print(f'  fetched {name}', file=sys.stderr)
    return replies


def class_systems(replies, wanted):
    """{phpclass: [system]} for the wanted classes: id, name, section, arc (360 as 0), weapon."""
    out = {}
    for reply in replies.values():
        for ships in reply.values():
            for ship in (ships.values() if isinstance(ships, dict) else ships):
                c = ship.get('phpclass')
                if c not in wanted or c in out:
                    continue
                systems = ship['systems'].values() if isinstance(ship['systems'], dict) else ship['systems']
                out[c] = []
                for x in systems:
                    a, b = x.get('startArc'), x.get('endArc')
                    if a is not None and b is not None and not (a == 0 and b == 360):
                        a, b = a % 360, b % 360
                    weapon = ('firingModes' in x or 'range' in x) and x['name'] not in NOT_PLACED
                    if weapon or x['name'] == 'hangar':
                        out[c].append({'id': x['id'], 'name': x['name'], 'loc': x['location'], 'arc': [a, b]})
    return out


def match(families, systems, ships):
    """({class: {id: position}} to add, {class: [(quality|'missing', id, name, section, source, source id, source name)]})."""
    add, report = {}, collections.defaultdict(list)
    pairing = (('exact', lambda a, b: a['name'] == b['name'] and a['arc'] == b['arc']),
               ('arc', lambda a, b: a['arc'] == b['arc'] and (a['name'] == 'hangar') == (b['name'] == 'hangar')))
    for classes in families.values():
        sources = [k for k in classes if ships[k].get('systems') and k in systems]
        if not sources:
            continue
        for t in classes:
            if t not in systems:
                print(f'  {t}: not in any faction\'s ships, skipped', file=sys.stderr)
                continue
            own = ships[t].get('systems') or {}
            best = {}
            for s in sources:
                if s == t:
                    continue
                placed = ships[s]['systems']
                for loc in {x['loc'] for x in systems[t]} | {x['loc'] for x in systems[s]}:
                    left_a = [x for x in systems[s] if x['loc'] == loc]
                    left_b = [x for x in systems[t] if x['loc'] == loc]
                    pairs = []
                    for quality, ok in pairing:
                        for a in list(left_a):
                            b = next((b for b in left_b if ok(a, b)), None)
                            if b:
                                pairs.append((quality, a, b))
                                left_a.remove(a)
                                left_b.remove(b)
                    rest_a = [a for a in left_a if a['name'] != 'hangar']
                    rest_b = [b for b in left_b if b['name'] != 'hangar']
                    if rest_a and len(rest_a) == len(rest_b):
                        pairs += [('order', a, b) for a, b in zip(rest_a, rest_b)]
                    for quality, a, b in pairs:
                        position = placed.get(str(a['id']))
                        if position is None or str(b['id']) in own:
                            continue
                        rank = (QUALITY.index(quality), -len(placed))
                        if b['id'] not in best or rank < best[b['id']][0]:
                            best[b['id']] = (rank, position, s, a)
            # best pairings first; a spot is used no more often than in the source it comes from (a source
            # may stack systems on one spot, as the Katoc's front guns): a chain of copies (A to B, then B
            # to C) would otherwise put two systems on a spot meant for one
            used = collections.Counter(tuple(p) for p in own.values())
            chosen = {}
            for i, c in sorted(best.items(), key=lambda item: item[1][0]):
                spot = tuple(c[1])
                allowed = sum(1 for p in ships[c[2]]['systems'].values() if tuple(p) == spot)
                if used[spot] < allowed:
                    used[spot] += 1
                    chosen[i] = c
            best = chosen
            for x in systems[t]:
                if str(x['id']) in own:
                    continue
                if x['id'] in best:
                    (q, _), position, s, a = best[x['id']]
                    add.setdefault(t, {})[str(x['id'])] = position
                    report[t].append((QUALITY[q], x['id'], x['name'], SECTIONS.get(x['loc']), s, a['id'], a['name']))
                else:
                    report[t].append(('missing', x['id'], x['name'], SECTIONS.get(x['loc']), None, None, None))
    return add, report


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--base', default='http://localhost')
    parser.add_argument('--user', default='player1')
    parser.add_argument('--password', default='password')
    parser.add_argument('--cache', default=os.path.join(ROOT, 'tests/shipPositionCache'),
                        help='where the factions\' ship data is kept (delete it after changing ship classes)')
    parser.add_argument('--dry-run', action='store_true', help='report only, do not write ships.json')
    parser.add_argument('--verbose', action='store_true', help='list each copied and missing system')
    args = parser.parse_args()

    ships = json.load(open(SHIPS_JSON))
    by_model = collections.defaultdict(list)
    for k, v in ships.items():
        if isinstance(v, dict) and v.get('model'):
            by_model[v['model']].append(k)
    families = {m: ks for m, ks in by_model.items() if len(ks) > 1}
    wanted = {k for ks in families.values() for k in ks}

    systems = class_systems(fetch_factions(args.base, args.user, args.password, args.cache), wanted)
    add, report = match(families, systems, ships)

    for model, classes in sorted(families.items()):
        if not any(report.get(t) for t in classes):
            continue
        print(model.split('/')[-1])
        for t in classes:
            counts = collections.Counter(r[0] for r in report.get(t, []))
            print(f'  {t:24} had {len(ships[t].get("systems") or {}):2}   exact {counts["exact"]:2}  arc {counts["arc"]:2}'
                  f'  order {counts["order"]:2}  still missing {counts["missing"]:2}')
            if args.verbose:
                for q, i, name, section, s, si, sname in report.get(t, []):
                    print(f'      {q:7} {section:9} {name} {i}' + (f'  <- {s} {sname} {si}' if s else ''))
    total = sum(len(p) for p in add.values())
    if args.dry_run or not total:
        print(f'{total} positions to copy into {len(add)} classes' + (' (dry run: nothing written)' if total else ''))
        return
    for t, positions in add.items():
        merged = dict(ships[t].get('systems') or {}, **positions)
        ships[t]['systems'] = {k: merged[k] for k in sorted(merged, key=int)}
    # the ship editor's own format (ShipEditorSaving.php: PHP's pretty print)
    open(SHIPS_JSON, 'w').write(json.dumps(ships, indent=4) + '\n')
    print(f'{total} positions copied into {len(add)} classes (ships.json)')


if __name__ == '__main__':
    main()
