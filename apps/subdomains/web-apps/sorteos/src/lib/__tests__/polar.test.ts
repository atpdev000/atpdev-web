import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  inferPlanFromPolarPayload,
  verifyPolarWebhookSignature,
} from '../server/polar.ts';

function signStandardWebhook(
  id: string,
  ts: string,
  body: string,
  secretWithPrefix: string,
  prefix = 'whsec_'
) {
  const b64Key = secretWithPrefix.startsWith(prefix)
    ? secretWithPrefix.slice(prefix.length)
    : secretWithPrefix;
  const sig = crypto
    .createHmac('sha256', Buffer.from(b64Key, 'base64'))
    .update(`${id}.${ts}.${body}`, 'utf8')
    .digest('base64');
  return `v1,${sig}`;
}

describe('polar webhook & helpers', () => {
  it('verifica firmas Standard Webhooks válidas (whsec_ y polar_whs_) y rechaza alteradas/expiradas', () => {
    const rawBytes = crypto.randomBytes(32).toString('base64');
    const whsecSecret = `whsec_${rawBytes}`;
    const polarSecret = `polar_whs_${rawBytes}`;
    const body = JSON.stringify({ type: 'order.paid', data: { id: 'ord_123' } });
    const nowTs = String(Math.floor(Date.now() / 1000));
    const msgId = 'msg_test_001';

    const validSig = signStandardWebhook(msgId, nowTs, body, whsecSecret, 'whsec_');
    assert.equal(
      verifyPolarWebhookSignature(
        body,
        { webhookId: msgId, webhookTimestamp: nowTs, webhookSignature: validSig },
        whsecSecret
      ),
      true
    );

    const validPolarSig = signStandardWebhook(msgId, nowTs, body, polarSecret, 'polar_whs_');
    assert.equal(
      verifyPolarWebhookSignature(
        body,
        { webhookId: msgId, webhookTimestamp: nowTs, webhookSignature: validPolarSig },
        polarSecret
      ),
      true
    );

    // Rechaza cuerpo alterado
    assert.equal(
      verifyPolarWebhookSignature(
        `${body} `,
        { webhookId: msgId, webhookTimestamp: nowTs, webhookSignature: validSig },
        whsecSecret
      ),
      false
    );

    // Rechaza timestamp expirado (>5 min)
    const oldTs = String(Math.floor(Date.now() / 1000) - 600);
    const expiredSig = signStandardWebhook(msgId, oldTs, body, whsecSecret, 'whsec_');
    assert.equal(
      verifyPolarWebhookSignature(
        body,
        { webhookId: msgId, webhookTimestamp: oldTs, webhookSignature: expiredSig },
        whsecSecret
      ),
      false
    );
  });

  it('infiere plan y ciclo desde metadata o nombre de producto Polar', () => {
    assert.deepEqual(
      inferPlanFromPolarPayload({ metadata: { planId: 'business', billingCycle: 'annual' } }),
      { planId: 'business', billingCycle: 'annual' }
    );
    assert.deepEqual(
      inferPlanFromPolarPayload({ product: { name: 'Sorteos Pro — Plan Business (Mensual)', recurring_interval: 'month' } }),
      { planId: 'business', billingCycle: 'monthly' }
    );
    assert.deepEqual(
      inferPlanFromPolarPayload({ product: { name: 'Sorteos Pro — Plan Pro (Anual)', recurring_interval: 'year' } }),
      { planId: 'pro', billingCycle: 'annual' }
    );
  });
});
