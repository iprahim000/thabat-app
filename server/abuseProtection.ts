/**
 * Abuse Protection & Rate Limiting for Thabat Endpoints
 * - Per-IP 15/minute burst limit
 * - Per-IP daily cap (default 150, env DAILY_IP_LIMIT)
 * - Global daily cap (default 3000, env DAILY_GLOBAL_LIMIT)
 * - Daily counters reset at UTC midnight
 * - Client header verification (stops casual abuse, not real auth)
 */

export const DAILY_LIMIT_ERROR_MESSAGE = 'وصلنا للحد اليومي للمساعد. جرّب غدًا';
export const MINUTE_LIMIT_ERROR_MESSAGE =
  'تم تجاوز الحد المسموح من الطلبات (15 طلباً في الدقيقة). يرجى الانتظار والمحاولة لاحقاً.';
export const FORBIDDEN_CLIENT_HEADER_MESSAGE = 'Forbidden: Missing X-Thabat-Client header.';

/**
 * Validates the presence of the client identification header.
 * Note: this only stops casual abuse, it is not real authentication.
 */
export function isClientHeaderValid(header: unknown): boolean {
  return typeof header === 'string' && header.trim().length > 0;
}

export class DailyUsageTracker {
  private currentUtcDate: string;
  private globalCount: number;
  private ipCounts: Map<string, number>;
  private readonly defaultDailyIpLimit: number;
  private readonly defaultDailyGlobalLimit: number;

  constructor(defaultDailyIpLimit = 150, defaultDailyGlobalLimit = 3000) {
    this.currentUtcDate = new Date().toISOString().slice(0, 10);
    this.globalCount = 0;
    this.ipCounts = new Map();
    this.defaultDailyIpLimit = defaultDailyIpLimit;
    this.defaultDailyGlobalLimit = defaultDailyGlobalLimit;
  }

  reset(todayUtc = new Date().toISOString().slice(0, 10)): void {
    this.currentUtcDate = todayUtc;
    this.globalCount = 0;
    this.ipCounts.clear();
  }

  checkAndIncrement(
    ip: string,
    options?: {
      dailyIpLimit?: number;
      dailyGlobalLimit?: number;
      todayUtc?: string;
    }
  ): { allowed: boolean; reason?: 'global' | 'ip' } {
    const today = options?.todayUtc || new Date().toISOString().slice(0, 10);
    if (today !== this.currentUtcDate) {
      this.reset(today);
    }

    const globalLimit = options?.dailyGlobalLimit ?? this.defaultDailyGlobalLimit;
    const ipLimit = options?.dailyIpLimit ?? this.defaultDailyIpLimit;

    if (this.globalCount >= globalLimit) {
      return { allowed: false, reason: 'global' };
    }

    const currentIpCount = this.ipCounts.get(ip) || 0;
    if (currentIpCount >= ipLimit) {
      return { allowed: false, reason: 'ip' };
    }

    this.globalCount += 1;
    this.ipCounts.set(ip, currentIpCount + 1);
    return { allowed: true };
  }

  getGlobalCount(): number {
    return this.globalCount;
  }

  getIpCount(ip: string): number {
    return this.ipCounts.get(ip) || 0;
  }

  getCurrentUtcDate(): string {
    return this.currentUtcDate;
  }
}
