export type AppConfig = {
  //APP Config
  nodeEnv: string;
  name: string;
  domain: string;
  url: string;
  port: number;
  isHttps: boolean;
  debug: boolean;
  apiPrefix: string;
  fallbackLanguage: string;
  logLevel: string;
  logService: string;
  storageProvider: string;
  corsOrigin:
    | boolean
    | string
    | RegExp
    | (string | RegExp)[]
    | ((
        origin: string,
        callback: (err: Error | null, allow?: boolean) => void,
      ) => void);
  corsRegex: string | RegExp;
  inviteSecret: string;

  //Login Config
  loginPrivateKey: string;

  //JWT Config
  jwtAccessSecret: string;
  jwtRefreshSecret: string;
  jwtAccessExpiration: number;
  jwtRefreshExpiration: number;

  //Redis Config
  redisHost: string;
  redisPort: number;
  redisSecret: string;
  redisDb: number;
  redisPrefix: string;

  //Captcha Config
  captchaSize: number;
  captchaNoise: number;

  //SMTP Config
  smtpPort: number;
  smtpHost: string;
  smtpEmail: string;
  smtpPass: string;
  mailFrom: string;
  smtpEnable: boolean;
  smtpPool: boolean;
  smtpMaxConnections: number;
  smtpMaxMessages: number;
  smtpRateLimit: number;

  //S3 Config
  s3Region?: string;
  s3AccessKey?: string;
  s3SecretKey?: string;
  s3Endpoint?: string;
  s3Bucket?: string;

  //Minio Config
  minioAccessKey?: string;
  minioSecretKey?: string;
  minioEndpoint?: string;
  minioPort?: number;
  minioUseSSL?: boolean;
  minioBucket?: string;
};
