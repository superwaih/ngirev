import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { GeographyResponse } from '@/lib/irev-geography-types';
import GeographyVectorFallback from './GeographyVectorFallback';

afterEach(cleanup);
const data: GeographyResponse = {
  level: 'states', selection: {}, totalExpected: 42, source: 'Fixture', breadcrumbs: [],
  bbox: [0, 0, 10, 5], items: [{ id: 'real-id', name: 'Real area', expected: 42, boundaryAvailable: true }],
  boundaries: { type: 'FeatureCollection', features: [
    { type: 'Feature', properties: { navId: 'real-id', name: 'Real area', labelLng: 5, labelLat: 2.5 }, geometry: {
      type: 'Polygon', coordinates: [
        [[0, 0], [10, 0], [10, 5], [0, 5], [0, 0]],
        [[2, 1], [3, 1], [3, 2], [2, 2], [2, 1]],
      ],
    } },
    { type: 'Feature', properties: { name: 'Unmatched area' }, geometry: {
      type: 'MultiPolygon', coordinates: [
        [[[4, 1], [5, 1], [5, 2], [4, 1]]],
        [[[6, 1], [7, 1], [7, 2], [6, 1]]],
      ],
    } },
  ] },
};

describe('GeographyVectorFallback', () => {
  it('draws original polygon holes and multipolygons with aspect-preserving projection and accessible ID navigation', () => {
    const onSelect = vi.fn();
    const { container } = render(<GeographyVectorFallback data={data} review={false} loading={false} onSelect={onSelect} />);
    expect(screen.getByText('Boundary-only geographic map · no basemap')).toBeInTheDocument();
    expect(container.querySelector('text')).toHaveTextContent('Real area');
    expect(container.querySelector('text')).toHaveAttribute('x', '380');
    expect(container.querySelector('text')).toHaveAttribute('y', '210');
    const button = screen.getByRole('button', { name: 'Real area · real-id · 42 PUs expected' });
    expect(button).toHaveAttribute('fill-rule', 'evenodd');
    expect(button.querySelector('title')).toHaveTextContent('real-id');
    const path = button.getAttribute('d')!;
    expect(path.match(/M/g)).toHaveLength(2);
    // 10 x 5 bbox fits inside 760 x 420 with equal X/Y scale, centred vertically.
    expect(path).toContain('M24,388');
    expect(path).toContain('L736,32');
    const unmatched = container.querySelectorAll('path')[1];
    expect(unmatched.getAttribute('d')!.match(/M/g)).toHaveLength(2);
    expect(unmatched).not.toHaveAttribute('role', 'button');
    fireEvent.click(button);
    fireEvent.keyDown(button, { key: 'Enter' });
    fireEvent.keyDown(button, { key: ' ' });
    expect(onSelect).toHaveBeenCalledTimes(3);
    expect(onSelect).toHaveBeenLastCalledWith(data.items[0]);
  });

  it('projects original inside pins and opt-in review pins without relocating out-of-bounds coordinates', () => {
    const puData: GeographyResponse = { ...data, level: 'pus', items: [
      { id: 'inside', name: 'Inside PU', expected: 1, boundaryAvailable: false, coordinates: [5, 2.5], locationStatus: 'inside' },
      { id: 'review', name: 'Outside PU', expected: 1, boundaryAvailable: false, coordinates: [12, 2.5], locationStatus: 'outside' },
      { id: 'missing', name: 'Missing PU', expected: 1, boundaryAvailable: false, coordinates: null, locationStatus: 'missing' },
    ] };
    const onSelect = vi.fn();
    const view = render(<GeographyVectorFallback data={puData} review={false} loading={false} onSelect={onSelect} />);
    const inside = screen.getByRole('button', { name: /Inside PU/ });
    expect(inside).toHaveAttribute('cx', '380');
    expect(inside).toHaveAttribute('cy', '210');
    expect(screen.queryByRole('button', { name: /Outside PU/ })).not.toBeInTheDocument();
    view.rerender(<GeographyVectorFallback data={puData} review loading={false} onSelect={onSelect} />);
    const outside = screen.getByRole('button', { name: /Outside PU.*Needs location review/ });
    expect(Number(outside.getAttribute('cx'))).toBeGreaterThan(760);
    expect(outside).toHaveAttribute('cy', '210');
    expect(screen.queryByRole('button', { name: /Missing PU/ })).not.toBeInTheDocument();
    fireEvent.keyDown(inside, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(puData.items[0]);
  });

  it('uses actual geometry extents without a supplied bbox, and never invents boundaries', () => {
    const view = render(<GeographyVectorFallback data={{ ...data, bbox: null }} review={false} loading={false} onSelect={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Real area/ })).toHaveAttribute('d', expect.stringContaining('M24,388'));
    view.rerender(<GeographyVectorFallback data={{ ...data, bbox: null, boundaries: { type: 'FeatureCollection', features: [] } }} review={false} loading={false} onSelect={vi.fn()} />);
    expect(screen.getByText('No drawable boundary available')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    view.rerender(<GeographyVectorFallback data={null} review={false} loading onSelect={vi.fn()} />);
    expect(screen.getByText('Loading geographic boundaries')).toBeInTheDocument();
  });
});
