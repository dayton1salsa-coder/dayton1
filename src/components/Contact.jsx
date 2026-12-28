import { useState } from 'react'
import './Contact.css'

// Contact (Dec 2026 redesign): centered, one column: quick ways to reach DaytOn1, then a short form. The form still sends through web3forms to Heather's email.
export default function Contact() {
    const [status, setStatus] = useState('') // '', 'sending', 'sent', 'error'

    async function onSubmit(event) {
        event.preventDefault()
        const form = event.target
        const formData = new FormData(form)
        formData.append('access_key', '6602dfd9-8679-4b6d-a590-dbfa355d233a')
        setStatus('sending')
        try {
            const res = await fetch('https://api.web3forms.com/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify(Object.fromEntries(formData)),
            }).then(r => r.json())
            if (!res.success) throw new Error(res.message || 'failed')
            form.reset()
            setStatus('sent')
        } catch {
            setStatus('error')
        }
    }

    return (
        <section className='ct' id='Contact'>
            <h2>Contact us</h2>
            <p className='ct-sub'>Texting is the fastest way to reach us.</p>
            <div className='ct-ways'>
                <a href='sms:+18587522578'><small>Text</small><span>858-752-2578</span></a>
                <a href='mailto:dayton1salsa@gmail.com'><small>Email</small><span>dayton1salsa@gmail.com</span></a>
                <a href='https://www.instagram.com/dayton1salsa/' target='_blank' rel='noreferrer'><small>Instagram</small><span>@dayton1salsa</span></a>
                <a href='https://www.facebook.com/DaytOn1Salsa' target='_blank' rel='noreferrer'><small>Facebook</small><span>DaytOn1 Salsa</span></a>
            </div>
            <form className='ct-form' onSubmit={onSubmit}>
                <p className='ct-or'>Or send us a message</p>
                <div className='ct-row'>
                    <input type='text' name='name' placeholder='Name' aria-label='Name' autoComplete='name' required />
                    <input type='tel' name='phone' placeholder='Phone' aria-label='Phone' autoComplete='tel' required />
                </div>
                <input type='email' name='email' placeholder='Email' aria-label='Email' autoComplete='email' required />
                <textarea name='message' rows='5' placeholder='Your message' aria-label='Message' required />
                <button type='submit' disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send message'}</button>
                {status === 'sent' && <p className='ct-note ok' role='status'>Thanks! Your message was sent. We&rsquo;ll get back to you soon.</p>}
                {status === 'error' && <p className='ct-note bad' role='alert'>Your message didn&rsquo;t send. Please text us at 858-752-2578.</p>}
            </form>
        </section>
    )
}
