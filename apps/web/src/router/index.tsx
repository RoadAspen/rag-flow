import RootLayout from '@/layouts/RootLayout';
import { createBrowserRouter } from 'react-router';
const routes = [
	{
		path: '/',
		Component: RootLayout,
		children: [
			{
				// index 为 true, 默认当访问父路由的时候,显示什么组件
				index: true,
				element: (
					<div className="flex min-h-screen items-center justify-center">
						<h1 className="text-4xl font-bold text-blue-600">RAG Flow</h1>
					</div>
				),
			},
			{
				path: '*',
				element: <div>404 页面不存在</div>,
			},
		],
	},
];
const router = createBrowserRouter(routes);

export default router;
