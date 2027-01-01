import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Enquire',
  description: 'Ask about a pot, a commission, stocking Lee Pottery or a market stall.',
  alternates: { canonical: '/enquire' },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
