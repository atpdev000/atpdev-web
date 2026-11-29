import { NextResponse } from 'next/server';
import { getColorearPaymentsConfig, getDynamicColorearPlans } from '@/lib/server/ecosystemPayments';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const cfg = getColorearPaymentsConfig();
  const plans = getDynamicColorearPlans();

  return NextResponse.json({
    stripeConfigured: cfg.cardApiConfigured,
    polarConfigured: cfg.polarApiConfigured,
    cardApiConfigured: cfg.cardApiConfigured,
    yapePhone: cfg.yapePhoneDisplay,
    plinPhone: cfg.yapePhoneDisplay,
    yapeHolder: cfg.yapeHolder,
    yapeQrUrl: cfg.yapeQrUrl,
    whatsappPhone: cfg.whatsappNumber,
    notificationEmail: cfg.notificationEmail,
    stripeMonthlyUrl: cfg.stripeMonthlyUrl,
    stripeAnnualUrl: cfg.stripeAnnualUrl,
    stripeEditorialAnnualUrl: cfg.stripeEditorialAnnualUrl,
    mercadopagoMonthlyUrl: cfg.mercadopagoMonthlyUrl,
    mercadopagoAnnualUrl: cfg.mercadopagoAnnualUrl,
    mercadopagoEditorialAnnualUrl: cfg.mercadopagoEditorialAnnualUrl,
    welcomeCredits: cfg.welcomeCredits,
    annualBillingEnabled: cfg.annualBillingEnabled,
    annualDiscountPercent: cfg.annualDiscountPercent,
    demoModeEnabled: cfg.demoModeEnabled,
    demoLicenseCode: cfg.demoModeEnabled ? cfg.demoLicenseCode : null,
    plans,
    licenseEnabled: true,
  });
}
