import z from 'zod';

const envSchema = z.object({
	/** title */
	VITE_APP_TITLE: z.string().min(1),
	/** 基础 base url */
	VITE_API_BASE_URL: z.string().min(1),
	/** 过期时间 */
	VITE_API_TIMEOUT: z.coerce.number().int().positive(),
});

export const env = envSchema.parse(import.meta.env);
