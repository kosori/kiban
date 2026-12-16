import { createFsDrain } from 'evlog/fs';
import { createEvlog } from 'evlog/next';
import { createInstrumentation } from 'evlog/next/instrumentation/create';

const isProduction = process.env.NODE_ENV === 'production';

// Instrumentation owns the logger (last initLogger wins, so the drain lives
// there). Dev-only: Vercel's filesystem is ephemeral, prod logs go to runtime logs.
const drain = isProduction ? undefined : createFsDrain();

export const { register, onRequestError } = createInstrumentation({
	captureOutput: true,
	drain,
	service: 'kiban',
});

export const { withEvlog, useLogger, log, createError } = createEvlog({
	service: 'kiban',
});
