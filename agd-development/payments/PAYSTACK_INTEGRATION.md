# Paystack Integration — Future Ordering Phase

**Do not activate payments in V1.** Displaying food and prices does not require payment integration. This design is included now so a future checkout is not bolted on insecurely.

## 1. Required decisions before implementation

- Who is the merchant of record: the university, each canteen, or the platform operator?
- Does Paystack support the intended split/subaccount settlement model for the business and onboarding status?
- Who bears transaction fees?
- How are refunds, cancellations, partial fulfilment and failed orders handled?
- Does an order become accepted before or after payment?
- How are canteen payouts reconciled and reported?
- Are orders pickup-only initially, or is delivery included?
- What is the support process when payment succeeds but an order is not fulfilled?

Do not assume the platform can collect for multiple independent canteens and pay them out without confirming Paystack account configuration, compliance and settlement requirements.

## 2. Secure payment flow

```text
Customer confirms cart
       |
       v
Backend validates items, canteen, current prices and order policy
       |
       v
Backend creates pending order + immutable item snapshots
       |
       v
Backend initializes Paystack transaction (secret key server-side)
       |
       v
Frontend opens Paystack checkout using returned access code/URL
       |
       v
Paystack sends signed webhook to backend
       |
       v
Backend verifies signature + transaction status/reference/amount/currency
       |
       v
Idempotent state transition: payment verified -> order paid/accepted
```

The browser callback is only a user-experience signal. Never fulfil an order because the browser says payment succeeded.

## 3. Backend endpoints (future)

- `POST /payments/initialize`: authenticated user submits cart intent; server loads canonical menu prices and computes total; creates order and payment attempt; initializes Paystack.
- `POST /payments/paystack/webhook`: accepts raw body, verifies Paystack signature, records event idempotently, acknowledges quickly, processes event.
- `GET /orders/{orderId}`: returns only the owner's order or authorized canteen/admin view.
- `POST /orders/{orderId}/cancel`: enforces cancellation policy and initiates refund workflow if applicable.
- `POST /payments/verify/{reference}`: optional server-side verification fallback; must not trust client-provided amount.

## 4. Payment invariants

- Amount is calculated on the server from trusted current prices.
- Store amount in integer kobo; Paystack amount is supplied in the currency's subunit.
- Each transaction has a unique unpredictable reference.
- Persist the reference before redirecting/opening checkout.
- Verify the reference belongs to the authenticated user's pending order.
- Check provider transaction status, reference, amount and currency.
- Verify webhook signature using the raw request body and the current Paystack signing method documented for the account.
- Handle duplicate webhook deliveries idempotently.
- Never fulfil twice; use a transaction/atomic state transition and processed-event record.
- Keep payment attempt, order and fulfilment states separate.
- Never store PAN, CVV or raw card data.
- Do not log secret keys or sensitive payment payloads.

## 5. Suggested state model

Order: `pending_payment -> paid -> accepted -> preparing -> ready_for_pickup -> completed` with controlled branches to `cancelled`, `rejected`, `refund_pending`, `refunded`.

Payment attempt: `initialized -> pending -> success | failed | abandoned | reversed | refunded`.

A payment success does not automatically mean the canteen has accepted or fulfilled the order. Model that distinction explicitly.

## 6. Webhook handling

- Read raw body before JSON parsing if required by the signature verification method.
- Validate the signature using constant-time comparison.
- Validate event type and payload shape.
- Persist a deduplication key/event record.
- Return HTTP 200 promptly after durable acceptance; queue or process bounded work after acknowledgement.
- Make processing safe to retry.
- Monitor failed events and provide reconciliation against Paystack's transaction verification endpoint.
- Treat callback and webhook arrival order as nondeterministic.

## 7. Test scenarios

Successful payment; user closes checkout; failed card; delayed bank transfer; duplicate webhook; invalid signature; correct signature but wrong amount; wrong currency; unknown reference; payment success after order cancellation; refund success/failure; webhook timeout/retry; two simultaneous checkout attempts for same cart.
