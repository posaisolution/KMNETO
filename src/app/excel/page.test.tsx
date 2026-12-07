import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';

import { CHECKOUT_URL } from '@/lib/excel/checkout';

import ExcelPage, { metadata } from './page';

afterEach(cleanup);

describe('/excel landing', () => {
  it('shows the main promise and declares the Mexican Spanish locale', () => {
    const { container } = render(<ExcelPage />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'La app te dice que ganas $152 por hora. En realidad ganas $58.',
    );
    expect(container.firstElementChild).toHaveAttribute('lang', 'es-MX');
  });

  it('renders the sections in the requested order', () => {
    render(<ExcelPage />);

    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Míralo funcionando en 1 minuto',
      'El problema',
      'Lo que vas a saber',
      'Qué incluye',
      'También en tu celular',
      'Cómo funciona',
      '¿Para quién es?',
      '$149 MXN · pago único',
      '¿Quién hizo KmNeto?',
      'Preguntas frecuentes',
      'Deja de manejar a ciegas.',
    ]);
  });

  it('sends every buy button to the checkout', () => {
    render(<ExcelPage />);

    const buttons = screen.getAllByRole('link', { name: /quiero saber mi ganancia real/i });

    expect(buttons).toHaveLength(3);
    buttons.forEach((button) => expect(button).toHaveAttribute('href', CHECKOUT_URL));
    expect(screen.getByRole('link', { name: 'Quiero mi Excel' })).toHaveAttribute(
      'href',
      CHECKOUT_URL,
    );
  });

  it('shows a compact price block after the example figures and before the problem', () => {
    render(<ExcelPage />);

    const block = screen.getByRole('group', { name: 'Precio y qué incluye' });
    expect(block).toHaveTextContent('$149 MXN · pago único · 7 días de garantía');
    expect(block).toHaveTextContent(
      'Excel + Guía PDF "Tu Ganancia Real" (9 páginas) + bono de mantenimiento. Sin suscripción.',
    );
    expect(within(block).getByRole('link', { name: 'Quiero mi Excel' })).toBeInTheDocument();

    const figures = screen.getByRole('group', { name: 'Ejemplo, no son tus cifras' });
    const problem = screen.getByRole('heading', { name: 'El problema' });
    expect(figures.compareDocumentPosition(block)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(block.compareDocumentPosition(problem)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('keeps the hero buy button before the new price block', () => {
    render(<ExcelPage />);

    const [hero] = screen.getAllByRole('link', { name: /quiero saber mi ganancia real/i });
    const block = screen.getByRole('group', { name: 'Precio y qué incluye' });
    expect(hero.compareDocumentPosition(block)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('introduces the maker before the FAQ with a decorative initial and a contact link', () => {
    const { container } = render(<ExcelPage />);

    const heading = screen.getByRole('heading', { name: '¿Quién hizo KmNeto?' });
    const section = heading.closest('section')!;
    expect(section).toHaveTextContent(
      'Soy R. Robledo, de Tijuana. Rento autos para choferes de Uber y DiDi, así que veo todos los días lo mismo: la app te dice lo que cobraste, pero no lo que te quedó después de gasolina, renta e imprevistos. Hice esta calculadora para saber la ganancia real por hora, por día y por app, con los números de cada chofer.',
    );
    expect(section).toHaveTextContent('¿Dudas antes de comprar? Escríbeme a acadevly@gmail.com');
    expect(within(section).getByRole('link', { name: 'acadevly@gmail.com' })).toHaveAttribute(
      'href',
      'mailto:acadevly@gmail.com',
    );
    const avatar = section.querySelector('[aria-hidden="true"]');
    expect(avatar).toHaveTextContent(/^R$/);
    expect(within(section).queryAllByRole('img')).toHaveLength(0);

    const faq = screen.getByRole('heading', { name: 'Preguntas frecuentes' });
    expect(heading.compareDocumentPosition(faq)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(container.querySelector('#quien-hizo')).toBe(section);
  });

  it('exposes the sections whose visibility is measured', () => {
    const { container } = render(<ExcelPage />);

    for (const id of ['precio-arriba', 'quien-hizo', 'faq', 'cierre']) {
      expect(container.querySelector(`#${id}`)).not.toBeNull();
    }
  });

  it('shows the example month, the FAQ accordion, images and the way home', () => {
    const { container } = render(<ExcelPage />);

    expect(screen.getByRole('row', { name: /ganancia real \$14,894 38%/i })).toBeInTheDocument();
    expect(container.querySelectorAll('details > summary')).toHaveLength(8);
    expect(screen.getAllByRole('img')).toHaveLength(3);
    expect(screen.getByRole('link', { name: 'Volver a KmNeto' })).toHaveAttribute('href', '/');
  });

  it('states the verified purchase facts next to the price', () => {
    render(<ExcelPage />);

    const list = screen.getByRole('list', { name: 'Datos de tu compra' });

    expect(within(list).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'El pago se hace en Hotmart.',
      'Es un pago único, sin suscripción.',
      'Tienes 7 días de garantía.',
    ]);
  });

  it('links the privacy notice from the footer', () => {
    render(<ExcelPage />);

    expect(
      within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Aviso de privacidad' }),
    ).toHaveAttribute('href', '/privacidad');
  });

  it('labels the hero figures as an example right next to them', () => {
    render(<ExcelPage />);

    const figures = screen.getByRole('group', { name: 'Ejemplo, no son tus cifras' });
    expect(figures).toHaveTextContent('$152/h');
    expect(figures).toHaveTextContent('$58/h');
  });

  it('puts the hero buy button right under the headline and its disclaimer', () => {
    render(<ExcelPage />);

    const headline = screen.getByRole('heading', { level: 1 });
    const note = headline.nextElementSibling!;
    expect(note).toHaveTextContent('Cifras de un chofer de ejemplo');

    const [button] = screen.getAllByRole('link', { name: /quiero saber mi ganancia real/i });
    expect(note.nextElementSibling).toContainElement(button);
    for (const later of [
      screen.getByText(/En 15 minutos ves/),
      screen.getByRole('group', { name: 'Ejemplo, no son tus cifras' }),
    ]) {
      expect(button.compareDocumentPosition(later)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    }
  });

  it('separates what is seen in 15 minutes from what needs two weeks', () => {
    render(<ExcelPage />);

    expect(screen.getByText(/En 15 minutos ves/)).toHaveTextContent(
      'Para saber qué app y qué días te dejan más dinero, anota tu día al menos dos semanas.',
    );
    expect(metadata.description).toMatch(/al menos dos semanas/);
  });

  it('offers the contact email after the FAQ and in the footer', () => {
    render(<ExcelPage />);

    const links = screen.getAllByRole('link', { name: 'acadevly@gmail.com' });
    expect(links).toHaveLength(3);
    links.forEach((link) => expect(link).toHaveAttribute('href', 'mailto:acadevly@gmail.com'));
    expect(screen.getByRole('contentinfo')).toContainElement(links[2]);
  });

  it('exposes SEO and social metadata', () => {
    expect(metadata.title).toBe('Calculadora de Ganancia Real para Choferes · KmNeto');
    expect(metadata.description).toMatch(/cuánto te queda DE VERDAD/);
    expect(metadata.openGraph).toMatchObject({
      locale: 'es_MX',
      images: [expect.objectContaining({ url: '/excel/portada.png' })],
    });
    expect(metadata.twitter).toMatchObject({
      card: 'summary_large_image',
      images: ['/excel/portada.png'],
    });
  });
});
