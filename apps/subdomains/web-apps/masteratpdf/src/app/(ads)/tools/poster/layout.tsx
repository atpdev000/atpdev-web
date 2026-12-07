import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Imprimir PDF en Varias Hojas (Póster / Mural) Online | MasterAtPDF',
  description:
    'Amplía y divide una página PDF en varias hojas A4 o Carta (2×2, 2×1, 3×3) con guías de corte y pestaña de pegado para imprimir en formato póster sin perder nitidez.',
  alternates: {
    canonical: '/tools/poster',
  },
};

export default function RouteLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
