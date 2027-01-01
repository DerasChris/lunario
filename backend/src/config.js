const env = process.env;

export const config = {
  // Solo este servidor puede hablar con la API; las visitas entran por Laravel.
  host: env.HOST || '127.0.0.1',
  port: Number(env.PORT || 4000),
  db: {
    host: env.DB_HOST || '127.0.0.1',
    port: Number(env.DB_PORT || 3306),
    database: env.DB_NAME || 'lunario',
    user: env.DB_USER || 'lunario',
    password: env.DB_PASSWORD || '',
    // Seguro solo porque la base vive en esta misma máquina. Si algún día la mueves a otro servidor, usa `ssl` en su lugar.
    allowPublicKeyRetrieval: true,
  },
  inviteCode: env.INVITE_CODE || '',
  appUrl: env.APP_URL || 'http://localhost:8000',
  vapid: {
    // Los servicios de push piden un contacto: la web del servidor o un correo.
    subject: env.APP_URL?.startsWith('https://') ? env.APP_URL : 'mailto:lunario@example.com',
    publicKey: env.VAPID_PUBLIC_KEY || '',
    privateKey: env.VAPID_PRIVATE_KEY || '',
  },
  smtp: {
    host: env.SMTP_HOST || '',
    port: Number(env.SMTP_PORT || 465),
    user: env.SMTP_USER || '',
    password: env.SMTP_PASSWORD || '',
    from: env.MAIL_FROM || env.SMTP_USER || '',
  },
};
