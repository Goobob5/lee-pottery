import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'For galleries and markets',
  description: 'Current and past work by Sydney potter Richard Lee, for galleries, stockists and markets.',
  alternates: { canonical: '/lookbook' },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
