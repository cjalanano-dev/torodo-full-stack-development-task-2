# Bug log

Write one row per bug you fixed. A "bug" is one root cause; one complaint can point to two bugs,
and two complaints can point to the same bug.

| # | Complaint(s) | Symptom (what people saw) | Root cause (file, function, why it was wrong) | Fix | Test that proves it |
| --- | --- | --- | --- | --- | --- |
| 1 | C5 | Customers typing `+91`, `91`, `0`, or hyphens in their phone number got `400 INVALID_PHONE`. | `src/phone.js`, `normalisePhone`: only stripped spaces and did not strip hyphens or leading `+91`, `91` (12 digits), or `0` (11 digits). | Strip spaces and hyphens, then strip leading `+91`, `91` (when 12 digits), or `0` (when 11 digits) before checking `/^[6-9]\d{9}$/`. | `test/holds.test.js`: "one phone number may hold at most 2 slots at a time, however it is written" |
| 2 | C2 | Vijay Nagar's 23:00 slot on Friday/Saturday was missing. | `src/slots.js`, `openHours`: only read `venue.closes` and ignored `venue.lateClose`. | Use `venue.lateClose.closes` when `weekdayOf(date)` is in `venue.lateClose.days`. | `test/slots.test.js`: "VN-C1 on a Saturday also has the late 23:00 slot" |
| 3 | C1 | Slots starting in < 60 minutes showed as `free` and could be held depending on server timezone. | `src/slots.js`, `slotStartMs`: parsed `${date}T${hh(hour)}:00` without `+05:30`, using server local timezone instead of IST. | Append `+05:30` to the ISO string in `slotStartMs`. | `test/slots.test.js`: "slots that start in less than 60 minutes show as closed" |
| 4 | C3 | The 17:00 slot was charged off-peak instead of peak. | `src/pricing.js`, `priceFor`: used `hour > 17` instead of `hour >= 17`. | Change `hour > 17` to `hour >= 17`. | `test/pricing.test.js`: "weekday box cricket: off-peak before 17:00, peak from 17:00" |
| 5 | C4 | Monday was treated as a weekend, Saturday was not, and special dates were ignored. | `src/pricing.js`, `priceFor`: used `new Date(date).getDay()` (local timezone) and `special.dates.includes(date)` on an array of objects. | Use `weekdayOf(date)` from `src/ist.js` and `special.dates.some((d) => d.date === date)`. | `test/pricing.test.js`: "a Monday is not a weekend", "a special date on a weekday adds Rs 200" |
| 6 | C6 | Prices on the page showed paise as rupees with US grouping (e.g. `₹140,000` instead of `₹1,400`). | `public/format.js`, `formatRupees`: formatted `paise` directly with `en-US` instead of dividing by 100 and using `en-IN`. | Divide `paise` by 100 and format with `toLocaleString('en-IN')`, showing 2 decimals only when `paise % 100 !== 0`. | `test/format.test.js`: "paise are shown as rupees", "large amounts use Indian grouping (lakh and crore)" |
| 7 | C7, C8 | Expired holds still blocked slots, could be confirmed after expiry, and double-tapping confirm created a second booking. | `src/holds.js` (`createHold`, `confirmHold`) & `src/slots.js` (`gridFor`): did not filter/expire holds with `expires_at <= now`, and `confirmHold` did not return the existing booking when `status === 'confirmed'`. | Filter `expires_at > now` in `gridFor`, expire stale active holds in `createHold`, return `410 HOLD_EXPIRED` when `now >= hold.expires_at`, and return existing booking in `confirmHold` when already confirmed. | `test/holds.test.js`: "when a hold expires, the slot is free again", "confirming twice returns the same booking (safe to retry)" |
| 8 | C9, C10 | Concurrent holds on the same slot all succeeded, causing double bookings. | `src/holds.js`, `createHold`: `await priceFor(...)` ran between checking `taken` and `INSERT`, allowing concurrent requests to all pass the check. | Compute `priceFor` before checking/inserting, and enforce uniqueness at the DB level catching `UNIQUE constraint failed` as `409 SLOT_TAKEN`. | `test/holds.test.js`: "twenty people press Hold on the same slot at the same moment: exactly one wins" |

## The migration I added

`db/migrations/002_unique_slot_claim.sql` creates a partial unique index `idx_holds_active_confirmed_slot` on `holds (slot_id) WHERE status IN ('active', 'confirmed')`. A check in JavaScript alone cannot stop double bookings because concurrent requests can all pass the `SELECT` check before any of them executes `INSERT` (especially across an `await`), whereas the database enforces the constraint atomically.

## Replay results

- Self-check day 2026-11-28: `Every response matches what was expected.` (`fingerprint 43ce276db1`)
- Proof day 2026-12-05: `fingerprint c81cc53bd3`

## One thing I learned

Relying on JavaScript `Date` parsing without explicit timezone offsets (`+05:30`) causes subtle bugs when the server runs in a different timezone like `America/Los_Angeles`. Enforcing invariants like unique slot claims in the database itself—and keeping `await` calls out of check-then-insert critical sections—prevents race conditions that application-level checks miss.
