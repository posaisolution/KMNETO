const PROMISE =
  'En 15 minutos ves cuánto te queda DE VERDAD después de gasolina, renta e imprevistos. Para saber qué app y qué días te dejan más dinero, anota tu día (30 segundos) durante al menos dos semanas.';

/** Single source for the Excel price shown on /excel and in the free calculator. */
export const EXCEL_PRICE = '$149';

/** Copy for the /excel sales landing page (es-MX). */
export const excelMessages = {
  seo: {
    title: 'Calculadora de Ganancia Real para Choferes · KmNeto',
    description: PROMISE,
    imageAlt: 'Calculadora de Ganancia Real de KmNeto',
  },
  cta: `Quiero saber mi ganancia real · ${EXCEL_PRICE} MXN`,
  hero: {
    label: 'PARA CHOFERES DE UBER · DiDi · inDrive',
    title: 'La app te dice que ganas $152 por hora. En realidad ganas $58.',
    note: 'Cifras de un chofer de ejemplo con auto rentado. Tus números dependen de tu ciudad, tu auto y tus horarios.',
    subtitle:
      'En 15 minutos ves cuánto te queda DE VERDAD. Para saber qué app y qué días te dejan más dinero, anota tu día al menos dos semanas.',
    example: {
      label: 'Ejemplo, no son tus cifras',
      badge: 'EJEMPLO · NO SON TUS CIFRAS',
    },
    appPays: { label: 'LA APP TE PAGA', value: '$152/h' },
    realEarnings: { label: 'REALMENTE GANAS', value: '$58/h' },
    terms: 'Pago único · Sin suscripción · Garantía de 7 días',
  },
  priceTop: {
    label: 'Precio y qué incluye',
    headline: `${EXCEL_PRICE} MXN · pago único · 7 días de garantía`,
    detail:
      'Excel + Guía PDF "Tu Ganancia Real" (9 páginas) + bono de mantenimiento. Sin suscripción.',
    cta: 'Quiero mi Excel',
  },
  problem: {
    title: 'El problema',
    body: 'Trabajas 10 o 12 horas, la app te enseña lo que cobraste y aun así no te alcanza. No es tu imaginación: la app no te dice cuánto te costó cobrarlo. Gasolina, renta, celular, la llanta que se ponchó… todo sale de lo mismo. Sin esos números estás manejando a ciegas.',
    caption: 'El mes de ejemplo',
    columns: { concept: 'Concepto', amount: 'Monto', share: 'Porcentaje' },
    income: { concept: 'Lo que cobró', amount: '$39,150', share: '100%' },
    costs: [
      { concept: 'Gasolina', amount: '−$10,245', share: '26%' },
      { concept: 'Renta del auto', amount: '−$11,200', share: '29%' },
      { concept: 'Celular y fijos', amount: '−$276', share: '1%' },
      {
        concept: 'Imprevistos, lavado, comidas',
        amount: '−$2,535',
        share: '6%',
      },
    ],
    profit: { concept: 'GANANCIA REAL', amount: '$14,894', share: '38%' },
  },
  video: {
    title: 'Míralo funcionando en 1 minuto',
    ariaLabel: 'Video de la calculadora en Excel funcionando, de unos 50 segundos',
    caption: 'Datos de ejemplo. Así se ve el Excel con un mes de registros.',
    fallback: 'Tu navegador no puede reproducir este video.',
  },
  learn: {
    title: 'Lo que vas a saber',
    items: [
      'Tu ganancia real por día, semana y mes, ya libre de todos los gastos',
      'Cuánto ganas de verdad por cada hora y por cada kilómetro',
      'Qué app te conviene más: Uber, DiDi o inDrive, con tus propios números',
      'Qué días de la semana te dejan más dinero y cuáles casi nada',
      'A dónde se va cada peso: gasolina, renta, imprevistos',
      'Cuánto te falta para tu meta semanal',
    ],
    imageAlt: 'Tablero de la calculadora en Excel con ingresos, gastos y ganancia real',
    imageCaption: 'El tablero de tu calculadora: todo se calcula solo',
  },
  included: {
    title: 'Qué incluye',
    imageAlt: 'Portada del producto: Excel, guía PDF y bono',
    items: [
      {
        title: 'Calculadora de Ganancia Real (Excel)',
        description:
          'Capturas tu día en 30 segundos y todo se calcula solo. Tablero con tarjetas, tablas y gráficas. Incluye una hoja hecha para el celular.',
      },
      {
        title: 'Guía PDF "Tu Ganancia Real" (9 páginas)',
        description:
          '5 decisiones para ganar más por hora sin manejar más, con ejemplos en pesos y un plan de 14 días.',
      },
      {
        title: 'Bono: Checklist de mantenimiento preventivo (PDF)',
        description:
          'Qué revisar cada día, semana y mes para que un imprevisto no se coma tu semana.',
      },
    ],
  },
  mobile: {
    title: 'También en tu celular',
    body: 'Captura tu día desde el celular con la app gratuita de Excel. Una hoja con botones grandes y tu ganancia de un vistazo.',
    imageAlt: 'Hoja para celular de la calculadora con la ganancia del día, la semana y el mes',
  },
  steps: {
    title: 'Cómo funciona',
    items: [
      'Llenas una sola vez los datos de tu auto: renta, rendimiento y precio de la gasolina.',
      'Cada día que trabajas capturas horas, km y lo que te pagó la app.',
      'Abres el Resumen y ves tu ganancia real, tu mejor app y tus mejores días.',
    ],
  },
  audience: {
    title: '¿Para quién es?',
    yes: {
      title: 'Es para',
      items: [
        'Choferes de apps que quieren saber cuánto ganan de verdad',
        'Quienes rentan el auto o lo están pagando y sienten que trabajan para el dueño',
        'Quienes manejan en dos apps y no saben cuál les conviene',
      ],
    },
    no: {
      title: 'No es para',
      items: [
        'Quien busca un truco para ganar dinero sin trabajar',
        'Quien no está dispuesto a anotar su día (30 segundos) durante al menos dos semanas',
      ],
    },
  },
  price: {
    title: `${EXCEL_PRICE} MXN · pago único`,
    includes: [
      'Calculadora de Ganancia Real (Excel)',
      'Guía PDF "Tu Ganancia Real" (9 páginas)',
      'Bono: Checklist de mantenimiento preventivo (PDF)',
    ],
    factsLabel: 'Datos de tu compra',
    facts: [
      'Pagas en Hotmart con tarjeta o en efectivo en OXXO.',
      'Es un pago único, sin suscripción.',
      'Tienes 7 días de garantía.',
    ],
    guaranteeTitle: 'Garantía de 7 días',
    guarantee:
      'Prueba la calculadora 7 días. Si en ese tiempo no descubres algo de tu ganancia que no sabías, pide tu reembolso desde Hotmart y te devolvemos el 100%.',
  },
  guarantee: {
    title: 'Compra segura y garantía de 7 días',
    intro:
      'El pago y la entrega los gestiona Hotmart, una plataforma internacional de venta de productos digitales. Tú solo pagas, descargas y empiezas.',
    payment: {
      title: 'Un solo pago',
      body: `${EXCEL_PRICE} MXN, una sola vez. Sin suscripción ni cargos después. Puedes pagar con tarjeta o en efectivo en OXXO.`,
      note: 'Tus datos de pago los maneja Hotmart; nosotros no los vemos.',
    },
    delivery: {
      title: '¿Cómo recibes tu Excel?',
      steps: [
        'Pagas en Hotmart con tarjeta, o generas tu ficha y la pagas en una tienda OXXO.',
        'Cuando Hotmart confirma tu pago, te llega un correo de "Compra aprobada" con tus datos de acceso.',
        'Entras a Hotmart con ese correo, abres "Mis compras" y descargas los 3 archivos.',
      ],
      oxxoNote: 'Con OXXO, el acceso llega cuando se confirma tu pago, no al instante.',
    },
    refund: {
      title: '7 días para pedir tu reembolso',
      body: 'Prueba la calculadora. Si en 7 días después de tu compra no te sirve, pide tu reembolso desde Hotmart y te devolvemos el 100% de tu dinero.',
      how: 'Pídelo desde Hotmart antes de que se cumplan los 7 días. Te piden el correo de tu compra y tu código de transacción, que viene en el correo de confirmación.',
      contactLead: '¿Necesitas ayuda con tu reembolso? Escríbenos a',
    },
  },
  faq: {
    title: 'Preguntas frecuentes',
    items: [
      {
        question: '¿Necesito saber usar Excel?',
        answer:
          'No. Solo escribes en las celdas amarillas: fecha, app, horas, km y lo que te pagó. Todo lo demás se calcula solo, y las fórmulas están protegidas para que no se borren por error.',
      },
      {
        question: '¿Lo puedo usar en el celular?',
        answer:
          'Sí. Con la app gratuita de Excel para Android o iPhone. Trae una hoja "Celular" con botones grandes para capturar tu día y ver tu ganancia de un vistazo.',
      },
      {
        question: '¿Sirve si el auto es mío y no lo rento?',
        answer:
          'Sí. En la configuración eliges "Propio" y la renta deja de contarse. Puedes agregar el pago del auto y el seguro como gastos fijos.',
      },
      {
        question: '¿Sirve para Uber, DiDi e inDrive?',
        answer:
          'Sí, y para cualquier otra app. Si trabajas en dos apps el mismo día, capturas una fila por cada una y la calculadora te dice cuál te paga mejor por hora.',
      },
      {
        question: '¿Y si no sé cuánto gasto de gasolina?',
        answer:
          'La calculadora la estima con tus km, el rendimiento de tu auto y el precio del litro. Si prefieres, puedes capturar tus cargas reales.',
      },
      {
        question: '¿Es un pago único?',
        answer: 'Sí. Pagas una vez y los archivos son tuyos. No hay suscripción.',
      },
      {
        question: '¿Puedo pagar en efectivo?',
        answer:
          'Sí. En Hotmart puedes pagar con tarjeta o generar una ficha para pagar en efectivo en una tienda OXXO. Con OXXO, tu acceso llega cuando se confirma el pago.',
      },
      {
        question: '¿Cómo pido mi reembolso?',
        answer:
          'Dentro de los 7 días después de tu compra, lo pides desde Hotmart con el correo y el código de transacción de tu compra. Si tienes dudas, escríbenos.',
      },
      {
        question: '¿Cómo lo recibo?',
        answer:
          'En cuanto se confirma tu pago, Hotmart te da acceso para descargar los 3 archivos.',
      },
      {
        question: '¿Y si no me sirve?',
        answer: 'Tienes 7 días de garantía. Si no te sirve, pides tu reembolso desde Hotmart.',
      },
    ],
  },
  about: {
    title: '¿Quién hizo KmNeto?',
    initial: 'R',
    body: 'Soy R. Robledo, de Tijuana. Rento autos para choferes de Uber y DiDi, así que veo todos los días lo mismo: la app te dice lo que cobraste, pero no lo que te quedó después de gasolina, renta e imprevistos. Hice esta calculadora para saber la ganancia real por hora, por día y por app, con los números de cada chofer.',
    contactLead: '¿Dudas antes de comprar? Escríbeme a',
  },
  contact: { lead: '¿Tienes dudas? Escríbenos a', email: 'acadevly@gmail.com' },
  closing: { title: 'Deja de manejar a ciegas.' },
  consent: {
    title: 'Aviso de cookies',
    body: '¿Aceptas que usemos el píxel de Meta (cookies) para medir los resultados de nuestros anuncios? Si rechazas, la página funciona igual.',
    accept: 'Aceptar',
    reject: 'Rechazar',
    privacy: 'Aviso de privacidad',
    change: 'Cambiar preferencias de cookies',
    status: {
      accepted: 'Ahora: aceptaste el píxel de Meta.',
      rejected: 'Ahora: rechazaste el píxel de Meta.',
    },
  },
  footer: {
    copyright: '© 2026 KmNeto',
    legal:
      'Uber, DiDi e inDrive son marcas de sus respectivos dueños. Este producto no está afiliado ni respaldado por ellas. Este sitio no forma parte de Facebook ni de Meta Platforms, Inc. Los resultados dependen de cada persona; las cifras mostradas son de un ejemplo.',
    privacy: 'Aviso de privacidad',
    back: 'Volver a KmNeto',
  },
} as const;
