// Step 1 of paying: build the PayPal order ON THE SERVER with the real prices.
// Choreo prices everything (passes and merch), holds the order and reserves the
// merch stock. The browser only says what's in the cart, never how much it costs.
//
// Body: { buyer: {name, email, phone},
//         people: [{ firstName, lastName, phone, email, passId }],
//         merch:  [{ productId, sizeId, quantity }] }      (Choreo ids)
// Returns { id } (the PayPal order id), { free: true, orderId } when there's nothing to pay, or { error }.
import { randomUUID } from 'node:crypto'
import { PP_BASE, json, missingSettings, paypalToken, choreo, money } from '../lib/shared.js'

export const handler = async (event) => {
    if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' })
    const missing = missingSettings(['PP_CLIENT', 'PP_SECRET', 'CHOREO_URL', 'CHOREO_SLUG', 'CHOREO_WEBSITE_KEY'])
    if (missing.length) return json(500, { error: 'Payments are not set up yet (missing settings: ' + missing.join(', ') + ').' })

    try {
        const { buyer = {}, people = [], merch = [] } = JSON.parse(event.body || '{}')
        if (!Array.isArray(people) || !Array.isArray(merch) || (people.length === 0 && merch.length === 0)) {
            return json(400, { error: 'Your order is empty.' })
        }
        if (people.length > 20 || merch.length > 20) return json(400, { error: 'Too many items in one order.' })
        for (const m of merch) {
            const qty = parseInt(m.quantity, 10)
            if (!(qty >= 1 && qty <= 20)) return json(400, { error: 'Bad quantity.' })
        }

        // No email (H07): email is optional on Heather's forms, but Choreo files every order
        // under an email. Use one built from their phone number AND name instead, e.g.
        // 9375551234.maria-lopez@no-email.invalid. The same person always lands on the same
        // student record, and two people sharing one phone (a couple, a parent and kid) each
        // keep their own record and passes. ".invalid" is a reserved ending: nothing is ever
        // delivered there, and nobody can sign in with it.
        const noEmailId = (phone, name) => {
            const digits = String(phone || '').replace(/\D/g, '').slice(-10)
            const who = String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
                .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
            return digits.length === 10 && who ? `${digits}.${who}@no-email.invalid` : ''
        }
        const typedEmail = String(buyer.email || '').trim()
        const buyerEmail = typedEmail || noEmailId(buyer.phone || people[0]?.phone, buyer.name)
        if (!buyerEmail) return json(400, { error: 'Please enter an email, or your name and a 10 digit phone number.' })
        const personName = p => `${String(p.firstName || '').trim()} ${String(p.lastName || '').trim()}`.trim()

        // 1. Choreo prices the cart and holds the order (and the merch stock).
        const r = await choreo('/api/website/prepare', {
            buyer: { name: String(buyer.name || '').trim(), email: buyerEmail, phone: buyer.phone || '' },
            people: people.map(p => ({
                name: personName(p),
                // No email: each person gets their own phone + name record, so their pass is theirs.
                email: String(p.email || '').trim() || noEmailId(p.phone, personName(p)),
                phone: p.phone || '',
                pass_id: p.passId
            })),
            merch: merch.map(m => ({ product_id: m.productId, variant_id: m.sizeId || null, quantity: parseInt(m.quantity, 10) }))
        })
        if (!r.ok) {
            return json(r.status === 409 ? 409 : 400, {
                error: r.data.error || 'Could not start the order. Please refresh and try again.',
                waiverUrl: r.data.waiver_url || null
            })
        }
        // $0 order (a free pass, or a member discount that covers it all): Choreo has
        // already given the passes. There's nothing to pay, so no PayPal order.
        if (r.data.free || r.data.total_cents === 0) return json(200, { free: true, orderId: r.data.order_id })

        const lines = (r.data.lines || []).map(l => ({
            name: `${l.name}${l.holder_name ? ` - ${l.holder_name}` : ''}`.slice(0, 127),
            unit_amount: { currency_code: 'USD', value: money(l.unit_price_cents) },
            quantity: String(l.quantity),
            category: l.kind === 'merch' ? 'PHYSICAL_GOODS' : 'DIGITAL_GOODS'
        }))

        // 2. The PayPal order for exactly Choreo's total. custom_id links it back to Choreo.
        const total = money(r.data.total_cents)
        // Pre-fill PayPal with what they already typed on our form (email + name), so they
        // don't type it again on PayPal's login or "pay with card" screen (H06).
        const payerEmail = typedEmail || String(people[0]?.email || '').trim() // never the no-email placeholder
        const fullName = String(buyer.name || `${people[0]?.firstName || ''} ${people[0]?.lastName || ''}`).trim()
        const [givenName, ...rest] = fullName.split(/\s+/)
        const payer = {}
        if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payerEmail) && payerEmail.length <= 254) payer.email_address = payerEmail
        if (givenName) payer.name = { given_name: givenName.slice(0, 140), ...(rest.length ? { surname: rest.join(' ').slice(0, 140) } : {}) }

        const token = await paypalToken()
        const res = await fetch(`${PP_BASE}/v2/checkout/orders`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'PayPal-Request-Id': randomUUID() },
            body: JSON.stringify({
                intent: 'CAPTURE',
                purchase_units: [{
                    description: 'DaytOn1 Salsa Order',
                    custom_id: r.data.order_id,
                    amount: { currency_code: 'USD', value: total, breakdown: { item_total: { currency_code: 'USD', value: total } } },
                    items: lines
                }],
                ...(Object.keys(payer).length ? { payer } : {})
            })
        })
        const order = await res.json()
        if (!res.ok || !order.id) return json(502, { error: 'PayPal could not start the payment. Please try again.' })
        return json(200, { id: order.id })
    } catch (err) {
        console.error('create-paypal-order failed', err)
        return json(500, { error: 'Could not start the payment. Please try again.' })
    }
}
