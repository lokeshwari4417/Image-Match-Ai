// @vitest-environment jsdom
import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../../App.jsx';

// Polyfill ResizeObserver for Recharts in jsdom
globalThis.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Polyfill matchMedia for Framer Motion reduced-motion hook in jsdom
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

describe('ImageMatch AI UI Navigation & Empty States', () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('renders Dashboard and navigates cleanly across all 7 pages', async () => {
    render(<App />);

    expect(await screen.findByText('Discover. Compare. Organize.')).toBeTruthy();

    // Navigate to Image Scanner
    fireEvent.click(screen.getAllByText('Image Scanner')[0]);
    expect(await screen.findByText('Bring Your Images Together')).toBeTruthy();

    // Navigate to Analysis Results (empty state)
    fireEvent.click(screen.getAllByText('Analysis Results')[0]);
    expect(await screen.findByText('No Analysis Results Yet')).toBeTruthy();

    // Navigate to Image Comparison (empty state)
    fireEvent.click(screen.getAllByText('Image Comparison')[0]);
    expect(await screen.findByText('Image Comparison Workspace')).toBeTruthy();

    // Navigate to Scan History (empty state)
    fireEvent.click(screen.getAllByText('Scan History')[0]);
    expect(await screen.findByText('No Scan History Yet')).toBeTruthy();

    // Navigate to Settings and adjust threshold + reset
    fireEvent.click(screen.getAllByText('Settings')[0]);
    expect(await screen.findByText('Detection & Scan Preferences')).toBeTruthy();
    const slider = screen.getByLabelText('Visual Similarity Threshold');
    fireEvent.change(slider, { target: { value: '90' } });
    expect(screen.getByText('90%')).toBeTruthy();
    fireEvent.click(screen.getByText('Reset Settings to Defaults'));
    expect(screen.getByText('80%')).toBeTruthy();

    // Navigate to About
    fireEvent.click(screen.getAllByText('About')[0]);
    expect(
      await screen.findByText('Intelligent Duplicate & Similar Image Detection')
    ).toBeTruthy();
  });
});
