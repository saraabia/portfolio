/* Paid When: the first step of a real connection to Ramp. It only reads.
   Give it a bill and its payment, in the shape Ramp's API returns, and it says who must act, what they must do,
   by when, and what is safe to tell the payee. Built from Ramp's published API definition. Not yet run against Ramp. */

// owner, what they must do, what the payee may be told, and whether a retry can follow.
const WAIT = 'Your payment is on its way.', LOOK = 'There is a problem with this payment, and a person is looking at it.';
const STATUS = {
  APPROVAL_PENDING: ['customer', 'Approve the bill', 'Your invoice has not been approved yet.', 'remind'],
  APPROVAL_REJECTED: ['customer', 'Tell the payee why the bill was turned down', 'Your invoice was turned down. Your customer can tell you why.'],
  ARCHIVED: ['nobody', 'Nothing. The bill was archived.', 'Your customer closed this invoice. Please ask them about it.'],
  AWAITING_PAYMENT: ['customer', 'Send the money that funds this payment', 'Your customer has approved the invoice but has not funded the payment yet.'],
  AWAITING_RELEASE: ['customer', 'Release the payment', 'Your invoice is approved. Your customer still has to release the payment.'],
  BLOCKED: ['customer', 'Find out what blocks this bill', LOOK],
  HELD_BY_PROVIDER: ['ramp', 'Ask the payment provider why it is held', LOOK],
  ON_HOLD: ['customer', 'Decide whether to lift the hold', 'Your customer has put this invoice on hold.'],
  PAYMENT_COMPLETED: ['nobody', 'Nothing. The bill is paid.', 'Your payment was completed.'],
  PAYMENT_DETAILS_MISSING: ['customer', 'Complete the payment details', 'Your customer still has to complete the payment details.'],
  PAYMENT_ERROR: null,        // the failure reason decides
  PAYMENT_NOT_INSTRUCTED: ['customer', 'Schedule the payment', 'Your invoice is approved but no payment date is set yet.'],
  PAYMENT_PROCESSING: null,   // the arrival date decides
  PAYMENT_READY: ['customer', 'Schedule the payment', 'Your invoice is approved but no payment date is set yet.'],
  PAYMENT_SCHEDULED: null,    // the scheduled date decides
  PENDING_VENDOR_APPROVAL: ['customer', "Approve the change to the payee's details", 'Your customer still has to approve a change to your details.'],
  TRANSACTION_PENDING: ['nobody', 'Wait for the card payment to clear', WAIT],
  WAITING_FOR_TRANSACTION_MATCH: ['customer', 'Match the card payment to this bill', 'Your customer is paying this invoice by card.'],
  WAITING_FOR_TRANSFER_MATCH: ['customer', 'Match the transfer to this bill', 'Your customer is paying this invoice by direct debit.'],
  WAITING_FOR_VENDOR: ['payee', 'Send the missing details through Ramp', 'Your customer is waiting for details from you. Please use the secure link from Ramp.']
};
const FIX_PAYEE = ['payee', 'Correct the bank details through the secure link', 'Your bank did not accept the payment. Please correct your bank details through the secure link. Never send them in a message.', 'after the payee confirms'];
const FIX_PAYER = ['customer', 'Fix the account this payment is sent from', 'The payment did not go through. The problem is not with your details.', 'after the customer fixes it'];
const FIX_CARD = ['customer', 'Use a working card or another payment method', 'The payment did not go through. The problem is not with your details.', 'after the customer fixes it'];
const RAMP = ['ramp', 'Resolve it with the payment provider', LOOK, 'when Ramp says so'];
const REVIEW = ['ramp', 'Send it to the compliance team', LOOK, 'never automatically', true];   // the reason stays private
const CHECK = ['customer', 'Send a new check or pay another way', 'The check could not be used. Your customer has to send the payment again.', 'after the customer decides'];
const FAILURE = {
  ACCOUNT_HOLDER_DECEASED: ['ramp', 'Give this to a person. Send no automatic message.', null, 'never automatically', true],
  DUPLICATE_ACH_ENTRY: ['customer', 'Check that this payment was not already collected', LOOK, 'only after that check'],
  DEBIT_DISPUTED: ['customer', 'Settle the dispute on the account this is paid from', 'The payment did not go through. The problem is not with your details.', 'never automatically'],
  FAILURE_NOT_RECOGNIZED: ['ramp', 'Find out why it failed', LOOK, 'when Ramp says so'],
  MANDATE_DATA_MISMATCH: FIX_PAYER, MISSING_PAYER_BANK_ACCOUNT: FIX_PAYER, PAYER_OUTSTANDING_BALANCE: FIX_PAYER, UNRESOLVED_NO_DQ_INSUFFICIENT_FUNDS: FIX_PAYER,
  MISSING_PAYEE_BANK_ACCOUNT: FIX_PAYEE, INVALID_BANK_BRANCH: FIX_PAYEE, INVALID_ROUTING_NUMBER: FIX_PAYEE, WIRE_INCORRECT_ACCOUNT_NUMBER: FIX_PAYEE, WIRE_INCORRECT_BENEFICIARY_DETAILS: FIX_PAYEE,
  PAYMENT_FREEZE: REVIEW, UNRESOLVED_COMPLIANCE_RFI: REVIEW, CHECK_WITHDRAWAL_COMPLIANCE_REVIEW: REVIEW, CHECK_WITHDRAWAL_FRAUD_RISK: REVIEW,
  PAYMENT_RETURNED_BY_PROVIDER: RAMP, SETTLEMENT_PAYMENT_CANCELED: RAMP, UNSUPPORTED_BY_BANKING_PARTNER: RAMP, PROVIDER_ACCOUNT_FROZEN: RAMP, PROVIDER_FUNDING_WINDOW_EXPIRED: RAMP, PROVIDER_PAYOUT_LIMIT_EXCEEDED: RAMP,
  INTERNATIONAL_DIRECT_DEBIT_INSTRUMENT_UNAVAILABLE: RAMP, INTERNATIONAL_PROVIDER_UNAVAILABLE: RAMP, QUOTE_REJECTED_BY_PROVIDER: RAMP, QUOTE_TRANSFER_TOO_EXPENSIVE: RAMP,
  CHECK_ATTACHMENT_REJECTED: ['customer', 'Export the PDF again and resend the check', 'The check was not sent. Your customer has to send it again.', 'after the customer fixes it'],
  CHECK_WITHDRAWAL_INSUFFICIENT_BALANCE: FIX_PAYER,
  CHECK_DELIVERY_FAILURE: ['payee', 'Confirm the mailing address through the secure link', 'The check could not be delivered. Please confirm your mailing address through the secure link.', 'after the payee confirms'],
  CHECK_DEPOSIT_REJECTED: CHECK, CHECK_DEPOSIT_RETURNED: CHECK, CHECK_EXPIRED: CHECK, CHECK_VOIDED: CHECK, CHECK_WITHDRAWAL_RECIPIENT_NAME_MISMATCH: CHECK, CHECK_WITHDRAWAL_RETURNED: CHECK, CHECK_WITHDRAWAL_STOP_PAYMENT: CHECK,
  CARD_DECLINED: FIX_CARD, CARD_DETAILS_INVALID: FIX_CARD, CARD_INSUFFICIENT_FUNDS: FIX_CARD, CARD_PROCESSING_ERROR: FIX_CARD, CARD_REVERIFICATION_REQUIRED: FIX_CARD
};
for (const k of ['CLOSED', 'FROZEN', 'INVALID_BENEFICIARY_DETAILS', 'NON_TRANSACTIONAL', 'NOT_FOUND', 'REJECTED_PAYMENT', 'WRONG_CURRENCY', 'WRONG_NAME']) FAILURE['PAYEE_ACCOUNT_' + k] = FIX_PAYEE;
for (const k of ['CLOSED', 'DEBIT_BLOCK', 'FROZEN', 'INSUFFICIENT_FUNDS', 'NON_TRANSACTIONAL', 'NOT_FOUND', 'WRONG_CURRENCY', 'WRONG_NAME']) FAILURE['PAYER_ACCOUNT_' + k] = FIX_PAYER;

const words = s => s.toLowerCase().replace(/_/g, ' '), dayOf = s => s ? String(s).slice(0, 10) : null;
export const covers = { status: s => s in STATUS, failure: f => f in FAILURE };

/* bill: GET /developer/v1/bills/{id}. payment: GET /developer/v1/payments/{id}, or null. today: YYYY-MM-DD. */
export function rampNextAction({ bill, payment }, today) {
  const status = bill && bill.status_summary, out = (owner, action, say, x) => ({ bill_id: bill.id, next_action_required: owner !== 'nobody', owner, action, by: null, why: `Bill status is ${words(status)}`, safe_to_tell_payee: say, retry: null, ...x });
  if (!bill || !(status in STATUS)) return { bill_id: bill ? bill.id : null, next_action_required: true, owner: 'ramp', action: 'Give this to a person', by: null, why: `Status ${status || 'missing'} is not known`, safe_to_tell_payee: null, retry: null };
  const p = payment || {}, failed = status === 'PAYMENT_ERROR' || p.status === 'ERROR' || p.status_detail === 'FAILED';
  if (failed && status !== 'PAYMENT_COMPLETED') {
    const f = FAILURE[p.failure_reason] || FAILURE.FAILURE_NOT_RECOGNIZED, secret = !!f[4];
    return out(f[0], f[1], f[2], { why: secret ? 'The payment failed for a reason that must stay private' : `The payment failed: ${words(p.failure_reason || 'reason not given')}`, retry: f[3], ...(secret ? { private_reason: p.failure_reason } : {}) });
  }
  if (status === 'PAYMENT_PROCESSING') {
    const due = dayOf(p.estimated_settlement_date), trace = bill.payment && bill.payment.trace_id && bill.payment.trace_id.trace_id;
    if (!due) return out('ramp', 'Set an arrival date', WAIT, { why: 'The payment is processing and has no estimated arrival date' });
    return due < today ? out('ramp', 'Trace the payment', 'Your payment is late, and a person is looking for it.', { why: `It should have arrived by ${due}`, ...(trace ? { trace_id: trace } : {}) }) : out('nobody', 'Wait for the transfer', WAIT, { by: due, why: `It should arrive by ${due}` });
  }
  if (status === 'PAYMENT_SCHEDULED') { const on = dayOf(p.scheduled_date || (bill.payment && bill.payment.payment_date)); return on && on < today ? out('ramp', 'Find out why the payment did not start', LOOK, { why: `It was scheduled for ${on} and has not started` }) : out('nobody', 'Wait for the scheduled date', on ? 'Your payment is scheduled.' : WAIT, { by: on, why: on ? `It is scheduled for ${on}` : 'The payment is scheduled' }); }
  const s = STATUS[status], due = dayOf(bill.due_at), late = due && due < today;
  return out(s[0], s[1], s[2], { ...(s[0] !== 'nobody' && due ? { by: late ? today : due, why: `Bill status is ${words(status)}${late ? `, and it was due on ${due}` : ''}` } : {}), ...(s[3] ? { ramp_tool: 'ramp_remind_bill_approvers' } : {}) });
}
