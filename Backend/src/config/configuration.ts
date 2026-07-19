export default () => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '4000', 10),
  database: {
    url: process.env.DATABASE_URL,
  },
  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
    verificationSecret: process.env.JWT_VERIFICATION_SECRET,
    resetSecret: process.env.JWT_RESET_SECRET,
    twoFactorSecret: process.env.JWT_2FA_SECRET,
  },
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3000',
  oauth: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackUrl: process.env.GOOGLE_CALLBACK_URL,
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackUrl: process.env.GITHUB_CALLBACK_URL,
    },
  },
  openaiApiKey: process.env.OPENAI_API_KEY,
  ai: {
    model: process.env.AI_MODEL ?? 'gpt-4o-mini',
    // Set AI_BASE_URL to use a free OpenAI-compatible provider instead of
    // paid OpenAI, e.g. Groq: https://api.groq.com/openai/v1
    baseUrl: process.env.AI_BASE_URL || undefined,
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  },
});
