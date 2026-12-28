// Turns Choreo's class list into what the Classes page shows:
// "Mondays · Nov 2, 9, 16, 23", "(No class Nov 30)", the class times, and
// one-off events. Heather edits classes in Choreo; this page follows.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays']
// From this day of the month, the page shows next month's schedule.
const SHOW_NEXT_FROM_DAY = 20
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const localDate = (iso, tz) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
const localTime = (iso, tz) => new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(new Date(iso))

// "8:30-10:30pm" (Heather's style); "11:30am-1:00pm" when it crosses noon.
function timeRange(startIso, minutes, tz) {
    const parts = (iso) => {
        const [t, ap] = localTime(iso, tz).split(' ')
        return { t, ap: (ap || '').toLowerCase() }
    }
    const a = parts(startIso)
    if (!minutes) return `${a.t}${a.ap}`
    const b = parts(new Date(Date.parse(startIso) + minutes * 60000).toISOString())
    return a.ap === b.ap ? `${a.t}-${b.t}${b.ap}` : `${a.t}${a.ap}-${b.t}${b.ap}`
}

// 28 -> "28th", 21 -> "21st", 2 -> "2nd", 13 -> "13th"
function ordinal(n) {
    const v = n % 100
    return n + (v >= 11 && v <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'))
}
// "Dec. 28th", "May 4th"
const longDay = (d) => {
    const mon = SHORT[Number(d.slice(5, 7)) - 1]
    return `${mon}${mon === 'May' ? '' : '.'} ${ordinal(Number(d.slice(8)))}`
}

// "18:30" -> "6:30" (evening classes, like the old page); mornings keep "AM".
function clock(hhmm) {
    const [h, m] = hhmm.split(':').map(Number)
    const h12 = ((h + 11) % 12) + 1
    return `${h12}:${String(m).padStart(2, '0')}${h < 12 ? ' AM' : ''}`
}
function joinDays(list) {
    return list.length <= 1 ? (list[0] || '') : `${list.slice(0, -1).join(', ')} & ${list[list.length - 1]}`
}

export function buildSchedule(data) {
    if (!data) return null
    const tz = data.studio?.timezone || 'America/New_York'
    const weekly = data.weekly || []
    const today = localDate(new Date().toISOString(), tz) // "2026-11-09"
    let [y, m] = today.split('-').map(Number)

    const canceledDays = new Set((data.canceled_classes || []).filter(c => c.weekly).map(c => localDate(c.starts_at, tz)))
    const weekdays = [...new Set(weekly.map(w => w.weekday))].sort()
    const datesIn = (yy, mm) => {
        const n = new Date(Date.UTC(yy, mm, 0)).getUTCDate()
        const out = []
        for (let d = 1; d <= n; d++) {
            if (weekdays.includes(new Date(Date.UTC(yy, mm - 1, d)).getUTCDay())) {
                out.push(`${yy}-${String(mm).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
            }
        }
        return out
    }
    // Show next month once this month's classes are all over, or from the 20th on
    // (students are deciding on next month's pass by then).
    let dates = datesIn(y, m)
    let reminder = ''
    if (weekdays.length && (!dates.some(d => d >= today) || Number(today.slice(8)) >= SHOW_NEXT_FROM_DAY)) {
        // Classes still canceled this month: "No classes Monday, Dec. 28th" (shown as a reminder).
        const offLeft = dates.filter(d => d >= today && canceledDays.has(d))
        if (offLeft.length) {
            const dayOf = (d) => DAYS[new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8))).getUTCDay()].slice(0, -1)
            reminder = `No classes ${offLeft.map(d => `${dayOf(d)}, ${longDay(d)}`).join(' & ')}`
        }
        m = m === 12 ? 1 : m + 1
        y = m === 1 ? y + 1 : y
        dates = datesIn(y, m)
    }
    // "Jan. 4", like Heather writes it (May stays "May 4").
    const pretty = (d) => { const mon = SHORT[Number(d.slice(5, 7)) - 1]; return `${mon}${mon === 'May' ? '' : '.'} ${Number(d.slice(8))}` }
    const held = dates.filter(d => !canceledDays.has(d))
    const off = dates.filter(d => canceledDays.has(d))
    // "Nov 2", "Nov 9", "Nov 16" -> "Nov 2, 9, 16"
    const shortList = (list) => list.length ? `${list[0]}${list.length > 1 ? ', ' + list.slice(1).map(x => x.split(' ')[1]).join(', ') : ''}` : ''
    const datesList = shortList(held.map(pretty))

    const monthKey = `${y}-${String(m).padStart(2, '0')}`
    const events = (data.classes || []).filter(c => !c.weekly && localDate(c.starts_at, tz).startsWith(monthKey)).map(c => ({
        id: c.id,
        title: pretty(localDate(c.starts_at, tz)),
        name: c.title,                                        // "End of the month social"
        time: timeRange(c.starts_at, c.duration_min, tz),     // "8:30-10:30pm" (shown under the name)
        description: `${c.title} ${localTime(c.starts_at, tz)}${c.duration_min ? ` - ${localTime(new Date(Date.parse(c.starts_at) + c.duration_min * 60000).toISOString(), tz)}` : ''}`
    }))

    // Class times, per weekday (most studios: one night a week).
    const blocks = weekdays.map(wd => ({
        weekday: wd,
        day: DAYS[wd],
        rows: weekly.filter(w => w.weekday === wd).map(w => ({ time: clock(w.start_time), title: w.title })),
        dates: shortList(held.filter(d => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8))).getUTCDay() === wd).map(pretty)),
        place: weekly.find(w => w.weekday === wd && w.location)?.location || null
    }))

    // Every place classes happen (e.g. Mondays at one studio, Tuesdays at another).
    const places = []
    for (const b of blocks) {
        if (!b.place) continue
        const same = places.find(p => p.name === b.place.name)
        if (same) same.days.push(b.day)
        else places.push({ ...b.place, days: [b.day] })
    }

    const place = weekly.find(w => w.location)?.location || (data.classes || []).find(c => c.location)?.location || null
    return {
        month: MONTHS[m - 1],
        dayName: joinDays(weekdays.map(d => DAYS[d])),
        datesList,
        // "No classes Dec. 28th" / "No classes Dec. 21st & 28th"
        cancellationNote: off.length ? `No classes ${joinDays(off.map((d, i) => (i === 0 ? longDay(d) : ordinal(Number(d.slice(8))))))}` : '',
        reminder, // this month's last canceled classes, once next month is showing
        // "Monday, Jan. 4th": the next class night that isn't canceled (for the notice bar)
        firstClass: (() => { const d = held.find(x => x >= today); return d ? `${DAYS[new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8))).getUTCDay()].slice(0, -1)}, ${longDay(d)}` : '' })(),
        // "January" classes start date in the same style, only once the month has switched over
        nextMonthStarts: dates[0] > today,
        announcement: data.studio?.announcement || '',
        specialEvents: events,
        blocks,
        place,
        places
    }
}
