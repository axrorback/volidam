# Click integration

Implements Click **SHOP-API** (merchant callback protocol) as documented at https://docs.click.uz/click-api-request/ and the **Merchant API** for reversals (https://docs.click.uz/merchant-api-request/). Code: `backend/apps/payments/click.py`, `services.py`, `views.py`.

> Verify every detail below against the current Click documentation and your merchant contract before going live. Nothing here has been exercised against Click's production or test servers from this repository; real credentials are required.

## Configuration (merchant cabinet)

| Setting | Value |
|---|---|
| Prepare URL | `https://<API_DOMAIN>/api/v1/payments/click/prepare/` |
| Complete URL | `https://<API_DOMAIN>/api/v1/payments/click/complete/` |
| Env | `CLICK_SERVICE_ID`, `CLICK_MERCHANT_ID`, `CLICK_MERCHANT_USER_ID`, `CLICK_SECRET_KEY`, `CLICK_RETURN_URL` (default `volidam://payment-return`), `CLICK_PAY_URL` (default `https://my.click.uz/services/pay`), `CLICK_MERCHANT_API_URL` (default `https://api.click.uz/v2/merchant`) |

When `CLICK_SERVICE_ID`, `CLICK_MERCHANT_ID` or `CLICK_SECRET_KEY` is missing, `initialize` returns `CLICK_NOT_CONFIGURED`; Cash still works.

## Payment URL

```
https://my.click.uz/services/pay?service_id=..&merchant_id=..&amount=12000.00&transaction_param=<merchant_trans_id>[&merchant_user_id=..]&return_url=volidam://payment-return
```

## Signatures

```
Prepare : md5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + amount + action + sign_time)
Complete: md5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + merchant_prepare_id + amount + action + sign_time)
```

Compared with `hmac.compare_digest`. The `amount` string is used exactly as Click sent it.

## Prepare (`action = 0`)

Checks, in order: required fields (`-8`) → signature (`-1`) → `service_id` (`-8`) → action (`-3`) → payment exists by `merchant_trans_id` (`-5`) → already paid (`-4`) → cancelled (`-9`) → amount equals server amount (`-2`). On success stores a `ClickTransaction` (state `PREPARED`) and returns `merchant_prepare_id`. Repeated Prepare for the same `click_trans_id` returns the same `merchant_prepare_id`.

## Complete (`action = 1`)

Checks fields, signature, `merchant_prepare_id` + `click_trans_id` + `merchant_trans_id` match one prepared transaction (`-6`), state, amount (`-2`). If Click reports `error < 0` the payment is marked `FAILED`/`CANCELLED` and the transaction `CANCELLED` (`-9`). Otherwise, inside one DB transaction with row locks: payment → `PAID`, order → `CONFIRMED` (and dispatch starts), `payment.succeeded` outbox event, `merchant_confirm_id` returned. A repeated Complete for an already-confirmed transaction (or any Complete on an already-paid payment) returns `-4` ALREADY PAID with the original `merchant_confirm_id`; the payment is never credited twice. If the order was cancelled meanwhile, Complete returns `-9` and the money must be reversed by Click.

Error codes: `0` OK, `-1` SIGN CHECK FAILED, `-2` incorrect amount, `-3` action not found, `-4` already paid, `-5` user/order not found, `-6` transaction not found, `-7` failed to update, `-8` bad request, `-9` transaction cancelled.

## Merchant API (refunds and status)

Auth header: `Auth: <merchant_user_id>:<sha1(timestamp + secret_key)>:<timestamp>`.

* Reversal: `DELETE /payment/reversal/{service_id}/{payment_id}` — used by `execute_click_refund`. **Confirm the reversal endpoint and its conditions (same-day only, partial refunds) with Click support for your account.**
* Status: `GET /payment/status_by_mti/{service_id}/{merchant_trans_id}/{YYYY-MM-DD}` — available for reconciliation.

## Testing

`backend/tests/test_click.py` builds signed Prepare/Complete requests with a test secret and covers: full success flow, idempotent prepare, duplicate complete never credits twice, bad signature, wrong amount, unknown order/prepare, Click-reported failure, cancelled order, refund on cancel, manual refund, unpaid expiry, and a Merchant API reversal with the HTTP call mocked. Use Click's test environment with real test credentials before production.
