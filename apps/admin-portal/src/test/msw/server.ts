import { setupServer } from 'msw/node';

/** Máy chủ MSW dùng chung cho test luồng. Mỗi test tự khai báo handler bằng `server.use(...)`. */
export const server = setupServer();