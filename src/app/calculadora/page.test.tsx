import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import CalculadoraClient from './calculadora-client';
import CalculadoraPage from './page';
import { auth } from '@/lib/auth';
import { savePeriodoAction } from '@/lib/actions/periodos';
import { getAccesoPro } from '@/lib/billing/acceso-usuario';
import { prisma } from '@/lib/prisma';
import { getPerfilCarro, savePerfilCarroAction } from '@/lib/actions/perfil-carro';
import type { PerfilCarro } from '@/lib/perfil-carro';

vi.mock('@/lib/actions/periodos', () => ({
  savePeriodoAction: vi.fn(async () => ({ ok: false, reason: 'auth' })),
  updatePeriodoAction: vi.fn(async () => ({ ok: false, reason: 'auth' })),
}));

vi.mock('@/lib/actions/perfil-carro', () => ({
  getPerfilCarro: vi.fn(async () => null),
  savePerfilCarroAction: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/lib/auth', () => ({
  auth: vi.fn(async () => null),
}));

vi.mock('@/lib/billing/acceso-usuario', () => ({
  getAccesoPro: vi.fn(async () => ({ isPro: false })),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: { periodo: { findFirst: vi.fn(async () => null) } },
}));

const authMock = vi.mocked(auth);
const findFirstMock = vi.mocked(prisma.periodo.findFirst);
const accesoMock = vi.mocked(getAccesoPro);

function fillRequiredRealValues() {
  fireEvent.change(screen.getByLabelText(/viajes del período/i), {
    target: { value: '40' },
  });
  fireEvent.change(screen.getByLabelText(/horas conectado/i), {
    target: { value: '10' },
  });
  fireEvent.change(screen.getByLabelText(/kilómetros recorridos/i), {
    target: { value: '180' },
  });
  fireEvent.change(screen.getByLabelText(/ingreso de la plataforma/i), {
    target: { value: '1400' },
  });
}

function fillRealCosts() {
  fireEvent.change(screen.getByLabelText(/gasto real en gasolina/i), {
    target: { value: '350' },
  });
  fireEvent.change(screen.getByLabelText(/renta x d[ií]a/i), {
    target: { value: '400' },
  });
  fireEvent.change(screen.getByLabelText(/celular y recargas/i), {
    target: { value: '100' },
  });
}

const calcular = () =>
  fireEvent.click(screen.getByRole('button', { name: /^calcular$/i }));

describe('CalculadoraPage', () => {
  it('calcula y muestra resultados con los gastos de bolsillo', () => {
    render(<CalculadoraClient />);

    fillRequiredRealValues();
    fillRealCosts();
    calcular();

    // Gasolina 350 + renta 400 + celular 100 = 850; neto 1,400 - 850 = 550.
    expect(screen.getByText(/ganancia neta/i)).toBeInTheDocument();
    expect(screen.getByText(/^\$550\.00$/)).toBeInTheDocument();
  });

  it('ofrece el Excel solo después de calcular, en la versión gratuita', () => {
    render(<CalculadoraClient />);

    expect(screen.queryByRole('link', { name: /ver el excel/i })).not.toBeInTheDocument();

    fillRequiredRealValues();
    fillRealCosts();
    calcular();

    expect(screen.getByRole('link', { name: /ver el excel/i })).toHaveAttribute('href', '/excel');
  });

  it('no ofrece el Excel a quien ya tiene sesión', () => {
    render(<CalculadoraClient showHistoryLink />);

    fillRequiredRealValues();
    fillRealCosts();
    calcular();

    expect(screen.queryByRole('link', { name: /ver el excel/i })).not.toBeInTheDocument();
  });

  it('muestra las métricas por viaje como denominador principal', () => {
    render(<CalculadoraClient />);

    fillRequiredRealValues();
    fillRealCosts();
    calcular();

    // Neto 550 / 40 viajes = 13.75
    expect(screen.getByText(/\$13\.75/i)).toBeInTheDocument();
    // Costo 850 / 40 viajes = 21.25
    expect(screen.getByText(/\$21\.25/i)).toBeInTheDocument();
  });

  it('oculta las métricas por hora cuando no se capturan horas', () => {
    render(<CalculadoraClient />);

    fireEvent.change(screen.getByLabelText(/viajes del período/i), {
      target: { value: '40' },
    });
    fireEvent.change(screen.getByLabelText(/kilómetros recorridos/i), {
      target: { value: '180' },
    });
    fireEvent.change(screen.getByLabelText(/ingreso de la plataforma/i), {
      target: { value: '1400' },
    });
    fillRealCosts();
    calcular();

    expect(screen.queryByText(/neto por hora/i)).not.toBeInTheDocument();
    expect(screen.getByText(/\$13\.75/i)).toBeInTheDocument();
  });

  it('cambia la etiqueta de la renta según el período', () => {
    render(<CalculadoraClient />);

    expect(screen.getByLabelText(/renta x d[ií]a/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /una semana/i }));

    expect(screen.getByLabelText(/renta x semana/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/renta x d[ií]a/i)).not.toBeInTheDocument();
  });

  it('ya no muestra la sección del auto', () => {
    render(<CalculadoraClient />);

    expect(screen.queryByText(/tu auto/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/valor del auto/i)).not.toBeInTheDocument();
  });

  it('explica una métrica al tocar el botón de ayuda', () => {
    render(<CalculadoraClient />);

    fillRequiredRealValues();
    fillRealCosts();
    calcular();

    const ayuda = screen.getByRole('button', {
      name: /qué significa neto por viaje/i,
    });
    expect(ayuda).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(ayuda);

    expect(ayuda).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText(/ganancia neta ÷ viajes = \$550\.00 ÷ 40 = \$13\.75/i)
    ).toBeInTheDocument();
  });

  it('calcula gasolina estimada con rendimiento y precio', () => {
    render(<CalculadoraClient />);

    fillRequiredRealValues();
    fireEvent.click(screen.getByRole('button', { name: /estimar/i }));
    fireEvent.change(screen.getByLabelText(/rendimiento del auto/i), {
      target: { value: '12' },
    });
    fireEvent.change(screen.getByLabelText(/precio de la gasolina/i), {
      target: { value: '24' },
    });
    fireEvent.change(screen.getByLabelText(/renta x d[ií]a/i), {
      target: { value: '400' },
    });
    fireEvent.change(screen.getByLabelText(/celular y recargas/i), {
      target: { value: '100' },
    });
    calcular();

    // 180 km / 12 km/l = 15 l * $24/l = $360 de gasolina.
    // Costo 360 + 400 + 100 = 860; neto 1,400 - 860 = 540.
    expect(screen.getByText(/ganancia neta/i)).toBeInTheDocument();
    expect(screen.getByText(/^\$540\.00$/)).toBeInTheDocument();
  });

  it('limpia los campos y el resultado al cambiar de período', () => {
    render(<CalculadoraClient />);

    fillRequiredRealValues();
    fillRealCosts();
    calcular();
    expect(screen.getByText(/ganancia neta/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /una semana/i }));

    expect(screen.getByLabelText(/viajes del período/i)).toHaveValue('');
    expect(screen.getByLabelText(/renta x semana/i)).toHaveValue('');
    expect(screen.getByLabelText(/ingreso de la plataforma/i)).toHaveValue('');
    expect(screen.queryByText(/ganancia neta/i)).not.toBeInTheDocument();
  });

  it('no borra los campos al tocar el período que ya está activo', () => {
    render(<CalculadoraClient />);

    fireEvent.change(screen.getByLabelText(/viajes del período/i), {
      target: { value: '40' },
    });

    fireEvent.click(screen.getByRole('button', { name: /un día/i }));

    expect(screen.getByLabelText(/viajes del período/i)).toHaveValue('40');
  });

  it('solo acepta números en los campos', () => {
    render(<CalculadoraClient />);

    const viajes = screen.getByLabelText(/viajes del período/i);

    fireEvent.change(viajes, { target: { value: '12abc' } });
    expect(viajes).toHaveValue('12');

    fireEvent.change(viajes, { target: { value: '1.2.3' } });
    expect(viajes).toHaveValue('1.23');

    fireEvent.change(viajes, { target: { value: 'abc' } });
    expect(viajes).toHaveValue('');
  });

  it('muestra errores de validación cuando faltan campos requeridos', () => {
    render(<CalculadoraClient />);

    calcular();

    expect(screen.getAllByText(/completa este campo/i).length).toBeGreaterThanOrEqual(4);
  });
});

describe('CalculadoraPage — navegación de regreso', () => {
  it('con sesión regresa al dashboard y muestra la liga al historial', async () => {
    authMock.mockResolvedValue({ user: { id: 'user-1' } } as never);

    render(await CalculadoraPage());

    expect(screen.getByRole('link', { name: /volver/i })).toHaveAttribute(
      'href',
      '/dashboard'
    );
    expect(screen.getByRole('link', { name: /tu historial/i })).toHaveAttribute(
      'href',
      '/dashboard'
    );
  });

  it('en la versión gratuita regresa a la landing y no ofrece historial', async () => {
    authMock.mockResolvedValue(null as never);

    render(await CalculadoraPage());

    expect(screen.getByRole('link', { name: /volver/i })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('link', { name: /tu historial/i })).not.toBeInTheDocument();
  });
});

describe('CalculadoraPage — guardar es Pro', () => {
  async function calcularEnPagina() {
    render(await CalculadoraPage());
    fillRequiredRealValues();
    fillRealCosts();
    calcular();
  }

  const guardar = () => screen.queryByRole('button', { name: /guardar en mi historial/i });

  it.each([
    ['sin sesión', null],
    ['con sesión sin Pro', { user: { id: 'user-1' } }],
  ])('%s calcula y ofrece activar Pro en lugar de guardar', async (_caso, session) => {
    authMock.mockResolvedValue(session as never);
    accesoMock.mockResolvedValue({ isPro: false } as never);

    await calcularEnPagina();

    expect(screen.getByText(/ganancia neta/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /activa pro para guardar/i })).toHaveAttribute(
      'href',
      '/pro',
    );
    expect(guardar()).not.toBeInTheDocument();
  });

  it('con Pro muestra el botón de guardar', async () => {
    authMock.mockResolvedValue({ user: { id: 'user-1' } } as never);
    accesoMock.mockResolvedValue({ isPro: true } as never);

    await calcularEnPagina();

    expect(guardar()).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /activa pro para guardar/i }),
    ).not.toBeInTheDocument();
  });

  it('si no se puede leer el plan, calcula sin guardar y no pide activar Pro', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    authMock.mockResolvedValue({ user: { id: 'user-1' } } as never);
    accesoMock.mockRejectedValueOnce(new Error('db down'));

    await calcularEnPagina();

    expect(screen.getByText(/ganancia neta/i)).toBeInTheDocument();
    expect(screen.getByText(/no pudimos comprobar tu plan/i)).toBeInTheDocument();
    expect(guardar()).not.toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /activa pro para guardar/i }),
    ).not.toBeInTheDocument();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it.each([
    ['pro', /activa pro para guardar/i, '/pro'],
    ['auth', /entrar/i, '/login'],
  ] as const)('si el servidor responde "%s" ofrece la salida', async (reason, name, href) => {
    authMock.mockResolvedValue({ user: { id: 'user-1' } } as never);
    accesoMock.mockResolvedValue({ isPro: true } as never);
    vi.mocked(savePeriodoAction).mockResolvedValueOnce({ ok: false, reason });

    await calcularEnPagina();
    fireEvent.click(guardar()!);

    expect(await screen.findByRole('link', { name })).toHaveAttribute('href', href);
  });
});

describe('CalculadoraPage — plataforma', () => {
  const radio = (name: string) => screen.getByRole('radio', { name });

  it('no obliga a elegir plataforma para calcular', () => {
    render(<CalculadoraClient />);

    expect(screen.getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true);
    fillRequiredRealValues();
    fillRealCosts();
    calcular();

    expect(screen.getByText(/ganancia neta/i)).toBeInTheDocument();
  });

  it('selecciona una app y la quita al tocarla otra vez', () => {
    render(<CalculadoraClient />);

    fireEvent.click(radio('Uber'));
    expect(radio('Uber')).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(radio('DiDi'));
    expect(radio('Uber')).toHaveAttribute('aria-checked', 'false');
    expect(radio('DiDi')).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(radio('DiDi'));
    expect(radio('DiDi')).toHaveAttribute('aria-checked', 'false');
  });

  it('conserva la app al cambiar de período', () => {
    render(<CalculadoraClient initialPlataforma="INDRIVE" />);

    fireEvent.click(screen.getByRole('button', { name: /una semana/i }));

    expect(radio('inDrive')).toHaveAttribute('aria-checked', 'true');
  });

  it('con Pro guarda la app elegida', async () => {
    authMock.mockResolvedValue({ user: { id: 'user-1' } } as never);
    accesoMock.mockResolvedValue({ isPro: true } as never);
    vi.mocked(savePeriodoAction).mockResolvedValue({ ok: true });
    render(await CalculadoraPage());

    fireEvent.click(radio('Uber'));
    fillRequiredRealValues();
    fillRealCosts();
    calcular();
    fireEvent.click(screen.getByRole('button', { name: /guardar en mi historial/i }));

    await screen.findByText(/guardado en tu historial/i);
    expect(savePeriodoAction).toHaveBeenLastCalledWith(
      expect.objectContaining({ plataforma: 'UBER' }),
    );
  });

  it('guarda sin app cuando no se eligió ninguna', async () => {
    authMock.mockResolvedValue({ user: { id: 'user-1' } } as never);
    accesoMock.mockResolvedValue({ isPro: true } as never);
    findFirstMock.mockResolvedValueOnce(null);
    vi.mocked(savePeriodoAction).mockResolvedValue({ ok: true });
    render(await CalculadoraPage());

    fillRequiredRealValues();
    fillRealCosts();
    calcular();
    fireEvent.click(screen.getByRole('button', { name: /guardar en mi historial/i }));

    await screen.findByText(/guardado en tu historial/i);
    expect(savePeriodoAction).toHaveBeenLastCalledWith(
      expect.objectContaining({ plataforma: null }),
    );
  });

  it('propone la app de la última jornada guardada, filtrando por usuario', async () => {
    authMock.mockResolvedValue({ user: { id: 'user-1' } } as never);
    accesoMock.mockResolvedValue({ isPro: true } as never);
    findFirstMock.mockResolvedValueOnce({ plataforma: 'INDRIVE' } as never);

    render(await CalculadoraPage());

    expect(radio('inDrive')).toHaveAttribute('aria-checked', 'true');
    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-1', deletedAt: null },
        orderBy: { createdAt: 'desc' },
      }),
    );
  });

  it('sin sesión no consulta la base y no propone ninguna app', async () => {
    authMock.mockResolvedValue(null as never);
    findFirstMock.mockClear();

    render(await CalculadoraPage());

    expect(findFirstMock).not.toHaveBeenCalled();
    expect(screen.getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true);
  });

  it('si la consulta falla, la calculadora sigue sin app propuesta', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    authMock.mockResolvedValue({ user: { id: 'user-1' } } as never);
    accesoMock.mockResolvedValue({ isPro: true } as never);
    findFirstMock.mockRejectedValueOnce(new Error('db down'));

    render(await CalculadoraPage());

    expect(screen.getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true);
    log.mockRestore();
  });
});

describe('CalculadoraPage — Mi carro', () => {
  const perfil: PerfilCarro = {
    esRentado: true,
    rentaDia: 350,
    rentaSemana: 2100,
    rendimientoKmPorLitro: 12,
    precioLitro: 24.5,
    celularDia: 20,
    celularSemana: 120,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('prefills the per-day values and shows the Mi carro line with an edit link', () => {
    render(<CalculadoraClient miCarro={{ perfil }} />);

    expect(screen.getByLabelText(/renta x d[ií]a/i)).toHaveValue('350');
    expect(screen.getByLabelText(/celular y recargas/i)).toHaveValue('20');
    expect(screen.getByText(/usando los datos de mi carro/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /editar/i })).toHaveAttribute(
      'href',
      '/dashboard/mi-carro',
    );
    expect(screen.queryByText(/registra tu día en 20 segundos/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /estimar/i }));
    expect(screen.getByLabelText(/rendimiento del auto/i)).toHaveValue('12');
    expect(screen.getByLabelText(/precio de la gasolina/i)).toHaveValue('24.5');
  });

  it('switching to a week prefills the weekly amounts, never a derivation of the daily ones', () => {
    render(<CalculadoraClient miCarro={{ perfil }} />);

    fireEvent.click(screen.getByRole('button', { name: /una semana/i }));

    expect(screen.getByLabelText(/renta x semana/i)).toHaveValue('2100');
    expect(screen.getByLabelText(/celular y recargas/i)).toHaveValue('120');

    fireEvent.click(screen.getByRole('button', { name: /un día/i }));
    expect(screen.getByLabelText(/renta x d[ií]a/i)).toHaveValue('350');
  });

  it('leaves the week blank when only the daily amounts were saved', () => {
    render(
      <CalculadoraClient
        miCarro={{ perfil: { ...perfil, rentaSemana: null, celularSemana: null } }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /una semana/i }));

    expect(screen.getByLabelText(/renta x semana/i)).toHaveValue('');
    expect(screen.getByLabelText(/celular y recargas/i)).toHaveValue('');
  });

  it('does not prefill rent for an own car', () => {
    render(<CalculadoraClient miCarro={{ perfil: { ...perfil, esRentado: false } }} />);

    expect(screen.getByLabelText(/renta x d[ií]a/i)).toHaveValue('');
    expect(screen.getByLabelText(/celular y recargas/i)).toHaveValue('20');
  });

  it('keeps the prefilled values editable, uses what was edited, and never writes the profile', () => {
    render(<CalculadoraClient miCarro={{ perfil }} />);

    fillRequiredRealValues();
    fireEvent.change(screen.getByLabelText(/renta x d[ií]a/i), { target: { value: '400' } });
    fireEvent.change(screen.getByLabelText(/gasto real en gasolina/i), {
      target: { value: '350' },
    });
    calcular();

    // Ingreso 1,400; costo 350 + 400 (editado) + 20 (celular de Mi carro) = 770; neto 630.
    expect(screen.getByText(/^\$630\.00$/)).toBeInTheDocument();
    expect(savePerfilCarroAction).not.toHaveBeenCalled();
  });

  it('a field the user edited does not survive a period switch (fresh capture), prefill returns', () => {
    render(<CalculadoraClient miCarro={{ perfil }} />);

    fireEvent.change(screen.getByLabelText(/renta x d[ií]a/i), { target: { value: '999' } });
    fireEvent.click(screen.getByRole('button', { name: /una semana/i }));

    expect(screen.getByLabelText(/renta x semana/i)).toHaveValue('2100');
  });

  it('logged in without a profile: invitation to Mi carro, nothing prefilled', () => {
    render(<CalculadoraClient miCarro={{ perfil: null }} />);

    expect(screen.getByText(/registra tu día en 20 segundos/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /configurar mi carro/i })).toHaveAttribute(
      'href',
      '/dashboard/mi-carro',
    );
    expect(screen.queryByText(/usando los datos de mi carro/i)).toBeNull();
    expect(screen.getByLabelText(/renta x d[ií]a/i)).toHaveValue('');
  });

  it('anonymous visitors see neither the line nor the invitation', () => {
    render(<CalculadoraClient />);

    expect(screen.queryByText(/mi carro/i)).toBeNull();
    expect(screen.queryByText(/20 segundos/i)).toBeNull();
  });

  it('editing a saved jornada is not prefilled from the profile', () => {
    render(
      <CalculadoraClient
        periodoId="p1"
        initialValues={{ viajes: '10' }}
        miCarro={{ perfil }}
      />,
    );

    expect(screen.getByLabelText(/renta x d[ií]a/i)).toHaveValue('');
    expect(screen.queryByText(/usando los datos de mi carro/i)).toBeNull();
  });

  it('the page loads the profile for a signed-in user only', async () => {
    authMock.mockResolvedValue({ user: { id: 'user-1' } } as never);
    vi.mocked(getPerfilCarro).mockResolvedValue(perfil);
    render(await CalculadoraPage());

    expect(getPerfilCarro).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(/renta x d[ií]a/i)).toHaveValue('350');
  });

  it('the page does not read any profile for an anonymous visitor', async () => {
    authMock.mockResolvedValue(null as never);
    render(await CalculadoraPage());

    expect(getPerfilCarro).not.toHaveBeenCalled();
    expect(screen.queryByText(/20 segundos/i)).toBeNull();
  });
});

describe('CalculadoraPage — explicación del resultado', () => {
  function capturar(valores: Record<string, string>) {
    for (const [etiqueta, valor] of Object.entries(valores)) {
      fireEvent.change(screen.getByLabelText(new RegExp(etiqueta, 'i')), {
        target: { value: valor },
      });
    }
  }

  it('explica una pérdida debajo de la ganancia neta, también en la versión gratuita', () => {
    render(<CalculadoraClient />);

    // costo = 500 + 2143 = 2643; neto = 2594.30 - 2643 = -48.70
    // renta = 2143 / 2594.30 = 82.6% -> 83%; mínimos 2643/10 = 264.30 y 2643/6 = 440.50
    capturar({
      'viajes del período': '10',
      'horas conectado': '6',
      'kilómetros recorridos': '100',
      'ingreso de la plataforma': '2594.30',
      'gasto real en gasolina': '500',
      'renta x d[ií]a': '2143',
    });
    calcular();

    const mensaje = screen.getByRole('status');
    expect(mensaje).toHaveTextContent(
      'Este día perdiste $48.70. La renta se llevó el 83% de lo que cobraste. ' +
        'Para salir tablas necesitabas al menos $264.30 por viaje o $440.50 por hora.',
    );
    expect(screen.getByText(/ganancia neta/i).parentElement).toContainElement(mensaje);
  });

  it('usa el texto de semana cuando el período es una semana', () => {
    render(<CalculadoraClient initialTipo="semana" />);

    capturar({
      'viajes del período': '10',
      'kilómetros recorridos': '100',
      'ingreso de la plataforma': '100',
      'gasto real en gasolina': '300',
    });
    calcular();

    expect(screen.getByRole('status')).toHaveTextContent(/^Esta semana perdiste \$200\.00\./);
  });

  it('explica una ganancia con el neto por hora', () => {
    render(<CalculadoraClient />);

    // neto = 1400 - 850 = 550; 550 / 10 horas = 55; renta 400 / 1400 = 28.57% -> 29%
    fillRequiredRealValues();
    fillRealCosts();
    calcular();

    expect(screen.getByRole('status')).toHaveTextContent(
      'Te quedaron $550.00 limpios: $55.00 por hora. ' +
        'Tu gasto más grande fue la renta (29% del ingreso).',
    );
  });

  it('no muestra ninguna explicación antes de calcular', () => {
    render(<CalculadoraClient />);

    expect(screen.queryByRole('status')).toBeNull();
  });
});
