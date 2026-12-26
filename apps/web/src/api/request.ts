import { env } from '@/config/env';
import axios, {
	AxiosError,
	type AxiosInstance,
	type AxiosResponse,
	type InternalAxiosRequestConfig,
} from 'axios';
// 通过 create 方法创建独立的实例
const request: AxiosInstance = axios.create({
	// 基础 url
	baseURL: env.VITE_API_BASE_URL,
	// 请求超时时间
	timeout: env.VITE_API_TIMEOUT,
	headers: {
		'Content-Type': 'application/json;charset=utf-8',
	},
	// 允许携带 cookie（httpOnly JWT 通过 cookie 自动传输）
	withCredentials: true,
	// 1.x 版本新特性：自訂陣列參數序列化（例如 GET 傳遞陣列時）
	paramsSerializer: {
		indexes: null, // 輸出格式為 ids=1&ids=2，而非 ids[0]=1
	},
});

/** 請求攔截器：統一注入 Token 或處理請求參數 */
request.interceptors.request.use(
	(config: InternalAxiosRequestConfig) => {
		const token = localStorage.getItem('access_token');
		if (token) {
			// 推薦使用 .set() 方法操作 headers，具有完整的型別提示
			config.headers.set('Authorization', `Bearer ${token}`);
		}
		return config;
	},
	(error: AxiosError) => {
		return Promise.reject(error);
	},
);

/** 返回拦截器 */
request.interceptors.response.use(
	(response: AxiosResponse) => {
		// 若為檔案下載（Blob / ArrayBuffer），直接回傳完整 response 以便讀取檔名等 Header
		if (
			response.config.responseType === 'blob' ||
			response.config.responseType === 'arraybuffer'
		) {
			return response;
		}
		// 假設後端統一回傳格式為 { code: 200, data: ..., message: '...' }
		const res = response.data;

		if (res.code !== 200) {
			// 业务逻辑错误
			return Promise.reject(new Error(res.message || 'Error'));
		}
		// 直接剝離外層，讓呼叫端拿到真正的 data
		return res.data;
	},
	(error: AxiosError) => {
		// 處理 HTTP 網路層級錯誤
		const status = error.response?.status;
		switch (status) {
			case 401:
				// Token 過期：導向登入頁或觸發無感刷新 Token 機制
				break;
			case 403:
				console.error('沒有權限存取該資源');
				break;
			case 404:
				console.error('請求的資源不存在');
				break;
			case 500:
				console.error('伺服器內部錯誤');
				break;
			default:
				console.error('網路連線異常');
		}
		return Promise.reject(error);
	},
);
/**
 * 取消请求,使用 AbortController
 * 
 * const controller = new AbortController();
 * 
 * service.get('/users', {
 *  signal: controller.signal, // 綁定信號
 * });

 * // 需要取消時呼叫：
 * controller.abort();
 */

export default request;
