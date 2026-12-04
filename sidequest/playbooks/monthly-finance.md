# Playbook: the monthly money report

**Goal:** a one-page summary of last month's money, and a CSV for the accountant.

**Status:** this works once payments are live (stage 2). Until then, expenses can still be recorded by hand.

## Toolbox
- `../server/ledger.js`:
  - `report(db, monthRange(year, month))` for the summary
  - `ledgerCsv` for the accountant's CSV
  - `auditTrail` for the audit log
- `../server/README.md`: the ledger's rules
- `../docs/payments-finance-plan.md`: the full plan

## Steps
1. Run the report for last month.
2. Write one page with:
   - income by type (membership, competitions, businesses, donations, services);
   - fees;
   - refunds;
   - spending;
   - net.
   Add three plain sentences on what changed since the month before.
3. Export the CSV for the month.
4. List anything odd: refunds, disputes, missing supplier details, or large one-off items.

## Rules
- Numbers first, words after.
- Every figure comes from the ledger. Nothing is typed in or rounded by hand.
- Corrections are reversals, never edits.
- I sign it off before it goes to the accountant.

## Done means
- [ ] Income minus fees, refunds and spending equals the net shown
- [ ] The CSV total matches the summary
- [ ] Every odd item is listed with its ledger ID
- [ ] Ready to send as it is
