import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DonateComposer from './DonateComposer';

const { recordDonationMock, cryptoModalPropsMock } = vi.hoisted(() => ({
  recordDonationMock: vi.fn(),
  cryptoModalPropsMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/data/communityLedger', () => ({
  recordDonation: recordDonationMock,
}));

vi.mock('./CryptoPayModal', () => ({
  default: (props: Record<string, unknown>) => {
    cryptoModalPropsMock(props);
    return <div data-testid="crypto-pay-modal" />;
  },
}));

function fillReceiptDetails(location = 'Lagos', email = ' ada@example.com ') {
  fireEvent.change(screen.getByPlaceholderText('Full name'), { target: { value: ' Ada Okafor ' } });
  fireEvent.change(screen.getByPlaceholderText('Email address'), { target: { value: email } });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: location } });
}

describe('DonateComposer receipt details', () => {
  beforeEach(() => {
    recordDonationMock.mockReset();
    cryptoModalPropsMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('validates receipt details and stores them with a completed fiat donation', async () => {
    vi.useFakeTimers();
    render(<DonateComposer stipend={5000} mode="complete" initialAllocation="platform" />);

    fireEvent.change(screen.getByPlaceholderText('Enter a custom amount'), { target: { value: '10000' } });
    fireEvent.click(screen.getByRole('button', { name: /Donate ₦10,000/i }));

    expect(screen.getByText(/Please fill in your name, email and state/i)).toBeInTheDocument();

    fillReceiptDetails('Lagos', 'not-an-email');
    fireEvent.click(screen.getByRole('button', { name: /Donate ₦10,000/i }));
    expect(screen.getByText(/Please enter a valid email address/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Email address'), { target: { value: ' ada@example.com ' } });
    fireEvent.click(screen.getByRole('button', { name: /Donate ₦10,000/i }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1400);
    });

    expect(recordDonationMock).toHaveBeenCalledOnce();
    expect(recordDonationMock).toHaveBeenCalledWith({
      amount: 10000,
      method: 'paystack',
      allocation: 'platform',
      donorName: 'Ada Okafor',
      donorEmail: 'ada@example.com',
      donorLocation: 'Lagos',
      diaspora: false,
    });
  });

  it('switches to country of residence and pre-fills crypto checkout details', async () => {
    render(<DonateComposer stipend={5000} mode="complete" initialAllocation="platform" />);

    fireEvent.click(screen.getByRole('checkbox', { name: /donating from the diaspora/i }));
    expect(screen.getByRole('option', { name: 'Select country of residence' })).toBeInTheDocument();

    fillReceiptDetails('United Kingdom');
    fireEvent.change(screen.getByPlaceholderText('Enter a custom amount in $ USD'), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: /NOWPayments/i }));
    fireEvent.click(screen.getByRole('button', { name: /Donate \$20\.00/i }));

    expect(await screen.findByTestId('crypto-pay-modal')).toBeInTheDocument();
    await waitFor(() => expect(cryptoModalPropsMock).toHaveBeenCalled());
    expect(cryptoModalPropsMock.mock.lastCall?.[0]).toEqual(expect.objectContaining({
      amountNgn: 30600,
      provider: 'nowpayments',
      initialName: 'Ada Okafor',
      initialEmail: 'ada@example.com',
      location: 'United Kingdom (diaspora)',
    }));
    expect(recordDonationMock).not.toHaveBeenCalled();
  });
});
