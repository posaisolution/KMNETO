import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { PlanBanner } from './plan-banner';

describe('PlanBanner', () => {
  it('renders nothing without a notice', () => {
    const { container } = render(<PlanBanner aviso={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the payment-failed message with a link to update the payment method', () => {
    render(<PlanBanner aviso="payment-failed" />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Tu pago no se pudo procesar; actualiza tu medio de pago para no perder Pro',
    );
    expect(screen.getByRole('link')).toHaveAttribute('href', '/dashboard/cuenta');
  });

  it('renders the access-lost message saying data is kept, with a CTA to /pro', () => {
    render(<PlanBanner aviso="access-lost" />);
    expect(screen.getByRole('status')).toHaveTextContent(/ya no tienes pro/i);
    expect(screen.getByRole('status')).toHaveTextContent(/datos se conservan/i);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/pro');
  });
});
