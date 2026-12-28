import { createFileRoute, redirect } from '@tanstack/react-router';
import { HomePage } from '@/features/auth/HomePage';

/** Có quyền Analytics.View thì vào thẳng "Tổng quan" (màn đầu của menu theo thiết kế); không thì hiện trang chủ. */
export const Route = createFileRoute('/_authed/')({
  beforeLoad: ({ context }) => {
    if (context.me.user.permissions.includes('Analytics.View')) throw redirect({ to: '/analytics', replace: true });
  },
  component: HomePage,
});