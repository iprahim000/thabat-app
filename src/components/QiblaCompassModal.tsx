import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Compass, X, Navigation, Check, Sparkles, Smartphone, RotateCcw } from 'lucide-react';
import { triggerHapticMilestone, triggerHapticTap } from '../lib/haptics';
import { ModalShell } from './ui/ModalShell';

interface QiblaCompassModalProps {
  isOpen: boolean;
  onClose: () => void;
  latitude: number;
  longitude: number;
  cityName: string;
  lang: 'ar' | 'en';
}

import { calculateQiblaBearing, calculateMakkahDistanceKm } from '../lib/qiblaCalc';
export { calculateQiblaBearing, calculateMakkahDistanceKm };

export const QiblaCompassModal: React.FC<QiblaCompassModalProps> = ({
  isOpen,
  onClose,
  latitude,
  longitude,
  cityName,
  lang,
}) => {
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [hasCompassSensor, setHasCompassSensor] = useState<boolean>(false);
  const [permissionRequested, setPermissionRequested] = useState<boolean>(false);
  const [manualHeading, setManualHeading] = useState<number>(0);
  const [isManualMode, setIsManualMode] = useState<boolean>(false);

  const qiblaBearing = Math.round(calculateQiblaBearing(latitude, longitude));
  const distanceKm = calculateMakkahDistanceKm(latitude, longitude);

  // Active heading is either from device sensor or manual dial
  const activeHeading = isManualMode || !hasCompassSensor ? manualHeading : deviceHeading;
  // Needle angle relative to device top
  const needleAngle = (qiblaBearing - activeHeading + 360) % 360;
  // Is user facing Qibla within ±5 degrees
  const isAligned = needleAngle <= 5 || needleAngle >= 355;
  const wasAlignedRef = useRef(false);

  useEffect(() => {
    if (isAligned && !wasAlignedRef.current) {
      triggerHapticMilestone(true);
      wasAlignedRef.current = true;
    } else if (!isAligned) {
      wasAlignedRef.current = false;
    }
  }, [isAligned]);

  // Handle device orientation events
  useEffect(() => {
    if (!isOpen) return;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      // iOS webkitCompassHeading
      if ((e as any).webkitCompassHeading !== undefined) {
        setDeviceHeading((e as any).webkitCompassHeading);
        setHasCompassSensor(true);
      } else if (e.alpha !== null && e.alpha !== undefined) {
        // Android absolute orientation: 360 - alpha
        const heading = (360 - e.alpha) % 360;
        setDeviceHeading(heading);
        setHasCompassSensor(true);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('deviceorientationabsolute', handleOrientation, true);
      window.addEventListener('deviceorientation', handleOrientation, true);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('deviceorientationabsolute', handleOrientation, true);
        window.removeEventListener('deviceorientation', handleOrientation, true);
      }
    };
  }, [isOpen]);

  // Request iOS permission if required
  const requestIOSPermission = useCallback(async () => {
    if (
      typeof window !== 'undefined' &&
      typeof (DeviceOrientationEvent as any).requestPermission === 'function'
    ) {
      try {
        const response = await (DeviceOrientationEvent as any).requestPermission();
        if (response === 'granted') {
          setHasCompassSensor(true);
        }
      } catch {
        // Permission denied
      }
    }
    setPermissionRequested(true);
  }, []);

  if (!isOpen) return null;

  const isAr = lang === 'ar';

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      variant="sheet"
      maxWidthClass="max-w-md"
      dir={isAr ? 'rtl' : 'ltr'}
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] border border-[var(--border)] flex items-center justify-center shadow-xs shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text)]">
              {isAr ? 'بوصلة القبلة الشريفة' : 'Qibla Finder Compass'}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {cityName} ({qiblaBearing}° {isAr ? 'من الشمال' : 'from North'})
            </p>
          </div>
        </div>
      }
      bodyClassName="p-4 sm:p-5 space-y-4 font-tajawal"
    >

        {/* Status Alignment Banner */}
        <div
          className={`p-3 rounded-2xl text-center text-xs font-bold transition-all border flex items-center justify-center gap-2 ${
            isAligned
              ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--border-strong)] shadow-md'
              : 'bg-[var(--surface-2)] text-[var(--text)] border-[var(--border)]'
          }`}
        >
          {isAligned ? (
            <>
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{isAr ? 'أنت الآن في اتجاه القبلة بالضبط! تقبل الله' : 'You are directly facing the Qibla!'}</span>
            </>
          ) : (
            <>
              <Navigation
                className="w-4 h-4 text-[var(--accent-fg)] transition-transform duration-300"
                style={{ transform: `rotate(${needleAngle}deg)` }}
              />
              <span>
                {isAr
                  ? `حرّك الجهاز ${Math.round(needleAngle)}° باتجاه السهم`
                  : `Rotate device ${Math.round(needleAngle)}° toward arrow`}
              </span>
            </>
          )}
        </div>

        {/* Interactive Visual Compass Stage */}
        <div className="relative w-64 h-64 mx-auto flex items-center justify-center my-3 select-none">
          {/* Compass Dial Outer Ring */}
          <div
            className={`w-full h-full rounded-full border-4 transition-all duration-300 relative flex items-center justify-center shadow-md ${
              isAligned
                ? 'border-[var(--success)] bg-[var(--success-soft)] ring-4 ring-[var(--focus-ring)]/25'
                : 'border-[var(--border-strong)] bg-[var(--surface-2)]'
            }`}
          >
            {/* Cardinal Direction Markers */}
            <span className="absolute top-2 font-bold text-xs text-[var(--danger-soft-text)] font-mono">
              {isAr ? 'شمال (N)' : 'N'}
            </span>
            <span className="absolute bottom-2 font-bold text-xs text-[var(--text-muted)] font-mono">
              {isAr ? 'جنوب (S)' : 'S'}
            </span>
            <span className="absolute right-2 font-bold text-xs text-[var(--text-muted)] font-mono">
              {isAr ? 'شرق (E)' : 'E'}
            </span>
            <span className="absolute left-2 font-bold text-xs text-[var(--text-muted)] font-mono">
              {isAr ? 'غرب (W)' : 'W'}
            </span>

            {/* Inner Gold Ring */}
            <div className="w-44 h-44 rounded-full border border-dashed border-[var(--border)] flex items-center justify-center relative">
              {/* Rotating Needle Container */}
              <div
                className="absolute inset-0 flex items-center justify-center transition-transform duration-200 ease-out"
                style={{ transform: `rotate(${needleAngle}deg)` }}
              >
                {/* Needle to Kaaba */}
                <div className="flex flex-col items-center h-full justify-between py-1">
                  {/* Kaaba Marker Head */}
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shadow-md transition-transform scale-110 ${
                        isAligned
                          ? 'bg-[var(--primary)] text-[var(--on-primary)] ring-2 ring-[var(--focus-ring)]'
                          : 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border-strong)]'
                      }`}
                      title={isAr ? 'الكعبة المشرفة' : 'Kaaba'}
                    >
                      🕋
                    </div>
                    <div className="w-0.5 h-16 bg-gradient-to-b from-[var(--primary)] to-transparent" />
                  </div>

                  {/* Opposite tail */}
                  <div className="w-2 h-2 rounded-full bg-[var(--text-muted)]/40" />
                </div>
              </div>

              {/* Center Pivot Pin */}
              <div className="w-4 h-4 rounded-full bg-[var(--primary)] border-2 border-[var(--border-strong)] z-10 shadow-xs" />
            </div>
          </div>
        </div>

        {/* Distance & Bearing Information Card */}
        <div className="grid grid-cols-2 gap-2 text-center text-xs">
          <div className="p-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-0.5">
            <span className="text-[11px] text-[var(--text-muted)] block">
              {isAr ? 'زاوية القبلة' : 'Qibla Bearing'}
            </span>
            <span className="text-base font-bold font-mono text-[var(--text)]">
              {qiblaBearing}°
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-0.5">
            <span className="text-[11px] text-[var(--text-muted)] block">
              {isAr ? 'المسافة إلى مكة' : 'Distance to Kaaba'}
            </span>
            <span className="text-base font-bold font-mono text-[var(--text)]">
              {distanceKm.toLocaleString()} {isAr ? 'كم' : 'km'}
            </span>
          </div>
        </div>

        {/* Manual Calibration Slider for Laptops/Desktops without compass sensor */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{isAr ? 'معايرة الاتجاه اليدوي (للأجهزة المكتبية):' : 'Manual Compass Dial (or rotate):'}</span>
            <span className="font-mono font-bold text-[var(--text)]">{manualHeading}°</span>
          </div>
          <input
            type="range"
            min="0"
            max="359"
            value={manualHeading}
            onChange={(e) => {
              setIsManualMode(true);
              setManualHeading(parseInt(e.target.value, 10));
            }}
            className="w-full h-2 bg-[var(--surface-2)] rounded-lg appearance-none cursor-pointer accent-[var(--primary)]"
          />
        </div>

        {/* iOS Orientation Permission Trigger */}
        {typeof window !== 'undefined' &&
          typeof (DeviceOrientationEvent as any)?.requestPermission === 'function' &&
          !permissionRequested && (
            <button
              type="button"
              onClick={requestIOSPermission}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--surface-2)] hover:border-[var(--border-strong)] text-[var(--text)] border border-[var(--border)] text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-[var(--accent-fg)]" />
              <span>{isAr ? 'تفعيل مستشعر حركة الجهاز' : 'Enable Device Compass Sensor'}</span>
            </button>
          )}
    </ModalShell>
  );
};
