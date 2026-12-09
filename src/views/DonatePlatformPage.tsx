'use client';

import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SubscriberPollingUnits from './subscriber/PollingUnitsPage';

/**
 * Public "Donate to the platform" page — no sign-up required.
 * Mirrors the subscriber Polling Units experience but only exposes the
 * Find Reporters and Donate sections (no My Adopted / History).
 * Crypto (NOWPayments) checkout now lives inside the donate form itself —
 * selecting the NOWPayments payment method opens the crypto pop-up.
 */
export default function DonatePlatformPage() {
  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <Navbar />
      <main className="flex-1">
        <SubscriberPollingUnits variant="public" />
      </main>
      <Footer />
    </div>
  );
}
