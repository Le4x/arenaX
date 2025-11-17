/**
 * Subscriptions Routes - Stripe Integration
 */

import { Router } from 'express';
import Stripe from 'stripe';
import { authenticate } from '../../middleware/auth';
import { AppError } from '../../middleware/error-handler';
import { getPgPool } from '../../db';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2023-10-16' as any });

/**
 * POST /api/subscriptions/create-checkout-session
 * Créer une session Stripe Checkout
 */
router.post('/create-checkout-session', authenticate, async (req: any, res, next) => {
  try {
    const { priceId } = req.body;
    const userId = req.user.id;
    const userEmail = req.user.email;

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL}/pricing`,
      customer_email: userEmail,
      client_reference_id: userId,
      metadata: { userId },
    });

    res.json({ sessionId: session.id, url: session.url });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/subscriptions/webhook
 * Stripe Webhook
 */
router.post('/webhook', async (req, res, next) => {
  const sig = req.headers['stripe-signature'];

  try {
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig!,
      process.env.STRIPE_WEBHOOK_SECRET!
    );

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as any;
      const userId = session.metadata.userId;

      const pool = getPgPool();
      await pool.query(
        'UPDATE users SET is_premium = true, stripe_customer_id = $1 WHERE id = $2',
        [session.customer, userId]
      );
    }

    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object as any;
      const pool = getPgPool();
      await pool.query(
        'UPDATE users SET is_premium = false WHERE stripe_customer_id = $1',
        [subscription.customer]
      );
    }

    res.json({ received: true });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/subscriptions/portal
 * Créer un lien vers le portail client Stripe
 */
router.get('/portal', authenticate, async (req: any, res, next) => {
  try {
    const userId = req.user.id;
    const pool = getPgPool();

    const result = await pool.query(
      'SELECT stripe_customer_id FROM users WHERE id = $1',
      [userId]
    );

    if (!result.rows[0]?.stripe_customer_id) {
      throw new AppError(404, 'No subscription found');
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: result.rows[0].stripe_customer_id,
      return_url: `${process.env.FRONTEND_URL}/account`,
    });

    res.json({ url: session.url });
  } catch (error) {
    next(error);
  }
});

export default router;
