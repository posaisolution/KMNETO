import { EXCEL_PRICE } from '@/lib/i18n/excel';
import { formatPrecioPro, PRECIO_PRO_MXN } from '@/lib/billing/precio-pro';

const PRECIO_PRO_TXT = formatPrecioPro(PRECIO_PRO_MXN);

export const messages = {
  app: {
    title: 'KmNeto',
    subtitle: 'Calcula cuánto ganas realmente como chofer de plataformas.',
  },

  nav: {
    inicio: 'Inicio',
    queEs: 'Qué es',
    comoFunciona: 'Cómo funciona',
    preguntas: 'Preguntas',
    calcular: 'Calcular',
    entrar: 'Entrar',
  },

  landing: {
    pill: 'Para choferes de Uber, DiDi e inDrive',
    headline: 'Descubre cuánto te queda realmente al volante.',
    subheadline:
      'KmNeto suma gasolina, renta, imprevistos y gastos del día para mostrarte tu ganancia neta. Sin sorpresas, sin adivinar.',
    ctaPrimary: 'Calcular mi ganancia',
    ctaSecondary: 'Ver cómo funciona',
    ctaConditions: 'Gratis y sin registro · Listo en 60 segundos',
    stats: [
      { value: '60s', label: 'Tiempo para calcular' },
      { value: '100%', label: 'Gratis' },
      { value: 'MXN', label: 'Pesos mexicanos' },
    ],
    sampleCard: {
      title: 'Resumen de tu jornada',
      neto: 'Neto del día',
      porHora: 'Neto por hora',
      porKm: 'Neto por km',
      badge: 'EJEMPLO · NO SON TUS CIFRAS',
      netoValor: '$512.62',
      porHoraValor: '$51.26',
      porKmValor: '$2.85',
      resumen: '10 hrs · 180 km · $1,400 ingreso',
      margen: 'Margen 36.6%',
      minimoPorHora: '$88.74/hr mínimo',
    },
    marquee: [
      'Gasolina',
      'Renta',
      'Imprevistos',
      'Propinas',
      'Neto por hora',
      'Costo por km',
      'Margen',
      'Punto de equilibrio',
    ],
    valueProps: {
      title: 'Porque lo que la app muestra no es lo que ganas',
      items: [
        {
          title: 'Suma todos tus costos',
          description:
            'Gasolina, renta, llanta, grúa, multa, alimentación y recarga. Nada se queda fuera.',
        },
        {
          title: 'Descubre tu ganancia real',
          description:
            'Ve cuánto ganas por hora, por kilómetro y cuál es tu margen real.',
        },
        {
          title: 'Decide mejor',
          description:
            'Saber tu punto de equilibrio te dice si vale la pena salir a manejar hoy.',
        },
      ],
    },
    steps: {
      title: 'Cómo funciona',
      items: [
        { title: 'Captura tu día', description: 'Horas, kilómetros e ingreso que te muestra la plataforma.' },
        { title: 'Agrega tus gastos', description: 'Gasolina, renta del período, imprevistos y otros gastos.' },
        { title: 'Revisa tu neto', description: 'Conoce cuánto ganaste de verdad y cuánto cuesta cada kilómetro.' },
      ],
    },
    faq: {
      title: 'Preguntas frecuentes',
      items: [
        {
          question: '¿Es gratis?',
          answer: 'Sí. El cálculo básico es gratuito y no necesitas registrarte.',
        },
        {
          question: '¿Mis datos se guardan?',
          answer:
            'El cálculo es gratis y no necesitas cuenta. Guardar tus jornadas es parte de KmNeto Pro: con Pro las guardamos para mostrarte tu historial y tus promedios.',
        },
        {
          question: '¿Puedo calcular una semana?',
          answer: 'Sí. Solo ingresa los totales del período que quieras revisar.',
        },
        {
          question: '¿Qué plataformas sirven?',
          answer: 'Uber, DiDi, inDrive y cualquier otra donde manejes con tu auto.',
        },
      ],
    },
    trust: {
      title: 'Lo que puedes dar por hecho',
      items: [
        'Calcular es gratis y sin registro.',
        'No te pedimos la contraseña de tus plataformas ni nos conectamos con ellas.',
        'El pago de KmNeto Pro lo procesa Mercado Pago.',
        'Cancelas Pro desde “Mi cuenta” y conservas el acceso hasta la fecha que ya pagaste.',
      ],
    },
    finalCta: {
      title: 'Deja de adivinar cuánto ganas',
      description: 'En menos de un minuto sabrás si tu jornada realmente rindió.',
      cta: 'Empezar a calcular',
    },
    footer: {
      description: 'Calculadora de rentabilidad real para choferes de plataformas en México.',
      copyright: 'Hecho para choferes que quieren saber sus números de verdad.',
    },
  },

  sections: {
    periodo: 'El período',
    gastos: 'Tus gastos',
    resultados: 'Resultados',
  },
  periodo: {
    dia: 'Un día',
    semana: 'Una semana',
  },
  plataforma: {
    label: '¿Con qué app trabajaste?',
    hint: 'Opcional. Toca otra vez la app elegida para quitarla.',
    sin: 'Sin plataforma',
    nombres: {
      UBER: 'Uber',
      DIDI: 'DiDi',
      INDRIVE: 'inDrive',
      VARIAS: 'Varias',
    },
  },
  labels: {
    viajes: 'Viajes del período',
    horasConectado: 'Horas conectado',
    km: 'Kilómetros recorridos',
    ingresoPlataforma: 'Ingreso de la plataforma',
    propinasYEfectivo: 'Propinas y efectivo',
    rentaDia: 'Renta x día',
    rentaSemana: 'Renta x Semana',
    celularRecargas: 'Celular y recargas',
    gastoRealGasolina: 'Gasto real en gasolina',
    rendimientoKmPorLitro: 'Rendimiento del auto',
    precioLitro: 'Precio de la gasolina',
    imprevistos: 'Imprevistos',
    otrosGastosPeriodo: 'Otros gastos del período',
  },
  units: {
    kmPorLitro: 'km/l',
    pesosPorLitro: '$/l',
    pesosPorKm: '$/km',
    pesos: '$',
    km: 'km',
    horas: 'hrs',
    viajes: 'viajes',
    dias: 'días',
  },
  placeholders: {
    number: '0',
    optional: 'Opcional',
  },
  hints: {
    gasolinaEstimada:
      'Se calcula con el rendimiento del auto y el precio por litro que captures.',
  },
  buttons: {
    calcular: 'Calcular',
    limpiar: 'Limpiar',
  },
  excelCta: {
    title: '¿Quieres guardar este cálculo por día y por app, y ver qué días te dejan más?',
    description: `Llévate el Excel completo por ${EXCEL_PRICE} pago único →`,
    note: 'Pago único, sin suscripción.',
    button: 'Ver el Excel',
  },
  whatsapp: {
    ariaLabel: 'Escríbenos por WhatsApp',
    mensajeExcel: 'Hola, tengo una duda sobre el Excel de KmNeto',
    mensajeApp: 'Hola, soy usuario de KmNeto y tengo una duda',
  },
  resultados: {
    neto: 'Ganancia neta',
    netoPorViaje: 'Neto por viaje',
    puntoEquilibrioViaje: 'Mínimo por viaje',
    netoPorHora: 'Neto por hora',
    netoPorKm: 'Neto por km',
    costoPorKm: 'Costo por km',
    margenPct: 'Margen',
    puntoEquilibrioHora: 'Mínimo por hora',
    ingresoTotal: 'Ingreso total',
    costoTotal: 'Costo total',
    desglose: 'Desglose de costos',
    gasolina: 'Gasolina',
    renta: 'Renta',
    celularRecargas: 'Celular y recargas',
    imprevistos: 'Imprevistos',
    otrosGastos: 'Otros gastos',
    historialInsuficiente:
      'Aún no hay kilómetros de historial para suavizar imprevistos: se usaron los reales.',
    comoSeCalcula: 'Cómo se calcula',
    ayudaDe: 'Qué significa',
  },
  explicacionResultado: {
    esteDia: 'Este día',
    estaSemana: 'Esta semana',
    // Capitalized subject + verb for a loss; lowercase for a profit.
    rubros: {
      gasolina: { sujeto: 'La gasolina', sujetoMin: 'la gasolina', verbo: 'se llevó' },
      renta: { sujeto: 'La renta', sujetoMin: 'la renta', verbo: 'se llevó' },
      celularRecargas: {
        sujeto: 'El celular y las recargas',
        sujetoMin: 'el celular y las recargas',
        verbo: 'se llevaron',
      },
      imprevistos: {
        sujeto: 'Los imprevistos',
        sujetoMin: 'los imprevistos',
        verbo: 'se llevaron',
      },
      otrosGastos: { sujeto: 'Otros gastos', sujetoMin: 'otros gastos', verbo: 'se llevaron' },
    },
    perdiste: (cuando: string, monto: string) => `${cuando} perdiste ${monto}.`,
    seLlevo: (sujeto: string, verbo: string, porcentaje: string) =>
      `${sujeto} ${verbo} el ${porcentaje} de lo que cobraste.`,
    minimos: (porViaje: string | null, porHora: string | null) => {
      if (porViaje && porHora) {
        return `Para salir tablas necesitabas al menos ${porViaje} por viaje o ${porHora} por hora.`;
      }
      if (porViaje) return `Para salir tablas necesitabas al menos ${porViaje} por viaje.`;
      if (porHora) return `Para salir tablas necesitabas al menos ${porHora} por hora.`;
      return '';
    },
    quedaron: (monto: string, porHora: string | null) =>
      porHora
        ? `Te quedaron ${monto} limpios: ${porHora} por hora.`
        : `Te quedaron ${monto} limpios.`,
    gastoMasGrande: (sujetoMin: string, porcentaje: string) =>
      `Tu gasto más grande fue ${sujetoMin} (${porcentaje} del ingreso).`,
    tablas: (cuando: string) =>
      `${cuando} quedaste en tablas: lo que cobraste fue justo lo que gastaste.`,
  },
  explicaciones: {
    netoPorViaje:
      'Lo que te queda limpio de cada viaje, ya descontando gasolina, renta, celular, imprevistos y otros gastos.',
    puntoEquilibrioViaje:
      'Lo que te cuesta operar cada viaje. Si el viaje paga menos que esto, estás perdiendo dinero.',
    netoPorHora:
      'Tu ganancia limpia repartida entre las horas conectado. Sirve para comparar jornadas de distinta duración.',
    puntoEquilibrioHora:
      'Lo mínimo que necesitas ganar por hora para no perder dinero: es tu costo por cada hora conectado.',
    netoPorKm:
      'Ganancia limpia por cada kilómetro recorrido, contando también los kilómetros sin pasajero.',
    costoPorKm:
      'Cuánto te cuesta mover el auto cada kilómetro: gasolina, renta, celular, imprevistos y otros gastos.',
    margenPct:
      'Qué parte de lo que entra por la plataforma se convierte en ganancia. Lo que falta se va en costos.',
  },
  errors: {
    required: 'Completa este campo',
    negative: 'El valor no puede ser negativo',
    invalidNumber: 'Escribe un número válido',
    positive: 'Debe ser mayor a 0',
  },

  plan: {
    pro: {
      title: 'KmNeto Pro',
      subtitle: 'Todo lo que necesitas para saber cuánto ganas de verdad, semana tras semana.',
      benefits: [
        'Guarda y corrige tus jornadas',
        'Historial completo, sin límite',
        'Promedios por semana y por mes',
        'Tus mejores días y horarios',
        'Meta semanal para saber cuánto te falta',
      ],
      price: `$${PRECIO_PRO_TXT} MXN al mes · cancela cuando quieras`,
      cta: 'Activar KmNeto Pro',
      ctaPending: 'Abriendo el pago…',
      haveAccount: 'Ya tengo cuenta',
      continueFree: 'Seguir sin Pro',
      alreadyProTitle: 'Ya eres Pro',
      alreadyProBody: 'Tu plan Pro está activo.',
      manage: 'Ver mi cuenta',
      activating: 'Preparando tu pago…',
      errors: {
        alreadyActive: 'Tu suscripción Pro ya está activa. No necesitas pagar de nuevo.',
        generic: 'No pudimos abrir el pago. Intenta de nuevo en un momento.',
        auth: 'Tu sesión terminó. Entra de nuevo para continuar.',
      },
      retry: 'Intentar de nuevo',
    },
    confirmando: {
      title: 'Confirmando tu pago',
      confirming: 'Estamos confirmando tu pago…',
      confirmingHint: 'Puede tardar unos segundos. No cierres esta pantalla.',
      active: '¡Listo, ya eres Pro!',
      activeCta: 'Ir a mi panel',
      pendingCash: 'Tu pago está pendiente',
      pendingCashBody:
        'Cuando se acredite tu pago activaremos Pro automáticamente. Si pagaste en efectivo puede tardar hasta un día.',
      timeout: 'Seguimos confirmando, puedes cerrar esta pantalla.',
      timeoutBody: 'Cuando el pago se acredite, tu plan Pro se activará solo.',
      toDashboard: 'Volver a mi panel',
    },
    emails: {
      paymentFailed: {
        subject: 'No pudimos procesar tu pago de KmNeto Pro',
        title: 'Tu pago no se pudo procesar',
        body: 'Tu pago no se pudo procesar; actualiza tu medio de pago para no perder Pro.',
        cta: 'Actualizar medio de pago',
      },
      accessLost: {
        subject: 'Ya no tienes KmNeto Pro',
        title: 'Ya no tienes Pro',
        body: 'Tu acceso a Pro terminó. Tus datos se conservan: puedes seguir usando la calculadora y ver o eliminar tus jornadas guardadas.',
        cta: 'Reactivar Pro',
      },
    },
    avisos: {
      paymentFailed:
        'Tu pago no se pudo procesar; actualiza tu medio de pago para no perder Pro.',
      paymentFailedCta: 'Actualizar medio de pago',
      accessLost:
        'Ya no tienes Pro. Tus datos se conservan; reactiva Pro cuando quieras.',
      accessLostCta: 'Reactivar Pro',
    },
    cuenta: {
      title: 'Mi cuenta',
      navLink: 'Mi cuenta',
      planLabel: 'Tu plan',
      free: 'Gratis',
      pro: 'Pro',
      proCanceled: (fecha: string) => `Pro cancelado · acceso hasta ${fecha}`,
      accessUntil: 'Acceso hasta',
      subscribeCta: 'Activar KmNeto Pro',
      cancel: 'Cancelar suscripción',
      cancelConfirmTitle: '¿Seguro que quieres cancelar?',
      cancelConfirmBody: (fecha: string | null) =>
        fecha
          ? `Conservas Pro hasta ${fecha}. Después pasarás al plan gratis y tus datos se conservan.`
          : 'Pasarás al plan gratis y tus datos se conservan.',
      cancelLosesTitle: 'Al terminar Pro perderás:',
      cancelLoses: [
        'Métricas y comparación de plataformas',
        'Historial mensual y gráfica',
        'Exportar a Excel (CSV)',
      ],
      cancelKeepsTitle: 'Conservas:',
      cancelKeeps: ['Tus jornadas guardadas', 'Mi carro'],
      cancelConfirmYes: 'Sí, cancelar',
      cancelConfirmNo: 'No, mantener Pro',
      canceling: 'Cancelando…',
      canceledUntil: (fecha: string) => `Conservas Pro hasta ${fecha}`,
      canceledNoDate: 'Tu suscripción fue cancelada.',
      backToDashboard: 'Volver a mi panel',
      accountTitle: 'Tu cuenta',
      emailLabel: 'Correo electrónico',
      nameLabel: 'Nombre',
      supportTitle: 'Ayuda',
      supportLead: '¿Tienes dudas o algún problema? Escríbenos a',
      supportEmail: 'acadevly@gmail.com',
      eliminar: {
        title: 'Eliminar cuenta',
        body: 'Se borran tu cuenta y todos tus datos guardados: jornadas, imprevistos y Mi carro. Si tienes una suscripción activa, la cancelamos primero. Esto no se puede deshacer.',
        inputLabel: 'Para confirmar, escribe ELIMINAR',
        submit: 'Eliminar mi cuenta',
        submitting: 'Eliminando…',
        confirmError: 'Escribe ELIMINAR exactamente como aparece para confirmar.',
        cancelFailed:
          'No pudimos cancelar tu suscripción, así que no eliminamos tu cuenta. Intenta de nuevo en un momento.',
        deleteFailed: 'No pudimos eliminar tu cuenta. Intenta de nuevo en un momento.',
      },
      password: {
        title: 'Cambiar contraseña',
        current: 'Contraseña actual',
        new: 'Contraseña nueva',
        confirm: 'Confirma la contraseña nueva',
        submit: 'Cambiar contraseña',
        submitting: 'Guardando…',
        success: 'Contraseña actualizada',
        wrongCurrent: 'La contraseña actual no es correcta',
        sameAsCurrent: 'La contraseña nueva debe ser distinta de la actual',
      },
    },
    errors: {
      activate: 'No pudimos iniciar tu suscripción. Intenta de nuevo en un momento.',
      cancel: 'No pudimos cancelar tu suscripción. Intenta de nuevo en un momento.',
      alreadyActive: 'Tu suscripción Pro ya está activa.',
    },
    lock: {
      cta: `Activar KmNeto Pro · $${PRECIO_PRO_TXT} MXN/mes`,
      metricasTitle: 'Métricas con KmNeto Pro',
      metricasBody:
        'Mira tus promedios, tus mejores días y fija tu meta semanal para saber cuánto te falta.',
      includesTitle: 'Con KmNeto Pro tienes',
    },
  },

  auth: {
    fields: {
      email: 'Correo electrónico',
      password: 'Contraseña',
      name: 'Tu nombre (opcional)',
      confirmPassword: 'Confirma tu contraseña',
    },
    placeholders: {
      email: 'tucorreo@ejemplo.com',
      password: 'Mínimo 8 caracteres',
      name: 'Cómo te llamas',
    },
    login: {
      title: 'Entra a tu cuenta',
      subtitle: 'Guarda tus jornadas y revisa tu historial.',
      submit: 'Entrar',
      noAccount: '¿Todavía no tienes cuenta?',
      registerLink: 'Crear una gratis',
      forgotLink: 'Olvidé mi contraseña',
    },
    register: {
      title: 'Crea tu cuenta',
      subtitle: 'Crear tu cuenta es gratis. Guardar tus jornadas es parte de KmNeto Pro.',
      submit: 'Crear cuenta',
      hasAccount: '¿Ya tienes cuenta?',
      loginLink: 'Entra aquí',
      privacy: 'Al crear tu cuenta aceptas nuestro uso de tus datos. Con KmNeto Pro guardamos tus cálculos para mostrarte tu historial.',
    },
    forgot: {
      title: 'Recupera tu contraseña',
      subtitle: 'Te enviaremos un enlace a tu correo para crear una nueva.',
      submit: 'Enviar enlace',
      backToLogin: 'Volver a entrar',
      sentTitle: 'Revisa tu correo',
      sentBody:
        'Si existe una cuenta con ese correo, te enviamos un enlace para restablecer tu contraseña. Revisa también la carpeta de spam.',
    },
    reset: {
      title: 'Nueva contraseña',
      subtitle: 'Escribe una contraseña nueva para tu cuenta.',
      submit: 'Guardar contraseña',
      invalidTitle: 'Enlace no válido',
      invalidBody:
        'Este enlace ya se usó o expiró. Pide uno nuevo para continuar.',
      requestNew: 'Pedir un enlace nuevo',
      success: 'Tu contraseña se actualizó. Ya puedes entrar.',
    },
    errors: {
      invalidEmail: 'Escribe un correo válido',
      shortPassword: 'La contraseña debe tener al menos 8 caracteres',
      longPassword: 'La contraseña es demasiado larga',
      longName: 'El nombre es demasiado largo',
      required: 'Completa este campo',
      invalidToken: 'El enlace no es válido',
      expiredToken: 'El enlace expiró. Pide uno nuevo.',
      emailTaken: 'Ya existe una cuenta con ese correo',
      invalidCredentials: 'Correo o contraseña incorrectos',
      locked: 'Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.',
      generic: 'Algo salió mal. Inténtalo de nuevo.',
      passwordsDontMatch: 'Las contraseñas no coinciden',
    },
  },

  install: {
    button: 'Instalar app',
    title: 'Instala KmNeto en tu celular',
    hint: 'Ábrela como una app, sin buscarla en el navegador.',
    iosInstructions: 'Toca Compartir y luego Añadir a pantalla de inicio',
  },

  dashboard: {
    title: 'Tu historial',
    subtitle: 'Tus jornadas guardadas, con tu ganancia real.',
    greeting: 'Hola',
    empty: {
      title: 'Todavía no guardas ninguna jornada',
      body: 'Calcula tu día o tu semana y guárdalo para llevar tu historial.',
      cta: 'Calcular mi ganancia',
    },
    logout: 'Salir',
    savePeriod: 'Guardar en mi historial',
    activateToSave: 'Activa Pro para guardar',
    sessionExpired: 'Tu sesión terminó.',
    planUnavailable:
      'No pudimos comprobar tu plan, así que por ahora no puedes guardar. Intenta más tarde.',
    saved: 'Guardado en tu historial',
    saveError: 'No se pudo guardar. Inténtalo de nuevo.',
    savedAt: 'Guardado',
    deletePeriod: 'Eliminar',
    editPeriod: 'Corregir',
    deleteConfirm: '¿Eliminar esta jornada? Esta acción no se puede deshacer.',
    deleteYes: 'Sí, eliminar',
    deleteNo: 'Cancelar',
    deleted: 'Jornada eliminada',
    deleteError: 'No se pudo eliminar. Inténtalo de nuevo.',
    detailTitle: 'Corregir jornada',
    detailSubtitle: 'Ajusta los datos y guarda los cambios.',
    saveChanges: 'Guardar cambios',
    metricsLink: 'Ver mis métricas',
    miCarroLink: 'Mi carro',
  },

  miCarro: {
    title: 'Mi carro',
    subtitle:
      'Guarda los datos de tu carro una vez y la calculadora los pone por ti. Siempre podrás cambiarlos al calcular.',
    back: 'Volver al historial',
    tipoLabel: '¿Cómo trabajas con tu carro?',
    rentado: 'Rento mi carro',
    propio: 'Es mío',
    propioHint: 'Si es tuyo, no se llena la renta en la calculadora.',
    rentaTitle: 'Renta',
    rentaDia: 'Renta por día',
    rentaSemana: 'Renta por semana',
    gasolinaTitle: 'Gasolina',
    gasolinaHint: 'Se usa cuando estimas la gasolina con rendimiento y precio.',
    rendimientoKmPorLitro: 'Rendimiento del auto',
    precioLitro: 'Precio de la gasolina',
    celularTitle: 'Celular y recargas',
    celularDia: 'Celular y recargas por día',
    celularSemana: 'Celular y recargas por semana',
    independientes:
      'El monto por día y el de por semana son independientes: no se calcula uno a partir del otro.',
    optional: 'Opcional',
    save: 'Guardar mi carro',
    saving: 'Guardando...',
    saved: 'Listo, guardamos los datos de tu carro.',
    invalid: 'Revisa los datos: hay montos fuera de rango.',
    authError: 'Tu sesión terminó. Entra de nuevo para guardar.',
    error: 'No se pudo guardar. Inténtalo de nuevo.',
    usando: 'Usando los datos de Mi carro',
    editar: 'Editar',
    invitacion: 'Guarda los datos de tu carro y registra tu día en 20 segundos',
    invitacionCta: 'Configurar Mi carro',
  },

  metricas: {
    title: 'Tu semana',
    subtitle:
      'Tus promedios y tus mejores días, calculados con tus registros guardados.',
    back: 'Volver al historial',
    empty: {
      title: 'Aún no hay registros guardados',
      body: 'Guarda un día o una semana para ver tus promedios. Los mejores días solo se calculan con registros de "Un día".',
      cta: 'Calcular mi ganancia',
    },
    semana: {
      title: 'Últimos 7 días',
      hint: 'Contados desde tu registro más reciente.',
      neto: 'Neto total',
      viajes: 'Viajes',
      km: 'Kilómetros',
      horas: 'Horas conectado',
      jornadas: 'Jornadas',
      semanasIncluidas: (semanas: number) =>
        semanas === 1
          ? 'Incluye 1 registro semanal.'
          : `Incluye ${semanas} registros semanales.`,
      posibleDobleConteo:
        'Ojo: un registro semanal coincide en fechas con días guardados. El total puede contar esos días dos veces.',
    },
    promedios: {
      title: 'Promedios',
      hint: 'Por viaje y por hora cuentan días y semanas; por jornada, solo días.',
      netoPorJornada: 'Neto por jornada',
      netoPorViaje: 'Neto por viaje',
      netoPorHora: 'Neto por hora',
      sinHoras: 'Captura horas en tus registros para ver este promedio.',
    },
    mejoresDias: {
      title: 'Mejores días',
      hint: 'Promedio de neto según el día en que registraste la jornada.',
      jornadas: 'jornadas',
      unaJornada: 'jornada',
      sinDatos: 'Todavía no hay suficientes jornadas para comparar días.',
    },
    plataformas: {
      title: '¿Qué app te deja más?',
      hint: 'Cada app se calcula con la suma de todos sus días y semanas.',
      sinDatos: 'Registra ganancias de al menos dos apps para compararlas',
      excluyeVarias: 'La opción «Varias» no entra en esta comparación.',
      mejor: 'Mejor por hora',
      porHora: 'Por hora',
      porViaje: 'Por viaje',
      porKm: 'Por km',
    },
    reto: {
      title: 'Reto semanal',
      subtitle:
        'Escribe cuánto quieres ganar a la semana y te decimos cuántos viajes y horas necesitas, con tus promedios.',
      label: 'Meta semanal',
      placeholder: 'Ejemplo: 5000',
      hint: 'Es un estimado. Si mejoras tus viajes por hora, necesitarás menos tiempo.',
      viajes: 'Viajes necesarios',
      horas: 'Horas necesarias',
      sinEstimacion:
        'Aún no hay datos para estimar: registra jornadas con viajes y horas para calcular tu reto.',
      sinMargen:
        'Con tus números actuales no llegas a la meta: cada viaje te cuesta más de lo que te deja. Primero baja tus costos o sube tu ingreso por viaje.',
      errores: {
        noNumero: 'Escribe la meta solo con números',
        noPositiva: 'La meta debe ser un número mayor a 0',
        masDelMaximo: (maximo: string) => `La meta no puede pasar de ${maximo} a la semana`,
      },
      verJornadaCara: 'Ver la jornada donde más gastaste',
      pocasJornadas: 'Estimado con pocas jornadas; mejora conforme registres más',
      base: 'Calculado con',
      baseJornada: 'jornada de tus últimos 7 días.',
      baseJornadas: 'jornadas de tus últimos 7 días.',
      baseConSemanas: (jornadas: number, semanas: number) => {
        const textoSemanas =
          semanas === 1 ? '1 registro semanal' : `${semanas} registros semanales`;
        const textoJornadas = jornadas === 1 ? '1 jornada' : `${jornadas} jornadas`;
        const partes = jornadas === 0 ? textoSemanas : `${textoJornadas} y ${textoSemanas}`;
        return `${partes} de tus últimos 7 días.`;
      },
      baseViaje: 'Neto por viaje',
      baseHora: 'Neto por hora',
    },
    selector: {
      label: 'Periodo',
      opciones: {
        '7d': '7 días',
        mes: 'Este mes',
        'mes-anterior': 'Mes pasado',
        '3m': '3 meses',
      },
      titulos: {
        mes: 'Este mes',
        'mes-anterior': 'Mes pasado',
        '3m': 'Últimos 3 meses',
      },
      hintVentana: 'Con los días y semanas guardados en el periodo elegido.',
    },
    comparacion: {
      vs: {
        '7d': 'vs. los 7 días anteriores',
        mes: 'vs. el mes pasado a esta altura',
        'mes-anterior': 'vs. el mes anterior a ese',
        '3m': 'vs. los 3 meses anteriores',
      },
      sube: 'Subiste',
      baja: 'Bajaste',
      igual: 'Igual',
    },
    grafica: {
      title: 'Neto por semana',
      hint: 'Las últimas 8 semanas, de lunes a domingo.',
      resumen: (semanas: string) => `Neto por semana: ${semanas}.`,
      semana: (inicio: string, neto: string) => `semana del ${inicio}: ${neto}`,
      sinJornadas: 'sin registros',
    },
    exportar: {
      boton: 'Exportar a Excel (CSV)',
      hint: 'Descarga las jornadas del período elegido para abrirlas en Excel.',
      archivo: 'kmneto',
      columnas: {
        fecha: 'Fecha',
        tipo: 'Tipo',
        plataforma: 'Plataforma',
        viajes: 'Viajes',
        horas: 'Horas conectado',
        km: 'Kilómetros',
        ingresoPlataforma: 'Ingreso de la plataforma',
        propinasYEfectivo: 'Propinas y efectivo',
        gasolina: 'Gasolina',
        renta: 'Renta',
        celularRecargas: 'Celular y recargas',
        imprevistos: 'Imprevistos',
        otrosGastos: 'Otros gastos',
        ingresoTotal: 'Ingreso total',
        costoTotal: 'Costo total',
        neto: 'Neto',
        netoPorHora: 'Neto por hora',
        netoPorKm: 'Neto por km',
      },
    },
    dias: {
      '1': 'Lunes',
      '2': 'Martes',
      '3': 'Miércoles',
      '4': 'Jueves',
      '5': 'Viernes',
      '6': 'Sábado',
      '7': 'Domingo',
    },
  },

  privacidad: {
    title: 'Aviso de privacidad',
    updated: 'Última actualización: diciembre de 2026',
    intro:
      'Este aviso explica qué datos guarda KmNeto, para qué los usa y cómo puedes controlarlos. Está escrito para que se entienda, no para esconder nada.',
    sections: [
      {
        title: 'Quién es el responsable',
        body: 'KmNeto es una aplicación para calcular la ganancia real de choferes de plataformas de transporte en México. El responsable del tratamiento de tus datos es el titular del proyecto. Para cualquier asunto relacionado con tus datos, escribe a acadevly@gmail.com.',
      },
      {
        title: 'Qué datos guardamos',
        body: 'Solo si creas una cuenta: tu correo electrónico, tu nombre si decides escribirlo y una contraseña cifrada que ni nosotros podemos leer. Además, con KmNeto Pro guardamos los cálculos que decidas guardar: viajes, horas, kilómetros, ingresos y gastos del período. Si tu plan Pro termina, las jornadas ya guardadas se conservan. No pedimos teléfono, dirección, RFC, CURP, placas ni datos que identifiquen tu vehículo. Si decides llenar “Mi carro”, guardamos la renta, el rendimiento, el precio de la gasolina y el gasto de celular que captures ahí.',
      },
      {
        title: 'Para qué los usamos',
        body: 'Para mostrarte tu historial y tus promedios, y para que puedas recuperar tu contraseña. No vendemos tus datos ni los compartimos con las plataformas de transporte. Los datos de tu cuenta y tus cálculos no se usan para publicidad. La medición de anuncios en la página principal y en la página de venta del Excel se explica más abajo.',
      },
      {
        title: 'Pagos de KmNeto Pro',
        body: 'Si contratas KmNeto Pro, enviamos tu correo a Mercado Pago, junto con un identificador interno de tu cuenta, para crear y cobrar la suscripción. El pago se hace en la página de Mercado Pago: KmNeto no recibe ni guarda los datos de tu tarjeta. Sí guardamos el estado de tu suscripción, para saber hasta cuándo tienes Pro. Mercado Pago trata tus datos conforme a su propio aviso de privacidad.',
      },
      {
        title: 'Correos que te enviamos',
        body: 'Los correos de la aplicación, como la recuperación de contraseña y los avisos sobre tu suscripción, se envían a través de Resend. Para entregarlos, Resend recibe tu dirección de correo y el contenido del mensaje.',
      },
      {
        title: 'Píxel de Meta y cookies en la página principal y en la del Excel',
        body: 'La página principal (/) y la página de venta de la calculadora en Excel (/excel) usan el píxel de Meta, solo si lo aceptas, para medir y mejorar nuestros anuncios en Facebook e Instagram. No lo usamos en la calculadora ni en tu cuenta. Si aceptas, tu navegador carga un programa de Meta que usa cookies (como _fbp y, si llegas desde un anuncio, _fbc) y le avisa a Meta que visitaste esa página, qué secciones viste (por ejemplo, las preguntas frecuentes), que tocaste el botón de calcular (y desde qué parte de la página: arriba, en la barra fija o al final) o, en la página del Excel, el botón de compra. Con ello Meta recibe datos técnicos como tu dirección IP, tu navegador y la dirección de la página, incluidos los parámetros del anuncio. Nosotros no le enviamos tu nombre, correo ni teléfono. Meta puede relacionar esta información con tu cuenta y la trata conforme a su propia política de privacidad. El botón de compra te lleva a Hotmart y conserva los parámetros del enlace con el que llegaste.',
      },
      {
        title: 'Cómo dar o retirar tu consentimiento',
        body: 'En la página principal y en /excel puedes elegir «Aceptar» o «Rechazar»; si rechazas o no eliges, el píxel no se carga. Tu elección se guarda en tu navegador, y si ya habías elegido antes en /excel, volvemos a preguntarte porque cambió lo que medimos. Puedes cambiarla cuando quieras con «Cambiar preferencias de cookies», al final de esas páginas: al rechazar dejamos de enviar datos y borramos las cookies _fbp y _fbc. Esto no borra lo que Meta ya haya recibido. También puedes borrar las cookies desde tu navegador.',
      },
      {
        title: 'Dónde se almacenan',
        body: 'En una base de datos PostgreSQL alojada en Neon y la aplicación corre en Vercel. El acceso está restringido: cada cuenta solo puede consultar sus propios cálculos.',
      },
      {
        title: 'Cuánto tiempo los conservamos',
        body: 'Mientras tu cuenta exista. Si pides la eliminación de tu cuenta, borramos tus datos personales y tus cálculos. Puedes eliminar tu cuenta y todos tus datos guardados desde Mi cuenta.',
      },
      {
        title: 'Tus derechos',
        body: 'Puedes solicitar acceso, corrección, eliminación u oposición al tratamiento de tus datos escribiendo a acadevly@gmail.com. También puedes eliminar cualquier jornada desde tu historial en la aplicación.',
      },
      {
        title: 'Cambios a este aviso',
        body: 'Si cambiamos algo importante, lo avisaremos en la aplicación antes de aplicarlo.',
      },
    ],
    back: 'Volver al inicio',
  },
};
