import Stripe from "stripe";

let stripeInstance: Stripe | null = null;

// Lazily constructed so a missing STRIPE_SECRET_KEY only breaks Stripe-dependent
// calls, not module evaluation of every route bundled alongside this import.
function getStripe(): Stripe {
  if (!stripeInstance) {
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2026-07-29.dahlia",
      typescript: true,
    });
  }
  return stripeInstance;
}

export const stripe: Stripe = new Proxy({} as Stripe, {
  get(_target, prop, receiver) {
    return Reflect.get(getStripe(), prop, receiver);
  },
});
