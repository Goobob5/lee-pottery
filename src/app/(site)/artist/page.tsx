import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import Button from '@/components/Button';
import styles from './ArtistPage.module.css';

export const metadata: Metadata = {
  title: 'Richard Lee, Sydney potter',
  description:
    'Richard Lee throws vases, jugs and mugs in speckled stoneware at shared studios in Sydney, and paints animals on them in cobalt.',
  alternates: { canonical: '/artist' },
  openGraph: { images: [{ url: '/images/studio/throwing.jpg', width: 1200, height: 1200 }] },
};

const STEPS = [
  {
    src: '/images/studio/throwing.webp',
    alt: 'Richard at the wheel, with bottles and bowls he has thrown drying on the bench',
    label: 'Thrown',
    text: 'On the wheel, in small batches.',
  },
  {
    src: '/images/studio/process-drawn.webp',
    alt: 'Richard holding a large jar painted with a blue crab',
    label: 'Painted',
    text: 'Animals go on by hand, in cobalt.',
  },
  {
    src: '/images/studio/bench.webp',
    alt: 'Rows of unglazed mugs, jugs and a round jar on a studio bench',
    label: 'Fired',
    text: 'Twice, in an electric kiln, up to 1,280°C.',
  },
];

export default function ArtistPage() {
  return (
    <div data-screen-label="Artist">
      <section className={styles.words}>
        <div className={styles.wordsPhoto}>
          <Image
            src="/images/studio/market-stall.webp"
            alt="Richard talking at his market stall, with vases and jars on the table in front of him"
            fill
            priority
            sizes="(max-width: 760px) 100vw, 50vw"
            style={{ objectFit: 'cover' }}
          />
        </div>
        <div className={styles.wordsText}>
          <h1 className={styles.heroTitle}>I&rsquo;m Richard. I make pots in Sydney.</h1>
          <p className={styles.wordsBody}>
            I throw vases, jugs, mugs and bowls in speckled stoneware, working out of shared studios. I paint
            swans, crabs and crocodiles on some of them in cobalt. Others I leave to the glaze.
          </p>
          <p className={styles.wordsBody}>
            I sell at Sydney markets, including Kirribilli, and I take commissions.
          </p>
          <div className={styles.ctaRow}>
            <Link href="/enquire">
              <Button>Get in touch</Button>
            </Link>
            <Link href="/collection" className={styles.textLink}>See the pots</Link>
          </div>
        </div>
      </section>

      <section className={styles.process} aria-label="How the pots are made">
        {STEPS.map((s) => (
          <div key={s.label} className={styles.processItem}>
            <div className={styles.processPhoto}>
              <Image src={s.src} alt={s.alt} fill sizes="(max-width: 760px) 100vw, 33vw" style={{ objectFit: 'cover' }} />
            </div>
            <h2 className={styles.processLabel}>{s.label}</h2>
            <p className={styles.processDesc}>{s.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
