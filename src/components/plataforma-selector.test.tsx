import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PlataformaSelector } from './plataforma-selector';

describe('PlataformaSelector', () => {
  it('shows the four options as a single-choice group', () => {
    render(<PlataformaSelector value={null} onChange={() => {}} />);

    expect(screen.getByRole('radiogroup', { name: /qué app/i })).toBeInTheDocument();
    const nombres = screen.getAllByRole('radio').map((radio) => radio.textContent);
    expect(nombres).toEqual(['Uber', 'DiDi', 'inDrive', 'Varias']);
  });

  it('marks only the selected option', () => {
    render(<PlataformaSelector value="DIDI" onChange={() => {}} />);

    expect(screen.getByRole('radio', { name: 'DiDi' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Uber' })).toHaveAttribute('aria-checked', 'false');
  });

  it('selects an option on tap', () => {
    const onChange = vi.fn();
    render(<PlataformaSelector value={null} onChange={onChange} />);

    fireEvent.click(screen.getByRole('radio', { name: 'inDrive' }));

    expect(onChange).toHaveBeenCalledWith('INDRIVE');
  });

  it('clears the choice when the selected option is tapped again', () => {
    const onChange = vi.fn();
    render(<PlataformaSelector value="UBER" onChange={onChange} />);

    fireEvent.click(screen.getByRole('radio', { name: 'Uber' }));

    expect(onChange).toHaveBeenCalledWith(null);
  });
});
