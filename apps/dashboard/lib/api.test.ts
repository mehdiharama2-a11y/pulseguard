import { describe, expect, it } from 'vitest';
import { formatLatency } from './api';
describe('formatLatency', () => { it('formats milliseconds and seconds', () => { expect(formatLatency(99.7)).toBe('100ms'); expect(formatLatency(1250)).toBe('1.25s'); }); });
