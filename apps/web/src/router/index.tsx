import RootLayout from '@/layouts/RootLayout';
import Home from '@/pages/home';
import { createBrowserRouter } from 'react-router';
const routes = [
	{
		path: '/',
		Component: RootLayout,
		children: [
			{
				// index 为 true, 默认当访问父路由的时候,显示什么组件
				index: true,
				Component: Home,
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
