import Head from 'next/head';
import BitcoinScanner from '../src/components/BitcoinScanner';

export default function Home() {
  return (
    <>
      <Head>
        <title>BTC Puzzle Scanner</title>
        <meta name="description" content="Локальный перебор ключей Bitcoin Puzzle на всех ядрах. Ключ не покидает машину." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="alternate icon" href="/favicon.ico" />
        <meta name="theme-color" content="#e8912a" />
        <meta charSet="utf-8" />
        <meta property="og:title" content="BTC Puzzle Scanner" />
        <meta property="og:type" content="website" />
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
      </Head>

      <BitcoinScanner />
    </>
  );
}
