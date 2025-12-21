import { registerAs } from '@nestjs/config';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
} from 'class-validator';
import validateConfig from 'src/utils/config/validate-config';
import { AppConfig } from './app-config.type';
import { Environment, LogService } from 'src/constants/app.constant';
import { Logger } from '@nestjs/common';

const logger = new Logger('AppConfig');

class EnvironmentVariablesValidator {
  @IsOptional()
  @IsEnum(Environment)
  NODE_ENV: typeof Environment;

  @IsOptional()
  @IsBoolean()
  IS_HTTPS: boolean;

  @IsNotEmpty()
  @IsString()
  APP_NAME: string;

  @IsNotEmpty()
  @IsString()
  APP_DOMAIN: string;

  @IsOptional()
  @IsUrl({ require_tld: false })
  APP_URL: string;

  @IsNotEmpty()
  @IsInt()
  @Min(0)
  @Max(65535)
  APP_PORT: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(65535)
  PORT: number;

  @IsOptional()
  @IsBoolean()
  APP_DEBUG: boolean;

  @IsOptional()
  @IsString()
  API_PREFIX: string;

  @IsOptional()
  @IsString()
  APP_FALLBACK_LANGUAGE: string;

  @IsOptional()
  @IsBoolean()
  APP_LOGGING: boolean;

  @IsOptional()
  @IsString()
  APP_LOG_LEVEL: string;

  @IsOptional()
  @IsString()
  @IsEnum(LogService)
  APP_LOG_SERVICE: string;

  @IsNotEmpty()
  @IsString()
  STORAGE_PROVIDER: string;

  @IsString()
  @Matches(
    /^(true|false|\*|([\w]+:\/\/)?([\w.-]+)(:[0-9]+)?)?(,([\w]+:\/\/)?([\w.-]+)(:[0-9]+)?)*$/,
  )
  @IsOptional()
  APP_CORS_ORIGIN: string;

  //JWT
  @IsString()
  @IsNotEmpty()
  INVITE_SECRET: string;

  @IsString()
  @IsNotEmpty()
  JWT_ACCESS_TOKEN_SECRET: string;

  @IsString()
  @IsNotEmpty()
  JWT_ACCESS_TOKEN_EXPIRATION_TIME: string;

  @IsString()
  @IsNotEmpty()
  JWT_REFRESH_TOKEN_SECRET: string;

  // Login
  @IsString()
  @IsNotEmpty()
  LOGIN_PRIVATE_KEY: string;

  //Redis
  @IsNotEmpty()
  @IsInt()
  @Min(0)
  @Max(65535)
  REDIS_PORT: number;

  @IsNotEmpty()
  @IsString()
  REDIS_HOST: string;

  @IsNotEmpty()
  @IsString()
  REDIS_SECRET: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(65535)
  REDIS_DB: number;

  @IsOptional()
  @IsString()
  REDIS_PREFIX: string;

  // Captcha
  @IsNotEmpty()
  @IsInt()
  @Min(0)
  @Max(65535)
  CAPTCHA_SIZE: number;

  @IsNotEmpty()
  @IsInt()
  @Min(0)
  @Max(65535)
  CAPTCHA_NOISE: number;

  //SMTP
  @IsNotEmpty()
  @IsInt()
  @Min(0)
  @Max(65535)
  SMTP_PORT: number;

  @IsNotEmpty()
  @IsString()
  SMTP_HOST: string;

  @IsNotEmpty()
  @IsString()
  SMTP_EMAIL: string;

  @IsNotEmpty()
  @IsString()
  SMTP_PASS: string;

  @IsNotEmpty()
  @IsString()
  MAIL_FROM: string;

  @IsNotEmpty()
  @IsString()
  SMTP_ENABLE: string;

  @IsNotEmpty()
  @IsBoolean()
  SMTP_POOL: boolean;

  @IsNotEmpty()
  @IsInt()
  @Min(0)
  @Max(50)
  SMTP_MAX_CONNECTIONS: number;

  @IsNotEmpty()
  @IsInt()
  @Min(0)
  @Max(500)
  SMTP_MAX_MESSAGES: number;

  @IsNotEmpty()
  @IsInt()
  @Min(0)
  @Max(100)
  SMTP_RATE_LIMIT: number;

  //S3
  @IsOptional()
  @IsString()
  S3_REGION: string;

  @IsOptional()
  @IsString()
  S3_ACCESS_KEY: string;

  @IsOptional()
  @IsString()
  S3_SECRET_KEY: string;

  @IsOptional()
  @IsString()
  S3_ENDPOINT: string;

  @IsOptional()
  @IsString()
  S3_BUCKET: string;

  //Minio
  @IsOptional()
  @IsString()
  MINIO_ACCESS_KEY: string;

  @IsOptional()
  @IsString()
  MINIO_SECRET_KEY: string;

  @IsOptional()
  @IsString()
  MINIO_ENDPOINT: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(65535)
  MINIO_PORT: number;

  @IsOptional()
  @IsBoolean()
  MINIO_USE_SSL: boolean;

  @IsOptional()
  @IsString()
  MINIO_BUCKET: string;
}

export function getConfig(): AppConfig {
  const port = parseInt(process.env.APP_PORT, 10);

  return {
    //App Config
    nodeEnv: (process.env.NODE_ENV || Environment.DEVELOPMENT) as Environment,
    isHttps: process.env.IS_HTTPS === 'true',
    name: process.env.APP_NAME,
    domain: process.env.APP_DOMAIN,
    url: process.env.APP_URL || `http://localhost:${port}`,
    port,
    debug: process.env.APP_DEBUG === 'true',
    apiPrefix: process.env.API_PREFIX || 'api',
    fallbackLanguage: process.env.APP_FALLBACK_LANGUAGE || 'en',
    logLevel: process.env.APP_LOG_LEVEL || 'warn',
    logService: process.env.APP_LOG_SERVICE || LogService.CONSOLE,
    corsRegex: process.env.APP_CORS_REGEX || '^$', // ✅ default empty regex
    storageProvider: process.env.STORAGE_PROVIDER,
    corsOrigin: getCorsOrigin(),
    inviteSecret: process.env.INVITE_SECRET,

    //Loign Config
    loginPrivateKey: process.env.LOGIN_PRIVATE_KEY,

    //JWT Config
    jwtAccessSecret: process.env.JWT_ACCESS_TOKEN_SECRET,
    jwtAccessExpiration: Number(process.env.JWT_ACCESS_TOKEN_EXPIRATION_TIME),
    jwtRefreshExpiration: Number(process.env.JWT_REFRESH_TOKEN_EXPIRATION_TIME),
    jwtRefreshSecret: process.env.JWT_REFRESH_TOKEN_SECRET,

    //Redis Config
    redisHost: process.env.REDIS_HOST,
    redisPort: Number(process.env.REDIS_PORT),
    redisSecret: process.env.REDIS_SECRET,
    redisDb: Number(process.env.REDIS_DB),
    redisPrefix: process.env.REDIS_PREFIX,

    //Captcha Config
    captchaSize: Number(process.env.CAPTCHA_SIZE),
    captchaNoise: Number(process.env.CAPTCHA_NOISE),

    //SMTP Config
    smtpPort: Number(process.env.SMTP_PORT),
    smtpHost: process.env.SMTP_HOST,
    smtpEmail: process.env.SMTP_EMAIL,
    smtpPass: process.env.SMTP_PASS,
    mailFrom: process.env.MAIL_FROM,
    smtpEnable: process.env.SMTP_ENABLE === 'true',
    smtpPool: process.env.SMTP_POOL === 'true',
    smtpMaxConnections: Number(process.env.SMTP_MAX_CONNECTIONS),
    smtpMaxMessages: Number(process.env.SMTP_MAX_MESSAGES),
    smtpRateLimit: Number(process.env.SMTP_RATE_LIMIT),

    //Minio
    minioAccessKey: process.env.MINIO_ACCESS_KEY,
    minioSecretKey: process.env.MINIO_SECRET_KEY,
    minioEndpoint: process.env.MINIO_ENDPOINT,
    minioPort: Number(process.env.MINIO_PORT),
    minioUseSSL: process.env.MINIO_USE_SSL === 'true',
    minioBucket: process.env.MINIO_BUCKET,

    //S3
    s3Region: process.env.S3_REGION,
    s3AccessKey: process.env.S3_ACCESS_KEY,
    s3SecretKey: process.env.S3_SECRET_KEY,
    s3Endpoint: process.env.S3_ENDPOINT,
    s3Bucket: process.env.S3_BUCKET,
  };
}

export default registerAs<AppConfig>('app', () => {
  // eslint-disable-next-line no-console
  logger.log(`Registering AppConfig from environment variables`);
  validateConfig(process.env, EnvironmentVariablesValidator);
  return getConfig();
});

type CorsOriginType =
  | boolean
  | string
  | RegExp
  | (string | RegExp)[]
  | ((
      origin: string,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => void);

export function getCorsOrigin(): CorsOriginType {
  const corsOrigin = process.env.APP_CORS_ORIGIN;
  const subdomainRegex = process.env.APP_SUBDOMAIN_REGEX;

  if (corsOrigin === 'true') return true;
  if (corsOrigin === '*') return '*';
  if (!corsOrigin || corsOrigin === 'false') return false;

  const rawOrigins = corsOrigin
    .split(',')
    .map((o) => o.trim().replace(/^"+|"+$/g, ''));

  const localhostVariants = rawOrigins
    .filter((origin) => origin.startsWith('http://localhost'))
    .map((origin) => origin.replace('http://localhost', 'http://127.0.0.1'));

  const wwwVariants = rawOrigins
    .filter((origin) => origin.startsWith('https://'))
    .map((origin) => origin.replace('https://', 'https://www.'));

  const uniqueOrigins = Array.from(
    new Set([...rawOrigins, ...localhostVariants, ...wwwVariants]),
  );

  const originRegex = subdomainRegex ? new RegExp(subdomainRegex) : null;

  return (
    origin: string,
    callback: (err: Error | null, allow?: boolean) => void,
  ) => {
    if (!origin) {
      // logger.log(
      //   'CORS check: No origin (Postman or server-to-server) → Allowed ✅',
      // );
      return callback(null, true);
    }

    if (uniqueOrigins.includes(origin)) {
      // logger.log(`CORS check: Origin "${origin}" → Allowed ✅`);
      return callback(null, true);
    }

    if (originRegex && originRegex.test(origin)) {
      // logger.log(`CORS check: Origin "${origin}" matched regex → Allowed ✅`);
      return callback(null, true);
    }

    // TODO: Remove this after testing
    // return callback(null, true);

    logger.warn(`CORS BLOCKED: Origin "${origin}" not allowed ❌`);
    return callback(new Error('Not allowed by CORS'));
  };
}
