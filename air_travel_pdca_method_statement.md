# PDCA Method Statement — Airline Ticket Purchase

**Route**: Non-Complex / PDCA  
**Version**: 0.1  
**Generated**: 2026-01-14T11:20:10.104340Z

## PLAN
- Inputs: origin, destination, conference start/end (local), arrival-by time, budget cap (EUR), max stops, red-eye flag, MCT floor.
- Filters:
  1) Outbounds must arrive before start/arrival-by time.
  2) Returns must depart after end.
  3) Exclude > max stops; exclude red-eye if disallowed.
  4) Enforce MCT ≥ floor (≥120m for intl↔domestic where applicable).

## DO
- From the remaining pairs, select **lowest total cost within budget**.  
- Tie-breakers: (a) fewer stops → (b) earlier arrival → (c) preferred carrier/alliance (if specified).

## CHECK
- Budget Gate: total ≤ budget.  
- Evidence Gate: 2+ fare captures + fare rules (change/cancel, baggage).  
- Policy Gate: block blacklisted carriers/routes.

## ACT
- Publish: business summary + system detail (eliminated options + reasons).  
- If any exception (budget/timing) is required, capture approver, timestamp, and rationale, then re-issue the summary.
- Store receipts/ticket numbers post-purchase.

**Escalation mailbox**: errorsandomissionas@xplain-r.com
