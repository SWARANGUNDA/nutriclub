import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import '@/lib/i18n';
import { App } from '@/app/App';
import { setSafeUiPreference } from '@/lib/storage';

describe('P0 Navigation & Customer Dashboard Layout Boundaries', () => {
  it('renders minimal public navigation on initial load', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    expect(await screen.findByRole('link', { name: 'Home' }, { timeout: 10000 })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'About' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Our Services' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Result Stories' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Book a Trial' })).toBeInTheDocument();
  }, 15000);

  it('enforces strict Customer navigation and 3-section dashboard when authenticated as customer', async () => {
    setSafeUiPreference('svh360_demo_user_id', 'u-cust-a');
    window.history.pushState({}, '', '/app/dashboard');
    render(<App />);

    await waitFor(
      () => {
        expect(screen.getByText(/Welcome, Aarav Reddy/i)).toBeInTheDocument();
      },
      { timeout: 10000 },
    );

    const nav = screen.getByRole('navigation', { name: /Primary navigation/i });
    expect(nav).toHaveTextContent('Dashboard');
    expect(nav).toHaveTextContent('AI Wellness');
    expect(nav).toHaveTextContent('Products');
    expect(nav).toHaveTextContent('Result Stories');

    // Strictly forbidden primary nav items
    expect(nav).not.toHaveTextContent('Attendance');
    expect(nav).not.toHaveTextContent('Offers');
    expect(nav).not.toHaveTextContent('Challenges');
    expect(nav).not.toHaveTextContent('Settings');

    // Strict 3 primary sections + carousel
    expect(screen.getByText(/1\. Progress Tracking/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Attendance & Serving Balance/i)).toBeInTheDocument();
    expect(screen.getByText(/3\. Body Analysis Report History/i)).toBeInTheDocument();
    await waitFor(
      () => {
        expect(
          screen.getByRole('region', { name: /Club Offers and Challenges Promotional Carousel/i }),
        ).toBeInTheDocument();
      },
      { timeout: 10000 },
    );
  }, 15000);
});
