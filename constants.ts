export const MESSAGE_TEMPLATES = {
  WELCOME: (name: string, date: string, capital: number, linkContract: string, linkCi: string) => `
Hola ${name}! 👋
Bienvenido a FINIX. Tu inicio operativa será el ${date}.
Tu capital inicial: ${capital.toLocaleString('es-BO')} Bs.

Contrato: ${linkContract}
CI: ${linkCi}

Gracias por confiar en FINIX. Tomaste una decisión inteligente para tu futuro 🙌
  `,
  PRE_PAYMENT: (name: string, date: string, period: string) => `
Hola ${name}!
El ${date} corresponde tu rendimiento de ${period}.

Por favor indícanos si deseas:
• Retirar
• Reinvertir
• Retiro parcial (monto)

Cada mes tomas decisiones que construyen tu futuro financiero 🌟
  `,
  PAYMENT: (name: string, period: string, amount: number, linkExtract: string) => `
Hola ${name}!
Hoy procesamos tu rendimiento de ${period}: ${amount.toLocaleString('es-BO')} Bs.

Tu extracto: ${linkExtract}

Seguimos creciendo juntos 💛📈
  `
};

export const TIERS = [
  { min: 0, max: 20999, percent: 0.08 },
  { min: 21000, max: 70999, percent: 0.12 },
  { min: 71000, max: Infinity, percent: 0.16 },
];