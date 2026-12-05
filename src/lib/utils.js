import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// The helper that Magic UI and Aceternity components import as cn.
export const cn = (...inputs) => twMerge(clsx(inputs));
