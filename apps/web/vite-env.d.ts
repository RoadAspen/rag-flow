/// <reference types="vite/client" />

interface ViteTypeOptions {
	strictImportMetaEnv: unknown;
}

interface ImportMetaEnv {
	/** 应用名称 */
	readonly VITE_APP_TITLE: string;

	/** API 请求地址 */
	readonly VITE_API_BASE_URL: string;

	/** 请求超时时间 */
	readonly VITE_API_TIMEOUT: string;

	/** token 前缀 */
	readonly VITE_TOKEN_PREFIX: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
