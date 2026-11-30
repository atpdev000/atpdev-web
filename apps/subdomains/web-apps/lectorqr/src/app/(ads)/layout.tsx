import type { Metadata } from 'next';
import GoogleAdSense from '@/components/GoogleAdSense';

const LECTORQR_ADSENSE_ENABLED = process.env.NEXT_PUBLIC_ENABLE_LECTORQR_ADSENSE === 'true';

export const metadata: Metadata = LECTORQR_ADSENSE_ENABLED
  ? {
      other: {
        'google-adsense-account': 'ca-pub-5414009811868137',
      },
    }
  : {};

export default function AdsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {LECTORQR_ADSENSE_ENABLED ? <GoogleAdSense clientId="ca-pub-5414009811868137" /> : null}
      {children}
    </>
  );
}

