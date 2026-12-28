// Groups the pass cards by night (Dec 2026), so the list reads like a menu instead of
// nine long names: Drop-in, Monday nights, Thursday nights, then everything else.
// Names come from Choreo; inside a group the night and place are left out of the card
// ("Monday Night Bachata Only Month Pass at On Par Entertainment" -> "Bachata only").
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const tidy = (s) => s.replace(/\s{2,}/g, ' ').replace(/^[\s:,-]+|[\s:,-]+$/g, '').trim()
const sentence = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/\b(Only|And|Month|Night|Pass)\b/g, (w) => w.toLowerCase()) : s

function shortName(name, dayName, placeName) {
    let s = name
    if (dayName) s = s.replace(new RegExp(`\\b${dayName}s?\\s+nights?\\b`, 'i'), '').replace(new RegExp(`\\b${dayName}s?\\b`, 'i'), '')
    if (placeName) s = s.replace(new RegExp(`\\s*at\\s+${placeName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'), '')
    s = s.replace(/\bmonth\s+pass\b/i, '').replace(/\bnight\s+(?=dance)/i, '')
    s = tidy(s)
    return s ? sentence(s) : name
}

// places: [{ name, days: ['Mondays', ...] }] from the schedule (where each night is).
export function groupPasses(passes, places = []) {
    const placeFor = (day) => places.find((p) => p.days.some((d) => d.startsWith(day)))?.name || ''
    const groups = []
    const add = (key, title, sub, pass, label, detail, perk) => {
        let g = groups.find((x) => x.key === key)
        if (!g) groups.push(g = { key, title, sub, items: [] })
        g.items.push({ ...pass, short: label, detail, perk })
    }
    for (const p of passes) {
        const name = p.label || ''
        if (/drop[\s-]?in/i.test(name)) {
            // "Drop-In (2 classes in 1 night)" -> "2 classes in 1 night"; "(1 class for 1 night)" -> "1 class"
            const inner = name.match(/\(([^)]+)\)/)?.[1]
            add('dropin', 'Drop-in', 'One night', p, inner ? sentence(tidy(inner.replace(/\bfor 1 night\b/i, ''))) : name)
            continue
        }
        const day = DAYS.find((d) => new RegExp(`\\b${d}s?\\b`, 'i').test(name))
        const others = DAYS.filter((d) => d !== day && new RegExp(`\\b${d}s?\\b`, 'i').test(name))
        if (day && !others.length && !/both locations|all (dance )?classes/i.test(name)) {
            const place = placeFor(day)
            // Month passes for a night include the DaytOn1 "Fin de mes" social (Dec 2026), except dance practices
            add(day, `${day} nights`, place, p, shortName(name, day, place), '', /practice/i.test(name) ? '' : 'Includes the Fin de mes social')
            continue
        }
        // Everything else (an all-access pass): its name before "(" or " - ", the rest as a line under it.
        const cut = name.search(/\s*[-–(]/)
        const title = cut > 3 ? tidy(name.slice(0, cut)) : name
        const detail = cut > 3 ? tidy(name.slice(cut).replace(/^[\s\-–(]+|\)\s*:?$/g, '')) : ''
        add('other', groups.some((g) => g.key !== 'dropin') ? 'All access' : 'Passes', '', p, title, detail && detail.charAt(0).toUpperCase() + detail.slice(1))
    }
    const order = ['dropin', ...DAYS, 'other']
    return groups.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
}
