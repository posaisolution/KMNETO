import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { RetoSemanal } from './reto-semanal';

const mensajeSinMargen =
  'Con tus números actuales no llegas a la meta: cada viaje te cuesta más de lo que te deja. ' +
  'Primero baja tus costos o sube tu ingreso por viaje.';
const avisoPocas = 'Estimado con pocas jornadas; mejora conforme registres más';

describe('RetoSemanal', () => {
  it('explains instead of showing a dash when the net per trip is negative', () => {
    render(
      <RetoSemanal netoPorViaje={-12} netoPorHora={-30} jornadas={5} jornadaCaraId="abc" />,
    );
    fireEvent.change(screen.getByLabelText(/meta semanal/i), { target: { value: '5000' } });

    expect(screen.getByText(mensajeSinMargen)).toBeInTheDocument();
    expect(screen.queryByText('Viajes necesarios')).toBeNull();
    expect(screen.queryByText('—', { selector: 'dd' })).toBeNull();
  });

  it('shows the explanation when only the net per hour is zero', () => {
    render(<RetoSemanal netoPorViaje={10} netoPorHora={0} jornadas={5} jornadaCaraId={null} />);

    expect(screen.getByText(mensajeSinMargen)).toBeInTheDocument();
  });

  it('links to the jornada with the highest cost', () => {
    render(
      <RetoSemanal netoPorViaje={-12} netoPorHora={null} jornadas={5} jornadaCaraId="abc" />,
    );

    expect(screen.getByRole('link', { name: /jornada donde más gastaste/i })).toHaveAttribute(
      'href',
      '/dashboard/periodos/abc',
    );
  });

  it('shows no link when there is no jornada to point to', () => {
    render(
      <RetoSemanal netoPorViaje={-12} netoPorHora={null} jornadas={5} jornadaCaraId={null} />,
    );

    expect(screen.queryByRole('link')).toBeNull();
  });

  it('warns about few jornadas below three and not at three', () => {
    const { rerender } = render(
      <RetoSemanal netoPorViaje={25} netoPorHora={50} jornadas={2} jornadaCaraId={null} />,
    );
    expect(screen.getByText(avisoPocas)).toBeInTheDocument();

    rerender(
      <RetoSemanal netoPorViaje={25} netoPorHora={50} jornadas={3} jornadaCaraId={null} />,
    );
    expect(screen.queryByText(avisoPocas)).toBeNull();
  });

  it('describes the weekly records behind the averages and skips the few-jornadas notice', () => {
    const { rerender } = render(
      <RetoSemanal
        netoPorViaje={25}
        netoPorHora={50}
        jornadas={2}
        semanas={1}
        jornadaCaraId={null}
      />,
    );
    expect(
      screen.getByText('2 jornadas y 1 registro semanal de tus últimos 7 días.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(avisoPocas)).toBeNull();

    rerender(
      <RetoSemanal
        netoPorViaje={25}
        netoPorHora={50}
        jornadas={0}
        semanas={2}
        jornadaCaraId={null}
      />,
    );
    expect(screen.getByText('2 registros semanales de tus últimos 7 días.')).toBeInTheDocument();
  });

  it('keeps estimating with positive averages', () => {
    render(<RetoSemanal netoPorViaje={25} netoPorHora={50} jornadas={5} jornadaCaraId={null} />);
    fireEvent.change(screen.getByLabelText(/meta semanal/i), { target: { value: '5000' } });

    // 5000 / 25 = 200 viajes; 5000 / 50 = 100 horas
    expect(screen.getByText('200')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
    expect(screen.queryByText(mensajeSinMargen)).toBeNull();
  });

  it('asks for data instead of claiming a negative net when there are no averages', () => {
    render(<RetoSemanal netoPorViaje={null} netoPorHora={null} jornadas={0} jornadaCaraId={null} />);

    expect(screen.queryByText(mensajeSinMargen)).toBeNull();
    expect(screen.getByText(/aún no hay datos/i)).toBeInTheDocument();
  });

  it.each([
    ['-5', 'La meta debe ser un número mayor a 0'],
    ['0', 'La meta debe ser un número mayor a 0'],
    ['100001', 'La meta no puede pasar de $100,000 a la semana'],
  ])('shows a clear error and no estimate for a goal of %s', (valor, error) => {
    render(<RetoSemanal netoPorViaje={25} netoPorHora={50} jornadas={5} jornadaCaraId={null} />);
    const campo = screen.getByLabelText(/meta semanal/i);
    fireEvent.change(campo, { target: { value: valor } });

    expect(screen.getByText(error)).toBeInTheDocument();
    expect(campo).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText('Viajes necesarios')).toBeNull();
  });

  it('clears the error once the goal is valid again', () => {
    render(<RetoSemanal netoPorViaje={25} netoPorHora={50} jornadas={5} jornadaCaraId={null} />);
    const campo = screen.getByLabelText(/meta semanal/i);
    fireEvent.change(campo, { target: { value: '-5' } });
    fireEvent.change(campo, { target: { value: '5000' } });

    expect(screen.queryByText(/La meta/)).toBeNull();
    expect(campo).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Viajes necesarios')).toBeInTheDocument();
  });
});
