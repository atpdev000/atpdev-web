import type { Metadata } from 'next';
import { GoogleAdSense } from '@/components/GoogleAdSense';
import { ADSENSE_CLIENT_ID } from '@/lib/siteConfig';

const SORTEOS_ADSENSE_ENABLED = process.env.NEXT_PUBLIC_ENABLE_SORTEOS_ADSENSE === 'true';

export const metadata: Metadata = SORTEOS_ADSENSE_ENABLED
  ? {
      other: {
        'google-adsense-account': ADSENSE_CLIENT_ID,
      },
    }
  : {};

export default function AdsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {SORTEOS_ADSENSE_ENABLED ? <GoogleAdSense clientId={ADSENSE_CLIENT_ID} /> : null}
      {children}
    </>
  );
}

