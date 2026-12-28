import './Home.css'
import { Link } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import { useChoreo, useChoreoPasses, useChoreoEvents } from '../hooks/useChoreo'
import { buildSchedule } from '../schedule'
import { groupPasses } from '../pass-groups'
import heroVideo from '../assets/home/hero-video.mp4'
import heroPoster from '../assets/home/hero-poster.jpg'
import monVideo from '../assets/home/night-mon.mp4'
import monPoster from '../assets/home/night-mon.jpg'
import thuVideo from '../assets/home/night-thu.mp4'
import thuPoster from '../assets/home/night-thu.jpg'
import aboutImg from '../assets/home/festival.jpg'
import passFountain from '../assets/home/fountain.jpg'
import passSocial from '../assets/home/onpar-social.jpg'
import passOnParGroup from '../assets/home/onpar-group.jpg'
import passEleganceClass from '../assets/home/elegance-class.jpg'
import passThursday from '../assets/home/thursday-class.jpg'
import passElegancePractice from '../assets/home/elegance-practice.jpg'
import p3 from '../assets/home/g2.jpg'
import p4 from '../assets/home/rj.jpg'
import heatherImg from '../assets/home/hh.jpg'
import davidImg from '../assets/home/dh.jpg'
import rjImg from '../assets/home/rjh.jpg'
import brianImg from '../assets/home/bh.jpg'
import level1Img from '../assets/home/noel.jpg'

// Homepage (Dec 2026 redesign). Schedule, notice, passes and events all come from Choreo,
// so Heather keeps editing them there. Only the instructor blurbs and the "first time" tips
// are written here.

// In tile order: drop-ins (any night), Monday passes (photos taken at On Par), Thursday passes (stills from the
// Thursday class video at Elegance in Dance), so each pass shows the place it's for.
const PASS_PHOTOS = [passFountain, passThursday, passSocial, passOnParGroup, passEleganceClass, passElegancePractice]

const TEAM = [
    { name: 'Heather Sommer', role: 'Owner / Creative Director', img: heatherImg, bio: '' },
    { name: 'David Sommer', role: 'Instructor', img: davidImg, bio: 'Part of the Latin dance scene for over 10 years. A key member of The Get Down and organizer of Bachata Nights REMXD.' },
    { name: 'Ricky "RJ" Williams', role: 'Instructor', img: rjImg, bio: 'Dancing since 2017 and teaching since 2021 with DaytOn1 & Salsannati. A professional musician who brings musicality to the floor.' },
    { name: 'Brian Lugo', role: 'Instructor', img: brianImg, bio: '' },
]

// Short silent clips per class night (Dec 2026): Heather & Lamar at On Par (Mondays),
// a Thursday class at Elegance in Dance. Keyed by weekday (0 = Sunday).
const NIGHT_VIDEOS = { 1: { src: monVideo, poster: monPoster }, 4: { src: thuVideo, poster: thuPoster } }

// Plays only while it's on screen (saves phone data); people with reduced motion get the still.
function LoopVideo({ src, poster }) {
    const ref = useRef(null)
    useEffect(() => {
        const v = ref.current
        if (!v || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
        const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause() }, { threshold: 0.25 })
        io.observe(v)
        return () => io.disconnect()
    }, [])
    return <video ref={ref} className='home-day-video' src={src} poster={poster} muted loop playsInline preload='none' aria-hidden='true' />
}

// Same levels as the Classes page
const LEVELS = [
    { n: 'Level 1', name: 'Beginner', text: 'Dancers with little to no experience', img: level1Img },
    { n: 'Level 2', name: 'Beyond the Basics', text: 'Dancers with 1-2 years of experience', img: p3 },
    { n: 'Level 3', name: 'Team Experience', text: 'For advanced dancers with 3 years or more experience', img: p4 },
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
                perk: b.items.every(p => p.perk) ? b.items[0].perk : '',
                price: b.price,
                to: b.items.length === 1 ? buyLink(b.items[0].id) : '/Classes#register',
            }))
        }
    }
    let n = 0
    return tiles.map(t => ({ ...t, img: t.wide ? null : PASS_PHOTOS[n++ % PASS_PHOTOS.length] }))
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
            {/* Top: a short silent clip from Heather's "Are you ready?" video (Dec 2026). It's a phone
                (vertical) video, so on computers it sits on the right with the title on the left. */}
            <section className='home-hero'>
                <img src={heroPoster} alt='' className='home-hero-glow' aria-hidden='true' />
                <img src={heroPoster} alt='DaytOn1 Salsa dancers at a social' className='home-hero-still' />
                <video className='home-hero-video' src={heroVideo} poster={heroPoster} autoPlay muted loop playsInline preload='auto' aria-hidden='true' />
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
                            <div className={`home-day ${NIGHT_VIDEOS[b.weekday] ? 'has-video' : ''}`} key={b.weekday}>
                                {NIGHT_VIDEOS[b.weekday] && <LoopVideo {...NIGHT_VIDEOS[b.weekday]} />}
                                <div className='home-day-text'>
                                <h3>{b.day.slice(0, -1)} nights</h3>
                                {b.dates && <div className='home-dates'>{b.dates}</div>}
                                {b.place && <div className='home-place'>{[b.place.name, b.place.address].filter(Boolean).join(', ')}</div>}
                                {b.rows.map((r, i) => (
                                    <div className='home-row' key={i}><span>{r.time}</span><b>{r.title}</b></div>
                                ))}
                                </div>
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

            <section className='home-sec' id='levels'>
                <h2>Our levels</h2>
                <p className='home-sub'>Classes run at the same time for different levels, so you can always find your spot.</p>
                <div className='home-levels'>
                    {LEVELS.map(l => (
                        <div className='home-level' key={l.n}>
                            <img src={l.img} alt='' loading='lazy' />
                            <span className='home-tag'>{l.n}</span>
                            <b>{l.name}</b>
                            <span className='home-level-text'>{l.text}</span>
                        </div>
                    ))}
                </div>
            </section>

            <section className='home-sec' id='passes'>
                <h2>Class passes</h2>
                <p className='home-sub'>Pay online with a credit card, Venmo or PayPal.</p>
                {passesLoading && <div className='home-tiles'>{[0, 1, 2].map(i => <div key={i} className='home-tile loading' />)}</div>}
                {!passesLoading && tiles.length === 0 && <p className='home-sub'>Passes are not on sale right now. Text us and we&rsquo;ll help.</p>}
                <div className='home-tiles'>
                    {tiles.map(t => (
                        <Link key={t.key} to={t.to} className={`home-tile ${t.wide ? 'wide' : ''}`}>
                            {t.img && <img src={t.img} alt='' loading='lazy' />}
                            <span className='home-tag'>{t.tag}</span>
                            <span className='home-name'>{t.name}{t.perk && <em className='home-perk'>{t.perk}</em>}</span>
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
