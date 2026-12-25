"""Search landing pages for raidernationgolfclub.com (Dec 17 2026).

The club app (index.html) draws its pages with JavaScript, so Google sees very little of it.
These plain pages give Google something to rank for the searches that bring new members:
chapters by area, the Raider Cup, events, interviews and the club itself.

Facts here come only from the club app's own data (PLANS, EVENTS, LEAD_X, SPONS_X, INTERVIEWS).
Change a fact there and here together. Run: python3 build_seo.py
"""
import datetime, json, re, html, os

SITE = "https://raidernationgolfclub.com"
JOIN = "/?join=1&utm_source=google&utm_medium=organic&utm_campaign="
LOGO = SITE + "/assets/logo/ross-ball-static.svg"
HERO = SITE + "/assets/old-site/2026/06/IMG_5442-hero.webp"
MAIL = "ross@raidernationgolfclub.com"   # the address already public on the policy pages
SAME_AS = ["https://www.instagram.com/raidernationgolfclub",
           "https://www.youtube.com/channel/UCyuXLkzVfgOfWT8elXYeeyQ"]
ORG = {"@type": "SportsOrganization", "@id": SITE + "/#club", "name": "Raider Nation Golf Club",
       "alternateName": "RNGC", "url": SITE + "/", "logo": LOGO, "sport": "Golf", "foundingDate": "2019",
       "description": "A national golf club for Raiders fans, with chapters in Southern California, Northern California and Nevada.",
       "sameAs": SAME_AS}

LEADERS = {
    "ross": ("Ross Ricks", "Club President", "/assets/old-site/2026/06/ROSS-PREZ-NATIONAL-324x324.webp"),
    "duran": ("Jason Duran", "Northern California Chapter President", "/assets/old-site/2026/06/JASON-BT2-324x324.webp"),
    "garrison": ("Jason Garrison", "Las Vegas and Nevada Chapter President", "/assets/old-site/2026/06/JG-VEGAS-BT-324x324.webp"),
}
PERKS = "an official GHIN handicap, a custom laser-engraved bag tag, members-only events and tournaments"

CHAPTERS = [
    dict(slug="so-cal", short="SoCal", name="Southern California", price=125, assoc="SCGA", lead="ross",
         title="Raiders Fan Golf Club in Southern California | SoCal Chapter",
         desc="Join the SoCal chapter of Raider Nation Golf Club, the golf club for Raiders fans. $125 a year: official GHIN handicap, laser bag tag, members-only events and SCGA team play.",
         h1="Southern California chapter",
         intro="Raiders fans from Los Angeles, Orange County and across Southern California play club events together and carry an official handicap.",
         area="Los Angeles, Orange County and the rest of Southern California"),
    dict(slug="nor-cal", short="NorCal", name="Northern California", price=125, assoc="NCGA", lead="duran",
         title="Raiders Fan Golf Club in Northern California | NorCal Chapter",
         desc="Join the NorCal chapter of Raider Nation Golf Club, the golf club for Raiders fans. $125 a year: official GHIN handicap, laser bag tag, members-only events and NCGA team play.",
         h1="Northern California chapter",
         intro="The NorCal chapter brings Raiders fans from the Bay Area and across Northern California together on the golf course, with an official handicap and members-only events.",
         area="the Bay Area and the rest of Northern California"),
    dict(slug="nevada", short="Nevada", name="Nevada", price=125, assoc="NGA", lead="garrison",
         title="Raiders Fan Golf Club in Las Vegas | Nevada Chapter",
         desc="Join the Las Vegas and Nevada chapter of Raider Nation Golf Club. $125 a year: official GHIN handicap, laser bag tag, NGA team play and rivalry scrambles at Chimera Golf Club in Henderson.",
         h1="Las Vegas and Nevada chapter",
         intro="The Nevada chapter is home for Raiders fans in Las Vegas, Henderson and across Nevada. Its rivalry scrambles at Chimera Golf Club in Henderson pit Raider Nation against fans of the other team.",
         area="Las Vegas, Henderson and the rest of Nevada"),
]

EVENTS = [  # newest first; mirrors EVENTS in index.html
    dict(name="Raider Cup 2027", start="2027-05-28", end="2027-05-30", when="May 28 to 30, 2027",
         where="Monterey Bay, California", courses="Carmel Valley Ranch, Poppy Hills (Pebble Beach) and Bayonet Black Horse",
         price="$975 per player", chapter="National",
         note="4 rounds, 3 polos, a hat and prizes. The field is capped at 32 players.", url="/raider-cup/",
         geo=("Monterey", "CA")),
    dict(name="RNGC vs The 12th Man Golf Club", start="2026-11-14", when="November 14, 2026",
         where="Chimera Golf Club, Henderson, Nevada", price="$175 per player ($700 per foursome)", chapter="Nevada",
         note="4-man scramble with playoffs, 8:00 am shotgun start. Golf, cart, giveaways, prizes for the top 2 teams and a taco bar after party. Raiders and Seahawks fans welcome."),
    dict(name="RNGC vs The Red Kingdom Golf Club", start="2026-10-03", when="October 3, 2026",
         where="Chimera Golf Club, Henderson, Nevada", price="$160 per player", chapter="Nevada",
         note="4-man scramble with playoffs, 8:00 am shotgun start. Raiders and Chiefs fans welcome."),
    dict(name="Raider Cup 2026", start="2026-05-22", end="2026-05-24", when="May 22 to 24, 2026",
         where="St. George, Utah", courses="Copper Rock, Coral Canyon, Sand Hollow and Sky Mountain",
         chapter="National", note="The club's signature trip, powered by Woodson Bourbon Whiskey."),
]

INTERVIEWS = [
    ("Jzl6c1z3H9Y", "Charles Woodson talks golf, Raiders legacy and Lake Tahoe"),
    ("RSqMjjuzWA8", "Derek Carr in Lake Tahoe: golf, the Raiders and life after football"),
    ("lT_1-HuLAfo", "Rich Eisen talks Raiders, Jets and golf at Edgewood Tahoe"),
    ("XXqf9MVxXLM", "Mervyn Fernandez on the Bay Area rivalry and Alumni Weekend"),
    ("T6cvMTRLq0I", "Matt Leinart talks Raiders, USC and golf at Lake Tahoe"),
    ("PU1tMFodGiQ", "Ray Romano talks golf and Raiders hopes at Edgewood Tahoe"),
    ("9AuhZ22Fqt4", "Carson Daly talks golf and his love for the Raiders"),
    ("UJqjaeqE62w", "Dylan Dreyer talks golf and weather at Edgewood"),
    ("HkRwaS3zIoY", "Big Sloan talks Raiders, Long Beach and golf at Cherry Park"),
    ("y1_enhJEKeU", "Mellow Man Ace on music, golf and Raider Nation"),
]

SPONSORS = [
    ("Woodson Bourbon Whiskey", "Presenting sponsor of the Raider Cup.", "https://woodsonwhiskey.com"),
    ("Chimera Golf Club", "Henderson, NV. Home course for the Las Vegas chapter scrambles.", "https://chimeragolfclub.com"),
    ("Alpha Team Golf", "Club sponsor.", ""),
    ("Black Sunday Brand", "Club sponsor. Raiders fan apparel.", "https://blacksundayshop.com"),
    ("Surf City Sound", "Club partner. Audio, lighting and video.", "https://surfcitysound.com"),
]

NAV = [("/", "Club app"), ("/about/", "About"), ("/so-cal/", "SoCal"), ("/nor-cal/", "NorCal"), ("/nevada/", "Las Vegas"),
       ("/national/", "National"), ("/raider-cup/", "Raider Cup"), ("/events/", "Events"),
       ("/interviews/", "Interviews"), ("/faq/", "FAQ")]

e = html.escape
CSS = re.search(r"<style>(.*?)</style>", open("privacy/index.html").read(), re.S).group(1)
CSS = re.sub(r"/\*.*?\*/", "", CSS, count=1) + """
.hero{border-radius:16px;overflow:hidden;margin:6px 0 14px;aspect-ratio:16/7;background:#16191e center/cover}
.cta{display:inline-block;margin:6px 8px 6px 0;padding:12px 18px;border-radius:12px;background:var(--silver);color:#0a0b0d;font-weight:700;text-decoration:none}
.cta.ghost{background:none;border:1px solid var(--line);color:var(--text)}
.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin:10px 0}
.card h3{margin:0 0 4px;font:800 20px/1.15 'Barlow Condensed',sans-serif;text-transform:uppercase;letter-spacing:.02em}
.card p{margin:4px 0}.muted{color:var(--muted);font-size:15px}
.lead2{display:flex;gap:14px;align-items:center}.lead2 img{width:72px;height:72px;border-radius:50%;object-fit:cover;flex:none}
.vids{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.vids a{display:block;text-decoration:none;color:var(--text)}.vids img{width:100%;border-radius:12px;aspect-ratio:16/9;object-fit:cover}
nav.top{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:15px;margin:0 0 6px}
nav.top a[aria-current]{color:var(--text);font-weight:700;text-decoration:none}
"""


def page(slug, title, desc, h1, body, ld, img=None):
    url = f"{SITE}/{slug}/"
    graph = [ORG, {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Raider Nation Golf Club", "item": SITE + "/"},
        {"@type": "ListItem", "position": 2, "name": h1, "item": url}]}] + ld
    nav = "".join(f'<a href="{h}"{" aria-current=page" if h == "/" + slug + "/" else ""}>{t}</a>' for h, t in NAV)
    og = img or HERO
    doc = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Raider Nation Golf Club">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{og}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/assets/app/favicon-48.png?v=ross1">
<link rel="stylesheet" href="/assets/fonts/fonts.css">
<style>{CSS}</style>
<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False)}</script>
</head>
<body><div class="wrap">
<header><img src="/assets/logo/ross-ball-static.svg" alt="Raider Nation Golf Club logo"><div class="t"><b>Raider Nation</b><span>Golf Club for Raiders fans</span></div><a class="home" href="{JOIN}{slug}">Join the club</a></header>
<nav class="top" aria-label="Club pages">{nav}</nav>
<main>
<h1>{e(h1)}</h1>
{body}
</main>
<nav class="pol" aria-label="Club info"><a href="/faq/">FAQ</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a><a href="/store-policy/">Store policy</a><a href="https://www.instagram.com/raidernationgolfclub">Instagram</a><a href="https://www.youtube.com/channel/UCyuXLkzVfgOfWT8elXYeeyQ">YouTube</a></nav>
</div></body></html>
"""
    os.makedirs(slug, exist_ok=True)
    open(f"{slug}/index.html", "w").write(doc)
    return slug


def lead_card(key):
    n, role, img = LEADERS[key]
    return f'<div class="card lead2"><img src="{img}" alt="{e(n)}" loading="lazy"><div><h3>{e(n)}</h3><p class="muted">{e(role)}</p></div></div>'


def event_ld(ev):
    d = {"@type": "SportsEvent", "name": ev["name"], "startDate": ev["start"], "endDate": ev.get("end", ev["start"]),
         "eventStatus": "https://schema.org/EventScheduled", "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
         "description": ev["note"], "organizer": {"@id": SITE + "/#club"}, "sport": "Golf",
         "location": {"@type": "Place", "name": ev["where"], "address": {"@type": "PostalAddress",
                      "addressLocality": ev["geo"][0], "addressRegion": ev["geo"][1], "addressCountry": "US"}},
         "image": [SITE + "/assets/flyers/raider-cup-2027.jpg"], "url": SITE + ev["url"]}
    if "Woodson" in ev.get("note", "") or ev["name"].startswith("Raider Cup"):
        d["sponsor"] = {"@type": "Organization", "name": "Woodson Bourbon Whiskey", "url": "https://woodsonwhiskey.com"}
    d["offers"] = {"@type": "Offer", "price": "975", "priceCurrency": "USD", "url": SITE + ev["url"],
                   "availability": "https://schema.org/LimitedAvailability"}
    return d


def event_card(ev):
    bits = [f'<b>{e(ev["when"])}</b> · {e(ev["where"])}']
    if ev.get("courses"): bits.append(e(ev["courses"]))
    if ev.get("price"): bits.append(e(ev["price"]))
    more = f' <a href="{ev["url"]}">Details</a>' if ev.get("url") else ""
    return f'<div class="card"><h3>{e(ev["name"])}</h3><p class="muted">{" · ".join(bits)}</p><p>{e(ev["note"])}{more}</p></div>'


built = []
TODAY = datetime.date.today().isoformat()   # rebuild after an event so it moves to Past events
UPCOMING = [ev for ev in EVENTS if ev.get("end", ev["start"]) >= TODAY]
PAST = [ev for ev in EVENTS if ev not in UPCOMING]


def event_lists(chapters):
    out = ""
    for head, evs in (("Coming up", UPCOMING), ("Past events", PAST)):
        cards = "".join(event_card(ev) for ev in evs if ev["chapter"] in chapters)
        out += f"<h2>{head}</h2>\n{cards}\n" if cards else ""
    return out.rstrip("\n")


# chapter pages (old site addresses that Google already knows)
for c in CHAPTERS:
    faq = [
        (f"How much does it cost to join the {c['name']} chapter?",
         f"Chapter membership is ${c['price']} a year."),
        (f"What do {c['name']} chapter members get?",
         f"Members get {PERKS}, and team play in sanctioned {c['assoc']} events."),
        (f"Who runs the {c['name']} chapter?", f"{LEADERS[c['lead']][0]}, {LEADERS[c['lead']][1]}."),
        ("How do I join?", "Tap Join the club, pick your chapter, add your name and email, and pay. Your sign-in for the club app comes right after."),
    ]
    body = f"""<div class="lead"><p>{e(c['intro'])}</p></div>
<p><a class="cta" href="{JOIN}{c['slug']}">Join the {e(c['short'])} chapter, ${c['price']}/yr</a><a class="cta ghost" href="/events/">See events</a></p>
<h2>What you get</h2>
<ul><li>Official GHIN handicap</li><li>Custom laser-engraved bag tag</li><li>Members-only events and tournaments</li><li>Team play in sanctioned {c['assoc']} events</li><li>The club app: scorecards, club leaderboard, chapter cup, club chat and event sign-ups</li></ul>
<h2>Who it's for</h2>
<p>Raiders fans who golf, in {e(c['area'])}. Live somewhere else? The <a href="/national/">National membership</a> is $75 a year.</p>
<h2>Chapter leader</h2>
{lead_card(c['lead'])}
{event_lists((c['short'], 'National'))}
<h2>Questions</h2>
{''.join(f'<h3>{e(q)}</h3><p>{e(a)}</p>' for q, a in faq)}
<p><a class="cta" href="{JOIN}{c['slug']}">Join the {e(c['short'])} chapter</a></p>"""
    ld = [{"@type": "Offer", "name": f"{c['name']} chapter membership (annual)", "price": str(c["price"]), "priceCurrency": "USD",
           "url": f"{SITE}/{c['slug']}/", "seller": {"@id": SITE + "/#club"}},
          {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}]
    built.append(page(c["slug"], c["title"], c["desc"], c["h1"], body, ld))

# national
body = f"""<div class="lead"><p>No chapter near you? National membership is for Raiders fans anywhere. Join the club, follow the events and play when Raider Nation Golf Club comes to your area.</p></div>
<p><a class="cta" href="{JOIN}national">Join National, $75/yr</a><a class="cta ghost" href="/raider-cup/">The Raider Cup</a></p>
<h2>Chapters</h2>
<p>Live in California or Nevada? A chapter membership ($125 a year) adds an official GHIN handicap, a laser bag tag and local team play.</p>
<ul><li><a href="/so-cal/">Southern California chapter</a></li><li><a href="/nor-cal/">Northern California chapter</a></li><li><a href="/nevada/">Las Vegas and Nevada chapter</a></li></ul>
<h2>Start a chapter</h2>
<p>Want a chapter in your city? Send the idea from the <a href="{JOIN}national">join page</a>. It goes to club president Ross Ricks, who replies by email.</p>
{lead_card('ross')}"""
ld = [{"@type": "Offer", "name": "National membership (annual)", "price": "75", "priceCurrency": "USD",
       "url": SITE + "/national/", "seller": {"@id": SITE + "/#club"}}]
built.append(page("national", "National Membership | Raider Nation Golf Club for Raiders Fans Anywhere",
                  "Raiders fan who golfs but no chapter nearby? National membership in Raider Nation Golf Club is $75 a year. Follow club events, the Raider Cup and play when we come to your area.",
                  "National membership", body, ld))

# raider cup
rc = EVENTS[0]
body = f"""<img class="hero" src="/assets/flyers/raider-cup-2027.jpg" alt="Raider Cup 2027 flyer: May 28 to 30, Monterey Bay, $975 per player" style="aspect-ratio:auto;width:100%">
<div class="lead"><p>The Raider Cup is the club's signature golf trip. Raider Cup 2027 is May 28 to 30, 2027 in Monterey Bay, California. The Raider Cup's presenting sponsor is Woodson Bourbon Whiskey.</p></div>
<h2>Raider Cup 2027 at a glance</h2>
<ul><li><b>Dates:</b> May 28 to 30, 2027</li><li><b>Courses:</b> Carmel Valley Ranch, Poppy Hills in Pebble Beach, and Bayonet Black Horse</li>
<li><b>Entry:</b> $975 per player</li><li><b>Includes:</b> 4 rounds, 3 polos, a hat and prizes</li><li><b>Field:</b> capped at 32 players</li></ul>
<p><a class="cta" href="{JOIN}raider-cup">Join the club to play</a><a class="cta ghost" href="/events/">All events</a></p>
<h2>Past Raider Cups</h2>
{event_card(EVENTS[3])}
<h2>Presenting sponsor</h2>
<p><a href="https://woodsonwhiskey.com">Woodson Bourbon Whiskey</a>. Want your brand in front of Raider Nation? See <a href="/about/#sponsors">sponsors</a>.</p>"""
built.append(page("raider-cup", "Raider Cup 2027 Golf Trip | Monterey Bay, May 28-30 | Raider Nation Golf Club",
                  "Raider Cup 2027: May 28-30 in Monterey Bay at Carmel Valley Ranch, Poppy Hills (Pebble Beach) and Bayonet Black Horse. $975 includes 4 rounds, 3 polos, a hat and prizes. 32 players.",
                  "Raider Cup 2027", body, [event_ld(rc)], img=SITE + "/assets/flyers/raider-cup-2027.jpg"))

# events
body = f"""<div class="lead"><p>Golf tournaments, rivalry scrambles and trips for Raiders fans. Members sign up in the club app.</p></div>
<h2>Coming up</h2>
{''.join(event_card(ev) for ev in UPCOMING)}
<p class="muted">More chapter events are posted in the club app first.</p>
<p><a class="cta" href="{JOIN}events">Join to get event invites</a></p>
<h2>Past events</h2>
{''.join(event_card(ev) for ev in PAST)}"""
built.append(page("events", "Raiders Fan Golf Tournaments and Events | Raider Nation Golf Club",
                  "Golf tournaments and trips for Raiders fans: the Raider Cup 2027 in Monterey Bay and rivalry scrambles at Chimera Golf Club in Henderson, Las Vegas.",
                  "Club events and tournaments", body, [event_ld(ev) for ev in UPCOMING if ev.get("geo")]))

# interviews (old address Google already knows)
vids = "".join(f'<a href="https://www.youtube.com/watch?v={v}"><img src="https://i.ytimg.com/vi/{v}/hqdefault.jpg" alt="{e(t)}" loading="lazy"><b>{e(t)}</b></a>' for v, t in INTERVIEWS)
body = f"""<div class="lead"><p>Raiders legends and famous fans on the golf course with Raider Nation Golf Club, including Charles Woodson, Derek Carr, Rich Eisen, Ray Romano and Carson Daly.</p></div>
<div class="vids">{vids}</div>
<p style="margin-top:18px"><a class="cta" href="https://www.youtube.com/channel/UCyuXLkzVfgOfWT8elXYeeyQ">More on YouTube</a><a class="cta ghost" href="{JOIN}interviews">Join the club</a></p>"""
ld = [{"@type": "ItemList", "name": "Raider Nation Golf Club interviews", "itemListElement": [
    {"@type": "ListItem", "position": i + 1, "url": f"https://www.youtube.com/watch?v={v}", "name": t} for i, (v, t) in enumerate(INTERVIEWS)]}]
built.append(page("interviews", "Charles Woodson, Derek Carr and More Raiders Golf Interviews | Raider Nation Golf Club",
                  "Watch Raider Nation Golf Club interviews with Charles Woodson, Derek Carr, Rich Eisen, Ray Romano, Carson Daly and more Raiders legends and famous fans on the golf course.",
                  "Interviews", body, ld))

# about
sp = "".join(f'<div class="card"><h3>{e(n)}</h3><p>{e(w)}{f" <a href={chr(34)}{u}{chr(34)}>Website</a>" if u else ""}</p></div>' for n, w, u in SPONSORS)
body = f"""<div class="lead"><p>We are a national club for everything Raiders, travel and golf. We connect members with Raiders alumni, celebrities and one-of-a-kind experiences through our events and our videos. Join us as we follow our team around the country and tee it up everywhere we go.</p></div>
<p class="muted">Established 2019.</p>
<p><a class="cta" href="{JOIN}about">Join the club</a><a class="cta ghost" href="/faq/">FAQ</a></p>
<h2>Chapters</h2>
<ul><li><a href="/so-cal/">Southern California</a></li><li><a href="/nor-cal/">Northern California</a></li><li><a href="/nevada/">Las Vegas and Nevada</a></li><li><a href="/national/">National (anywhere)</a></li></ul>
<h2>Club leaders</h2>
{lead_card('ross')}{lead_card('duran')}{lead_card('garrison')}
<p>Questions? Email <a href="mailto:{MAIL}">{MAIL}</a>.</p>
<h2 id="sponsors">Sponsors and partners</h2>
<p><a class="cta" href="/?sponsor=1">Sponsor the club</a></p>
<p>Or email <a href="mailto:{MAIL}?subject=Sponsoring%20Raider%20Nation%20Golf%20Club">{MAIL}</a>.</p>
{sp}"""
built.append(page("about", "About Raider Nation Golf Club | Raiders, Travel and Golf Since 2019",
                  "Raider Nation Golf Club is a national golf club for Raiders fans, est. 2019, with chapters in SoCal, NorCal and Nevada, the Raider Cup, celebrity interviews and club sponsors.",
                  "About the club", body, []))

print("built:", built)
