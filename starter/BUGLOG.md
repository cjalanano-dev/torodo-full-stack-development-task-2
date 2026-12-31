# Bug log

Write one row per bug you fixed. A "bug" is one root cause; one complaint can point to two bugs,
and two complaints can point to the same bug.

| # | Complaint(s) | Symptom (what people saw) | Root cause (file, function, why it was wrong) | Fix | Test that proves it |
| --- | --- | --- | --- | --- | --- |
| 1 | C5 | Customers typing `+91`, `91`, `0`, or hyphens in their phone number got `400 INVALID_PHONE`. | `src/phone.js`, `normalisePhone`: only stripped spaces and did not strip hyphens or leading `+91`, `91` (12 digits), or `0` (11 digits). | Strip spaces and hyphens, then strip leading `+91`, `91` (when 12 digits), or `0` (when 11 digits) before checking `/^[6-9]\d{9}$/`. | `test/holds.test.js`: "one phone number may hold at most 2 slots at a time, however it is written" |
| 2 | | | | | |

## The migration I added

File name, what it creates, and why a check in JavaScript alone could not stop double bookings.

## Replay results

- Self-check day 2026-11-28: paste the last line printed by `npm run replay -- data/replay-2026-11-28.jsonl`.
- Proof day 2026-12-05: paste the `fingerprint` line.

## One thing I learned

Two or three sentences.
