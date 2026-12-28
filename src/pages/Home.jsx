import './Home.css'
import { Link } from 'react-router-dom'
import { useChoreo, useChoreoPasses, useChoreoEvents } from '../hooks/useChoreo'
import { buildSchedule } from '../schedule'
import { groupPasses } from '../pass-groups'
import heroImg from '../assets/home/hero.jpg'
import aboutImg from '../assets/home/c3.jpg'
import p1 from '../assets/home/c2.jpg'
import p2 from '../assets/home/tim.jpg'
import p3 from '../assets/home/g2.jpg'
import p4 from '../assets/home/rj.jpg'
import p5 from '../assets/home/c1.jpg'
import heatherImg from '../assets/home/hh.jpg'
import davidImg from '../assets/home/dh.jpg'
import rjImg from '../assets/home/rjh.jpg'
import brianImg from '../assets/home/bh.jpg'

// Homepage (Dec 2026 redesign). Schedule, notice, passes and events all come from Choreo,
// so Heather keeps editing them there. Only the instructor blurbs and the "first time" tips
// are written here.

const PASS_PHOTOS = [p1, p2, p3, p4, p5, aboutImg]

const TEAM = [
    { name: 'Heather Sommer', role: 'Owner / Creative Director', img: heatherImg, bio: '' },
    { name: 'David Sommer', role: 'Instructor', img: davidImg, bio: 'Part of the Latin dance scene for over 10 years. A key member of The Get Down and organizer of Bachata Nights REMXD.' },
    { name: 'Ricky "RJ" Williams', role: 'Instructor', img: rjImg, bio: 'Dancing since 2017 and teaching since 2021 with DaytOn1 & Salsannati. A professional musician who brings musicality to the floor.' },
    { name: 'Brian Lugo', role: 'Instructor', img: brianImg, bio: '' },
]

const buyLink = (id) => `/Classes?pass=${encodeURIComponent(id)}#register`
const top = () => window.scroll(0, 0)

// One tile per price inside each night ("Bachata only or Salsa only" when they cost the same);
// all-access passes get a wide gold tile.
function passTiles(passes, places) {
    const tiles = []
    for (const g of groupPasses(passes, places)) {
        if (g.key === 'dropin') {
            g.items.forEach(p => tiles.push({ key: p.id, tag: 'Drop-in', name: p.short, price: p.amount, to: buyLink(p.id) }))
        } else if (g.key === 'other') {
            g.items.forEach(p => tiles.push({ key: p.id, tag: p.short, name: p.detail || p.description || '', price: p.amount, to: buyLink(p.id), wide: true }))
        } else {
            const byPrice = []
            g.items.forEach(p => {
                const same = byPrice.find(b => b.price === p.amount)
                if (same) same.items.push(p); else byPrice.push({ price: p.amount, items: [p] })
            })
            const night = g.title.replace(/s? nights?$/i, '')
            byPrice.forEach(b => tiles.push({
                key: b.items.map(p => p.id).join('-'),
                tag: `${night} month pass`,
                name: [b.items.map(p => p.short).join(' or '), g.sub].filter(Boolean).join(', '),
                price: b.price,
                to: b.items.length === 1 ? buyLink(b.items[0].id) : '/Classes#register',
            }))
        }
    }
    let n = 0
    return tiles.map(t => ({ ...t, img: t.wide ? heroImg : PASS_PHOTOS[n++ % PASS_PHOTOS.length] }))
}

export default function Home() {
    const { data } = useChoreo()
    const schedule = buildSchedule(data)
    const { passes, loading: passesLoading } = useChoreoPasses()
    const { events } = useChoreoEvents()
    const upcoming = events.filter(e => !e.canceled).slice(0, 3)
    const tiles = schedule ? passTiles(passes, schedule.places) : []
    const firstClass = passes.find(p => /drop[\s-]?in/i.test(p.label) && /\b1 class\b/i.test(p.label))
        || passes.filter(p => /drop[\s-]?in/i.test(p.label)).sort((a, b) => a.amount - b.amount)[0]
    const nights = (schedule?.blocks || []).map(b => b.day).map(d => d.slice(0, -1))
    const where = (schedule?.places || []).map(pl => `${pl.days.map(d => d.slice(0, -1)).join(' & ')} nights at ${pl.name}`)

    return (
        <div className='home'>
            <section className='home-hero'>
                <img src={heroImg} alt='DaytOn1 Salsa dancers' className='home-hero-img' />
                <div className='home-hero-text'>
                    <h1>Salsa &amp; Bachata in Dayton</h1>
                    {where.length > 0 && <p>{where.join('. ')}.</p>}
                </div>
            </section>
            <nav className='home-quick' aria-label='On this page'>
                <a href='#schedule'>Class schedule</a>
                <a href='#passes'>Prices</a>
                <a href='#first-time'>First time?</a>
                <Link to='/Events' onClick={top}>Events</Link>
                <Link to='/Classes#register' className='gold'>Buy a pass</Link>
            </nav>

            {schedule && schedule.blocks.length > 0 && (
                <section className='home-sec' id='schedule'>
                    <h2>{schedule.month} classes</h2>
                    <p className='home-sub'>Classes run in monthly cycles. Check this page for any changes.</p>
                    {(schedule.reminder || schedule.cancellationNote) && (
                        <p className='home-remind'>Reminder: {(schedule.reminder || schedule.cancellationNote).replace(/^No/, 'no')}</p>
                    )}
                    <div className='home-days'>
                        {schedule.blocks.map(b => (
                            <div className='home-day' key={b.weekday}>
                                <h3>{b.day.slice(0, -1)} nights</h3>
                                {b.dates && <div className='home-dates'>{b.dates}</div>}
                                {b.place && <div className='home-place'>{[b.place.name, b.place.address].filter(Boolean).join(', ')}</div>}
                                {b.rows.map((r, i) => (
                                    <div className='home-row' key={i}><span>{r.time}</span><b>{r.title}</b></div>
                                ))}
                            </div>
                        ))}
                    </div>
                    {schedule.specialEvents.length > 0 && (
                        <div className='home-special'>
                            {schedule.specialEvents.map(e => <p key={e.id}><b>{e.title}:</b> {e.name}, {e.time}</p>)}
                        </div>
                    )}
                </section>
            )}

            <section className='home-sec home-first' id='first-time'>
                <h2>First time here?</h2>
                <p className='home-sub'>No experience and no partner needed.</p>
                <ul>
                    {nights[0] && <li><b>Beginners:</b> we recommend dropping in on the first {nights[0]} of the month.</li>}
                    <li><b>Come alone or with friends.</b> We rotate throughout the class so everyone gets to practice with a partner.</li>
                    <li><b>Shoes:</b> any comfortable shoe with a smooth sole, so you can turn easily.</li>
                </ul>
                <Link className='home-btn' to={firstClass ? buyLink(firstClass.id) : '/Classes#register'}>
                    {firstClass ? `Try your first class, $${firstClass.amount}` : 'Try your first class'}
                </Link>
            </section>

            <section className='home-sec' id='passes'>
                <h2>Class passes</h2>
                <p className='home-sub'>Pay online with a credit card, Venmo or PayPal.</p>
                {passesLoading && <div className='home-tiles'>{[0, 1, 2].map(i => <div key={i} className='home-tile loading' />)}</div>}
                {!passesLoading && tiles.length === 0 && <p className='home-sub'>Passes are not on sale right now. Text us and we&rsquo;ll help.</p>}
                <div className='home-tiles'>
                    {tiles.map(t => (
                        <Link key={t.key} to={t.to} className={`home-tile ${t.wide ? 'wide' : ''}`}>
                            <img src={t.img} alt='' loading='lazy' />
                            <span className='home-tag'>{t.tag}</span>
                            <span className='home-name'>{t.name}</span>
                            <span className='home-foot'><span className='home-price'>${t.price}</span><span className='home-buy'>{t.to.includes('?pass=') ? 'Buy now' : 'See options'}</span></span>
                        </Link>
                    ))}
                </div>
            </section>

            {upcoming.length > 0 && (
                <section className='home-sec' id='events'>
                    <h2>Upcoming events</h2>
                    <p className='home-sub'>&nbsp;</p>
                    <div className='home-events'>
                        {upcoming.map(e => {
                            const inner = (
                                <>
                                    {e.photo ? <img src={e.photo} alt='' loading='lazy' /> : <span className='home-ev-blank' />}
                                    <span className='home-ev-text'>
                                        <b>{e.title}</b>
                                        <span>{e.date.replace(/, \d{4}$/, '')}{e.time ? `, ${e.time}` : ''}</span>
                                        {e.status && <em>{e.status}</em>}
                                    </span>
                                </>
                            )
                            const b = e.button
                            if (b?.external) return <a key={e.id} href={b.url} target='_blank' rel='noreferrer' className='home-ev'>{inner}</a>
                            if (b?.url) return <a key={e.id} href={b.url} className='home-ev'>{inner}</a>
                            return <Link key={e.id} to='/Events' onClick={top} className='home-ev'>{inner}</Link>
                        })}
                    </div>
                    <Link className='home-more' to='/Events' onClick={top}>All events</Link>
                </section>
            )}

            <section className='home-about' style={{ backgroundImage: `url(${aboutImg})` }}>
                <div>
                    <h2>About us</h2>
                    <p>DaytOn1 Salsa strives to bring people together, share our love for Latin dance and grow the dance community.</p>
                </div>
            </section>

            <section className='home-sec'>
                <h2>Meet the instructors</h2>
                <div className='home-team'>
                    {TEAM.map(t => (
                        <div key={t.name}>
                            <img src={t.img} alt={t.name} loading='lazy' />
                            <h3>{t.name}</h3>
                            <div className='home-role'>{t.role}</div>
                            {t.bio ? <p>{t.bio}</p> : <p className='soon'>Bio coming soon.</p>}
                        </div>
                    ))}
                </div>
                <Link className='home-more' to='/Instructors' onClick={top}>Read full bios</Link>
            </section>
        </div>
    )
}
