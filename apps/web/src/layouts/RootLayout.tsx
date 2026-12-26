import { type JSX } from 'react';
import { Outlet } from 'react-router';
import './globals.css';
/**
 *
 * @returns
 */
export default function RootLayout(): JSX.Element {
	return (
		<div className="min-h-screen bg-slate-50">
			<Outlet />
		</div>
	);
}
