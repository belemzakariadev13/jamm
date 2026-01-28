let logger: any;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const pino = require('pino');
  logger = pino({
    level: process.env.LOG_LEVEL || 'info',
    prettyPrint: process.env.NODE_ENV !== 'production' ? { colorize: true, translateTime: 'SYS:standard' } : false,
  });
} catch (err) {
  // fallback to console logger when pino isn't installed
  const level = process.env.LOG_LEVEL || 'info';
  logger = {
    info: (m: any, ...meta: any[]) => console.log('[info]', m, ...meta),
    warn: (m: any, ...meta: any[]) => console.warn('[warn]', m, ...meta),
    error: (m: any, ...meta: any[]) => console.error('[error]', m, ...meta),
    debug: (m: any, ...meta: any[]) => console.debug('[debug]', m, ...meta),
  };
}

export class LoggerService {
  static info(msg: string, meta: any = {}) { logger.info(meta, msg); }
  static warn(msg: string, meta: any = {}) { logger.warn(meta, msg); }
  static error(msg: string, meta: any = {}) { logger.error(meta, msg); }
  static debug(msg: string, meta: any = {}) { logger.debug(meta, msg); }
}
