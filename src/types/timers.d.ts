/**
 * mockApi.ts (which we must not change) does `new Promise(r => setTimeout(r, ms))`.
 * React Native's setTimeout typings don't accept a callback that takes an
 * argument, so TypeScript rejects that line even though it is fine at runtime.
 * This extra overload lets the file type-check unchanged.
 */
declare function setTimeout(handler: (value: any) => void, timeout?: number): number;
