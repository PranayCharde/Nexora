import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import crypto from 'crypto';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

describe('Nexora SaaS API Integration & Tenant Isolation Tests', () => {
  const ts = Date.now();
  let agentA;
  let agentB;
  let businessIdA;
  let productIdA;

  beforeAll(async () => {
    await connectDB();
    agentA = request.agent(app);
    agentB = request.agent(app);
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  it('GET /api/v1/health returns ok', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('registers User A and User B, blocks unauthenticated /me', async () => {
    const unauth = await request(app).get('/api/v1/auth/me');
    expect(unauth.status).toBe(401);

    const regA = await agentA.post('/api/v1/auth/register').send({
      name: 'Owner A',
      email: `ownera_${ts}@nexora.dev`,
      password: 'Password123!',
    });
    expect(regA.status).toBe(201);
    expect(regA.body.data.user.password).toBeUndefined();

    const regB = await agentB.post('/api/v1/auth/register').send({
      name: 'User B',
      email: `userb_${ts}@nexora.dev`,
      password: 'Password123!',
    });
    expect(regB.status).toBe(201);
  });

  it('creates a business for User A and enforces tenant isolation against User B', async () => {
    const bizRes = await agentA.post('/api/v1/businesses').send({
      name: `Test Shop ${ts}`,
      category: 'retail',
      currency: 'INR',
    });
    expect(bizRes.status).toBe(201);
    businessIdA = bizRes.body.data.business._id;

    // User B must be blocked from User A's tenant
    const intrude = await agentB
      .get('/api/v1/businesses/current')
      .set('x-business-id', businessIdA);
    expect(intrude.status).toBe(403);
  });

  it('creates a product, places an order, deducts stock, and updates analytics', async () => {
    const prodRes = await agentA
      .post('/api/v1/catalog/products')
      .set('x-business-id', businessIdA)
      .send({ name: 'Artisan Coffee', price: 450, stock: 10 });
    expect(prodRes.status).toBe(201);
    productIdA = prodRes.body.data.product._id;

    const orderRes = await agentA
      .post('/api/v1/orders')
      .set('x-business-id', businessIdA)
      .send({
        customerName: 'Riya',
        customerEmail: 'riya@example.com',
        paymentMethod: 'cod',
        items: [{ productId: productIdA, quantity: 2 }],
      });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.data.order.total).toBe(900);

    const analyticsRes = await agentA
      .get('/api/v1/analytics/overview')
      .set('x-business-id', businessIdA);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.kpis.totalRevenue).toBe(900);
    expect(analyticsRes.body.data.kpis.totalOrders).toBe(1);

    // Test WhatsApp Chatbot auto-reply with live order lookup
    const orderNumber = orderRes.body.data.order.orderNumber;
    const botRes = await agentA
      .post('/api/v1/inbox/simulate-whatsapp')
      .set('x-business-id', businessIdA)
      .send({
        customerPhone: '+919999999999',
        customerName: 'Riya',
        messageBody: `Where is my order ${orderNumber}?`,
      });
    expect(botRes.status).toBe(201);
    expect(botRes.body.data.botMsg.body).toContain(orderNumber);
    expect(botRes.body.data.botMsg.body).toContain('pending');
  });

  it('routes official Meta WhatsApp webhook payload to the matching business chatbot', async () => {
    const phoneNumberId = `wa_phone_${ts}`;
    const saveRes = await agentA
      .put('/api/v1/integrations/whatsapp')
      .set('x-business-id', businessIdA)
      .send({
        isEnabled: true,
        config: { phoneNumberId, autoReplyEnabled: true },
      });
    expect(saveRes.status).toBe(200);

    const webhookPayload = {
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: phoneNumberId },
                contacts: [{ wa_id: '919876543210', profile: { name: 'Aarav' } }],
                messages: [
                  {
                    id: `wamid_${ts}`,
                    from: '919876543210',
                    type: 'text',
                    text: { body: 'What is the price?' },
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    const reqBuilder = request(app).post('/api/v1/webhooks/whatsapp');
    if (process.env.META_APP_SECRET) {
      const sig =
        'sha256=' +
        crypto
          .createHmac('sha256', process.env.META_APP_SECRET)
          .update(JSON.stringify(webhookPayload))
          .digest('hex');
      reqBuilder.set('x-hub-signature-256', sig);
    }

    const webhookRes = await reqBuilder.send(webhookPayload);
    expect(webhookRes.status).toBe(200);

    const convs = await agentA
      .get('/api/v1/inbox/conversations')
      .set('x-business-id', businessIdA);
    expect(convs.status).toBe(200);
    expect(convs.body.data.conversations.some((c) => c.customerPhone === '919876543210')).toBe(true);

    // Verify incoming WhatsApp message auto-synced a Lead into CRM & can convert to Customer
    const leadsRes = await agentA
      .get('/api/v1/crm/leads')
      .set('x-business-id', businessIdA);
    expect(leadsRes.status).toBe(200);
    const syncedLead = leadsRes.body.data.leads.find((l) => l.phone === '919876543210');
    expect(syncedLead).toBeDefined();
    expect(syncedLead.source).toBe('whatsapp');

    const convertRes = await agentA
      .post(`/api/v1/crm/leads/${syncedLead._id}/convert`)
      .set('x-business-id', businessIdA);
    expect(convertRes.status).toBe(201);
    expect(convertRes.body.data.lead.stage).toBe('won');
  });

  it('blocks ordinary users from /api/v1/admin/overview', async () => {
    const res = await agentA.get('/api/v1/admin/overview');
    expect(res.status).toBe(403);
  });
});

