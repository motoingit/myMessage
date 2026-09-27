import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  PORT: Joi.number().port().default(3000),
  FRONTEND_URL: Joi.string().uri().required(),
  DATABASE_URL: Joi.string().required(),
  MONGODB_URI: Joi.string().required(),
  REDIS_URL: Joi.string().required(),
  REDIS_TOKEN: Joi.string().required(),
  CLERK_SECRET_KEY: Joi.string().required(),
  CLERK_WEBHOOK_SECRET: Joi.string().required(),
  PUSHER_APP_ID: Joi.string().required(),
  PUSHER_KEY: Joi.string().required(),
  PUSHER_SECRET: Joi.string().required(),
  PUSHER_CLUSTER: Joi.string().required(),
  STORAGE_PROVIDER: Joi.string().valid('imagekit', 'local').default('imagekit'),
  IMAGEKIT_PUBLIC_KEY: Joi.string().required(),
  IMAGEKIT_PRIVATE_KEY: Joi.string().required(),
  IMAGEKIT_URL_ENDPOINT: Joi.string().uri().required(),
});
