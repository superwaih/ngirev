import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import SocialContentGenerator, { type SocialContentReport } from './SocialContentGenerator';

const reportFixture: SocialContentReport = {
  id: 'incident-1', status: 'verified', category: 'violence',
  title: 'Disruption reported', description: 'A disruption was reported.',
  severity: 'high', electionType: 'Governorship', state: 'Lagos', lga: 'Ikeja',
  ward: 'Ward 1', puCode: 'LA/001', puName: 'Private Polling Unit',
  address: 'Private address', reporter: 'Private Reporter', reporterId: 'reporter-1',
  reporterRole: 'Eyewitness', reporterPhone: '+2348000000000',
  capturedAt: '2026-01-01T10:00:00.000Z',
  evidence: [
    { id: 'evidence-1', url: '/private-1.jpg', caption: 'Private media one', takenAt: '2026-01-01T10:00:00.000Z' },
    { id: 'evidence-2', url: '/private-2.jpg', caption: 'Private media two', takenAt: '2026-01-01T10:05:00.000Z' },
  ],
};

function reportWithStatus(status: string): SocialContentReport {
  return { ...reportFixture, status };
}

describe('SocialContentGenerator', () => {
  it('blocks generation for reports that are not verified', () => {
    render(<SocialContentGenerator report={reportWithStatus('pending')} />);

    expect(screen.getByText(/report not yet verified/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /generate drafts/i })).not.toBeInTheDocument();
  });

  it('requires a new public summary and PII confirmation, with media excluded by default', () => {
    render(<SocialContentGenerator report={reportWithStatus('verified')} />);

    const generate = screen.getByRole('button', { name: /generate drafts/i });
    expect(generate).toBeDisabled();
    expect(screen.getByText(/0 of 2 items cleared/i)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/a disruption was reported/i), {
      target: { value: 'A disruption was reported in the area. Voting resumed after officials restored order.' },
    });

    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[1]);
    fireEvent.click(checkboxes[2]);
    expect(generate).toBeEnabled();

    fireEvent.click(generate);

    const draftValues = screen.getAllByRole('textbox').map(input => (input as HTMLTextAreaElement).value);
    expect(draftValues.some(value => value.includes('Approved media 2'))).toBe(true);
    expect(draftValues.every(value => !value.includes('Approved media 1'))).toBe(true);
  });

  it('falls back to document copy when the Clipboard API is unavailable', () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });
    const execCommand = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      value: execCommand,
    });

    render(<SocialContentGenerator report={reportWithStatus('verified')} />);
    fireEvent.change(screen.getByPlaceholderText(/a disruption was reported/i), {
      target: { value: 'A disruption was reported in the area and voting later resumed.' },
    });
    fireEvent.click(screen.getAllByRole('checkbox')[2]);
    fireEvent.click(screen.getByRole('button', { name: /generate drafts/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /^copy$/i })[0]);

    expect(execCommand).toHaveBeenCalledWith('copy');
  });

  it('blocks a public summary containing private fields from the selected report', () => {
    const report = reportWithStatus('verified');
    render(<SocialContentGenerator report={report} />);

    fireEvent.change(screen.getByPlaceholderText(/a disruption was reported/i), {
      target: { value: `Update submitted by ${report.reporter} from ${report.puName}.` },
    });

    expect(screen.getByText(/remove private report details/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /generate drafts/i })).toBeDisabled();
    expect(screen.getAllByRole('checkbox')[2]).toBeDisabled();
  });

  it('blocks copy after private details are inserted into an editable draft', () => {
    const report = reportWithStatus('verified');
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(<SocialContentGenerator report={report} />);
    fireEvent.change(screen.getByPlaceholderText(/a disruption was reported/i), {
      target: { value: 'A disruption was reported in the area and voting later resumed.' },
    });
    fireEvent.click(screen.getAllByRole('checkbox')[2]);
    fireEvent.click(screen.getByRole('button', { name: /generate drafts/i }));

    const lead = screen.getByLabelText(/lead tweet/i);
    fireEvent.change(lead, { target: { value: `Update supplied by ${report.reporter}` } });
    fireEvent.click(screen.getAllByRole('button', { name: /^copy$/i })[0]);

    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /remove private details/i })).toBeInTheDocument();
  });
});