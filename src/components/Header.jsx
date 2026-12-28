import { NavLink, Link } from 'react-router-dom'
import { useState } from 'react'
import './Header.css'
import dayton1Logo from '../assets/Dayton1-Logo.png'
import { useChoreo } from '../hooks/useChoreo'
import { buildSchedule } from '../schedule'

// Gold notice bar at the top of every page (Dec 2026 redesign). It writes itself from
// Choreo: Heather's announcement (Settings in Choreo), canceled classes and when next
// month's classes start. Nothing to edit here; it hides when there's nothing to say.
function noticeText(s) {
    if (!s) return ''
    const parts = []
    if (s.announcement) parts.push(s.announcement.trim().replace(/([^.!?])$/, '$1.'))
    const off = s.reminder || s.cancellationNote
    if (off) parts.push(`${off}.`)
    if (s.reminder && s.nextMonthStarts && s.firstClass) parts.push(`${s.month} classes start ${s.firstClass}.`)
    return parts.join(' ')
}

const LINKS_LEFT = [['/Classes', 'Classes'], ['/Events', 'Events']]
const LINKS_RIGHT = [['/Instructors', 'Instructors'], ['/FAQs', 'FAQs']]

export default function Header() {
    const [open, setOpen] = useState(false)
    const { data } = useChoreo()
    const notice = noticeText(buildSchedule(data))
    const close = () => { setOpen(false); window.scroll(0, 0) }
    const link = ([to, label]) => <NavLink key={to} to={to} className='hd-link' onClick={close}>{label}</NavLink>

    return (
        <header className='hd-wrap'>
            {notice && <div className='hd-notice' role='status'>{notice}</div>}
            <div className='hd'>
                <nav className='hd-nav hd-left' aria-label='Main'>{LINKS_LEFT.map(link)}</nav>
                <Link to='/' className='hd-logo' onClick={close}><img src={dayton1Logo} alt='DaytOn1 Salsa, home' /></Link>
                <nav className='hd-nav hd-right' aria-label='More'>{LINKS_RIGHT.map(link)}</nav>
                <button type='button' className='hd-menu' aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? 'Close' : 'Menu'}</button>
            </div>
            {open && (
                <nav className='hd-drawer' aria-label='Menu'>
                    {[['/', 'Home'], ...LINKS_LEFT, ...LINKS_RIGHT].map(link)}
                    <Link to='/Classes#register' className='hd-buy' onClick={() => setOpen(false)}>Buy a pass</Link>
                </nav>
            )}
        </header>
    )
}
