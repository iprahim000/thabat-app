import React, { useState, useRef, useEffect } from 'react';
import { ModalShell } from './ui/ModalShell';
import { useApp } from '../context/AppContext';
import {
  EffectiveFlipMode,
  FlipModeSetting,
  BenchmarkRecord,
  STORAGE_KEY_FLIP_BENCH,
  computeBenchmarkSummary,
  getDeviceSummary,
} from '../lib/quranPerformance';
import { Play, RotateCcw, Copy, Check, Gauge, Cpu, CheckCircle2, AlertTriangle } from 'lucide-react';

export interface QuranPerformanceModalProps {
  open: boolean;
  onClose: () => void;
  currentPage: number;
  onFlipPage: (targetPage: number, direction: 'next' | 'prev') => Promise<void>;
  onRestorePage: (page: number) => void;
  effectiveMode: EffectiveFlipMode;
  modeSetting: FlipModeSetting;
}

export const QuranPerformanceModal: React.FC<QuranPerformanceModalProps> = ({
  open,
  onClose,
  currentPage,
  onFlipPage,
  onRestorePage,
  effectiveMode,
  modeSetting,
}) => {
  const { lang, t } = useApp();
  const isAr = lang === 'ar';

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [result, setResult] = useState<BenchmarkRecord | null>(() => {
    if (typeof localStorage === 'undefined') return null;
    try {
      const saved = localStorage.getItem(STORAGE_KEY_FLIP_BENCH);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [copied, setCopied] = useState<boolean>(false);

  const initialPageRef = useRef<number>(currentPage);
  const isRunningRef = useRef<boolean>(false);

  // Keep track of initial page when modal opens
  useEffect(() => {
    if (open) {
      initialPageRef.current = currentPage;
      isRunningRef.current = false;
      setIsRunning(false);
      setCurrentStep(0);
    }
  }, [open, currentPage]);

  const runTest = async () => {
    if (isRunningRef.current) return;
    isRunningRef.current = true;
    setIsRunning(true);
    setCurrentStep(0);

    const initialPage = initialPageRef.current;
    const allDeltas: number[] = [];
    const triggerLatencies: number[] = [];

    let testPage = initialPage;

    try {
      for (let i = 1; i <= 10; i++) {
        if (!isRunningRef.current) break;
        setCurrentStep(i);

        const nextPageNum = testPage >= 604 ? 1 : testPage + 1;
        const triggerTime = performance.now();

        // Sample frame times during animation
        const frameDeltasForTurn: number[] = [];
        let animRafId: number | null = null;
        let lastFrameTime = performance.now();
        let firstFrameRecorded = false;

        const sampleFrames = (now: number) => {
          if (!firstFrameRecorded) {
            firstFrameRecorded = true;
            triggerLatencies.push(Number((now - triggerTime).toFixed(1)));
          }
          const delta = now - lastFrameTime;
          if (delta > 0 && delta < 200) {
            frameDeltasForTurn.push(delta);
          }
          lastFrameTime = now;
          if (isRunningRef.current) {
            animRafId = requestAnimationFrame(sampleFrames);
          }
        };

        animRafId = requestAnimationFrame(sampleFrames);

        // Execute physical flip
        await onFlipPage(nextPageNum, 'next');
        testPage = nextPageNum;

        // Keep sampling during flip duration (260ms + 40ms cushion)
        await new Promise((r) => setTimeout(r, effectiveMode === 'none' ? 40 : 300));

        if (animRafId !== null) {
          cancelAnimationFrame(animRafId);
        }

        allDeltas.push(...frameDeltasForTurn);

        // Small inter-turn pause
        await new Promise((r) => setTimeout(r, 60));
      }
    } finally {
      // Restore initial page
      onRestorePage(initialPage);
      isRunningRef.current = false;
      setIsRunning(false);
    }

    // Compute summary
    const summary = computeBenchmarkSummary(allDeltas);
    const avgLatency =
      triggerLatencies.length > 0
        ? Number((triggerLatencies.reduce((a, b) => a + b, 0) / triggerLatencies.length).toFixed(1))
        : 16.0;

    const record: BenchmarkRecord = {
      date: new Date().toISOString(),
      mode: effectiveMode,
      avgMs: summary.avgMs,
      p95Ms: summary.p95Ms,
      droppedPct: summary.droppedPct,
      estimatedFps: summary.estimatedFps,
      triggerLatencyMs: avgLatency,
    };

    setResult(record);
    try {
      localStorage.setItem(STORAGE_KEY_FLIP_BENCH, JSON.stringify(record));
    } catch {}
  };

  const copyResult = () => {
    if (!result) return;
    const dev = getDeviceSummary();
    const verdict = getVerdict(result);
    const text = [
      `=== Thabat Quran Performance Benchmark ===`,
      `Date: ${new Date(result.date).toLocaleString()}`,
      `Device: ${dev.shortUserAgent}`,
      `Screen: ${dev.screenSize} (DPR: ${dev.devicePixelRatio})`,
      `Hardware Concurrency: ${dev.hardwareConcurrency}`,
      `Device Memory: ${dev.deviceMemory}`,
      `Animation Mode: ${result.mode} (setting: ${modeSetting})`,
      `Avg Frame Time: ${result.avgMs} ms`,
      `P95 Frame Time: ${result.p95Ms} ms`,
      `Dropped Frames (>20ms): ${result.droppedPct}%`,
      `Estimated FPS: ${result.estimatedFps} fps`,
      `Trigger Latency: ${result.triggerLatencyMs ?? 'N/A'} ms`,
      `Verdict: ${verdict.title} - ${verdict.desc}`,
    ].join('\n');

    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }).catch(() => {});
    }
  };

  const devInfo = getDeviceSummary();

  const getVerdict = (rec: BenchmarkRecord) => {
    const isSlow = rec.droppedPct > 25 || rec.avgMs > 22;
    const isSmooth = rec.droppedPct <= 10 && rec.avgMs <= 18;

    if (isSlow) {
      return {
        level: 'slow' as const,
        title: isAr ? 'أداء بطيء' : 'Slow Performance',
        desc: isAr
          ? 'تم الكشف عن هبوط في الإطارات. سيتم اعتماد نمط الحركة البسيطة تلقائياً لتجربة تقليب أكثر سلاسة.'
          : 'Dropped frames detected. Simple animation mode is recommended and automatically applied.',
      };
    }
    if (isSmooth) {
      return {
        level: 'smooth' as const,
        title: isAr ? 'أداء ممتاز وسلس' : 'Smooth & Optimal',
        desc: isAr
          ? 'الجهاز يحقق معدل 60 إطاراً في الثانية بثبات مع استجابة فورية للأوامر.'
          : 'Device maintains solid 60 FPS performance with instantaneous gesture latency.',
      };
    }
    return {
      level: 'acceptable' as const,
      title: isAr ? 'أداء مقبول ومستقر' : 'Acceptable Performance',
      desc: isAr
        ? 'حركة التقليب مقبولة ومستقرة لمعظم الاستخدامات اليومية.'
        : 'Page-turn animation is responsive and stable for regular reading.',
    };
  };

  return (
    <ModalShell
      open={open}
      onClose={() => {
        if (!isRunning) {
          onClose();
        }
      }}
      title={isAr ? 'اختبار أداء تقليب الصفحات' : 'Page-Turn Performance Test'}
      variant="sheet"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4 font-tajawal text-[var(--text)]">
        {/* Device Summary Card */}
        <div className="bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-3 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent-fg)]">
            <Cpu className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'مواصفات بيئة التشغيل' : 'Runtime Device Specs'}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-[var(--text-muted)] block">{isAr ? 'النظام' : 'Platform'}</span>
              <span className="font-semibold truncate block">{devInfo.shortUserAgent}</span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">{isAr ? 'الشاشة' : 'Viewport'}</span>
              <span className="font-semibold block">{devInfo.screenSize} (DPR {devInfo.devicePixelRatio})</span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">{isAr ? 'أنوية المعالج' : 'CPU Cores'}</span>
              <span className="font-semibold block">{devInfo.hardwareConcurrency}</span>
            </div>
            <div>
              <span className="text-[var(--text-muted)] block">{isAr ? 'الذاكرة المقدرة' : 'Memory'}</span>
              <span className="font-semibold block">{devInfo.deviceMemory}</span>
            </div>
          </div>
        </div>

        {/* Current Active Mode */}
        <div className="flex items-center justify-between px-1 text-xs">
          <span className="text-[var(--text-muted)]">
            {isAr ? 'نمط الحركة الحالي المختبر:' : 'Active Animation Mode:'}
          </span>
          <span className="font-bold px-2 py-0.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
            {effectiveMode === 'full'
              ? (isAr ? 'كاملة (3D)' : 'Full (3D)')
              : effectiveMode === 'simple'
              ? (isAr ? 'بسيطة (Slide)' : 'Simple (Slide)')
              : (isAr ? 'بدون حركة' : 'None')}
            {modeSetting === 'auto' && ` (${isAr ? 'تلقائي' : 'Auto'})`}
          </span>
        </div>

        {/* Running State Progress Indicator */}
        {isRunning && (
          <div className="bg-[var(--warning-soft)] border border-[var(--border-strong)] rounded-2xl p-4 text-center space-y-2 animate-pulse">
            <div className="w-8 h-8 rounded-full bg-[var(--icon-tile-bg)] text-[var(--warning)] flex items-center justify-center mx-auto">
              <Gauge className="w-5 h-5 animate-spin" />
            </div>
            <p className="text-xs font-bold text-[var(--text)]">
              {t('testRunning')}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {isAr ? `يتم تقليب الصفحة (${currentStep} من 10) وقياس الإطارات...` : `Flipping page (${currentStep} of 10) & sampling RAF...`}
            </p>
            <div className="w-full bg-[var(--surface-2)] h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-[var(--primary)] h-full transition-all duration-200"
                style={{ width: `${(currentStep / 10) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Result Metrics Card */}
        {result && !isRunning && (
          <div className="bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-3.5 space-y-3">
            {/* Verdict Header */}
            {(() => {
              const v = getVerdict(result);
              return (
                <div className={`p-2.5 rounded-xl border flex items-start gap-2.5 ${
                  v.level === 'smooth'
                    ? 'bg-[var(--success-soft)] border-[var(--border-subtle)] text-[var(--success-soft-text)]'
                    : v.level === 'slow'
                    ? 'bg-[var(--danger-soft)] border-[var(--border-subtle)] text-[var(--danger-soft-text)]'
                    : 'bg-[var(--warning-soft)] border-[var(--border-subtle)] text-[var(--warning-soft-text)]'
                }`}>
                  {v.level === 'smooth' ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[var(--warning)] shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-0.5 text-xs">
                    <span className="font-bold block">{v.title}</span>
                    <p className="text-[11px] leading-relaxed opacity-90">{v.desc}</p>
                  </div>
                </div>
              );
            })()}

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center">
              <div className="bg-[var(--surface)] p-2 rounded-xl border border-[var(--border-subtle)]">
                <span className="text-[10px] text-[var(--text-muted)] block">{isAr ? 'متوسط زمن الإطار' : 'Avg Frame'}</span>
                <span className="text-sm font-bold font-mono text-[var(--accent-fg)]">{result.avgMs} ms</span>
              </div>
              <div className="bg-[var(--surface)] p-2 rounded-xl border border-[var(--border-subtle)]">
                <span className="text-[10px] text-[var(--text-muted)] block">{isAr ? 'زمن إطار P95' : 'P95 Frame'}</span>
                <span className="text-sm font-bold font-mono text-[var(--text)]">{result.p95Ms} ms</span>
              </div>
              <div className="bg-[var(--surface)] p-2 rounded-xl border border-[var(--border-subtle)]">
                <span className="text-[10px] text-[var(--text-muted)] block">{isAr ? 'إطارات مفقودة (>20ms)' : 'Dropped Frames'}</span>
                <span className={`text-sm font-bold font-mono ${result.droppedPct > 20 ? 'text-[var(--danger)]' : 'text-[var(--success)]'}`}>
                  {result.droppedPct}%
                </span>
              </div>
              <div className="bg-[var(--surface)] p-2 rounded-xl border border-[var(--border-subtle)]">
                <span className="text-[10px] text-[var(--text-muted)] block">{isAr ? 'معدل التحديث' : 'Est. FPS'}</span>
                <span className="text-sm font-bold font-mono text-[var(--text)]">{result.estimatedFps} fps</span>
              </div>
              <div className="bg-[var(--surface)] p-2 rounded-xl border border-[var(--border-subtle)] col-span-2 sm:col-span-2">
                <span className="text-[10px] text-[var(--text-muted)] block">{isAr ? 'زمن الاستجابة للتقليب' : 'Trigger Latency'}</span>
                <span className="text-sm font-bold font-mono text-[var(--accent-fg)]">{result.triggerLatencyMs ?? 16} ms</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={copyResult}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] hover:bg-[var(--surface-soft)] text-[var(--text)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                aria-label={t('copyResult')}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[var(--success)]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : t('copyResult')}</span>
              </button>

              <button
                type="button"
                onClick={runTest}
                disabled={isRunning}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                aria-label={t('retest')}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('retest')}</span>
              </button>
            </div>
          </div>
        )}

        {/* Start Button when no result or before first run */}
        {!result && !isRunning && (
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={runTest}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-98"
              aria-label={isAr ? 'بدء اختبار الأداء' : 'Start Performance Test'}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isAr ? 'بدء اختبار تقليب 10 صفحات' : 'Start 10-Page Flip Benchmark'}</span>
            </button>
            <p className="text-[11px] text-[var(--text-muted)] mt-2">
              {isAr
                ? 'سيقوم الاختبار بتقليب 10 صفحات تلقائياً وقياس سلاسة الإطارات، ثم إعادة المصحف إلى صفحتك الحالية.'
                : 'Automatically flips 10 pages while measuring RAF intervals, then returns to your current page.'}
            </p>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
