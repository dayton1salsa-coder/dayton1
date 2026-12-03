import './FAQs.css'
import React from 'react'
import SingleFAQ from '../components/SingleFAQ'
import { faqData } from '../components/FAQData'
import { useChoreo } from '../hooks/useChoreo'

// FAQs come from Choreo (Settings > FAQs on your website), so Heather edits them
// herself. Until Choreo has some (or if it can't be reached), the list built into
// the site is shown, so the page is never empty.
export default function FAQs() {
    const { data, loading } = useChoreo()
    const fromChoreo = Array.isArray(data?.faqs) && data.faqs.length > 0
    const faqs = fromChoreo ? data.faqs : loading ? [] : faqData

    return (
        <div className="faqs-page">
            <div className='faqs-header'>
                <h2>
                    FAQs
                </h2>
            </div>
            <div className='faqs-content' aria-busy={loading}>
                {faqs.map((faq) => (
                    <SingleFAQ key={faq.id} question={faq.question} answer={faq.answer} />
                ))}
            </div>
        </div>
    );
}
