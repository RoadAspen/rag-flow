import { create } from 'zustand';

interface CounterState {
	count: number;
	user: { name: string } | null;
	increase: (by?: number) => void;
	fetchUser: (id: string) => Promise<void>;
	reset: () => void;
}

export const useCounterStore = create<CounterState>((set, get) => ({
	count: 0,
	user: null,
	increase: (by = 1) => set((state) => ({ count: state.count + by })),
	fetchUser: async (id) => {
		const res = await fetch(`/api/users/${id}`);
		const data = await res.json();
		// 异步完成后直接调用 set 更新状态，也可用 get() 读取当前 state
		set({ user: data, count: get().count + 1 });
	},
	reset: () => set({ count: 0, user: null }),
}));
