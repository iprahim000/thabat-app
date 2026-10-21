import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Compass, X, Navigation, Check, Sparkles, Smartphone, RotateCcw } from 'lucide-react';
import { triggerHapticMilestone, triggerHapticTap } from '../lib/haptics';

interface QiblaCompassModalProps {
  isOpen: boolean;
  onClose: () => void;
  latitude: number;
  longitude: number;
  cityName: string;
  lang: 'ar' | 'en';
}

// Calculate true Qibla direction from observer to Kaaba (21.4225° N, 39.8262° E)
export function calculateQiblaBearing(lat: number, lng: number): number {
  const makkahLat = (21.4225 * Math.PI) / 180;
  const makkahLng = (39.8262 * Math.PI) / 180;
  const userLatRad = (lat * Math.PI) / 180;
  const userLngRad = (lng * Math.PI) / 180;

  const deltaLng = makkahLng - userLngRad;
  const y = Math.sin(deltaLng);
  const x =
    Math.cos(userLatRad) * Math.tan(makkahLat) -
    Math.sin(userLatRad) * Math.cos(deltaLng);

  const qibla = (Math.atan2(y, x) * 180) / Math.PI;
  return (qibla + 360) % 360;
}

// Calculate great circle distance to Makkah in kilometers
export function calculateMakkahDistanceKm(lat: number, lng: number): number {
  const R = 6371; // Earth radius in km
  const dLat = ((21.4225 - lat) * Math.PI) / 180;
  const dLng = ((39.8262 - lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat * Math.PI) / 180) *
      Math.cos((21.4225 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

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
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div
        className="bg-white dark:bg-[#0B1325] w-full max-w-md rounded-3xl p-5 sm:p-6 border border-[#E8DECF] dark:border-[#1E2D4A] shadow-2xl space-y-4 my-auto font-tajawal"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#EADBCC] dark:bg-[#15223E] text-[#123F35] dark:text-[#D8BD7B] flex items-center justify-center shadow-xs">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#123F35] dark:text-[#FAF4EB]">
                {isAr ? 'بوصلة القبلة الشريفة' : 'Qibla Finder Compass'}
              </h3>
              <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8]">
                {cityName} ({qiblaBearing}° {isAr ? 'من الشمال' : 'from North'})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Alignment Banner */}
        <div
          className={`p-3 rounded-2xl text-center text-xs font-bold transition-all border flex items-center justify-center gap-2 ${
            isAligned
              ? 'bg-emerald-600 text-white border-emerald-500 shadow-md animate-pulse'
              : 'bg-[#FAF6EE] dark:bg-[#15223E] text-[#123F35] dark:text-[#FAF4EB] border-[#E8DECF] dark:border-[#1E2D4A]'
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
                className="w-4 h-4 text-[#D8BD7B] transition-transform duration-300"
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
            className={`w-full h-full rounded-full border-4 transition-all duration-300 relative flex items-center justify-center shadow-lg ${
              isAligned
                ? 'border-emerald-500 bg-gradient-to-br from-emerald-950/20 to-[#FAF6EE] dark:to-[#111D35] ring-8 ring-emerald-500/20'
                : 'border-[#D8BD7B]/60 bg-gradient-to-br from-[#FAF6EE] to-[#F4EBDD] dark:from-[#111D35] dark:to-[#0B1325]'
            }`}
          >
            {/* Cardinal Direction Markers */}
            <span className="absolute top-2 font-bold text-xs text-rose-600 font-mono">
              {isAr ? 'شمال (N)' : 'N'}
            </span>
            <span className="absolute bottom-2 font-bold text-xs text-[#5A6D65] dark:text-[#94A3B8] font-mono">
              {isAr ? 'جنوب (S)' : 'S'}
            </span>
            <span className="absolute right-2 font-bold text-xs text-[#5A6D65] dark:text-[#94A3B8] font-mono">
              {isAr ? 'شرق (E)' : 'E'}
            </span>
            <span className="absolute left-2 font-bold text-xs text-[#5A6D65] dark:text-[#94A3B8] font-mono">
              {isAr ? 'غرب (W)' : 'W'}
            </span>

            {/* Inner Gold Ring */}
            <div className="w-44 h-44 rounded-full border border-dashed border-[#D8BD7B]/50 flex items-center justify-center relative">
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
                          ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
                          : 'bg-[#123F35] text-[#FAF4EB] border border-[#D8BD7B]'
                      }`}
                      title={isAr ? 'الكعبة المشرفة' : 'Kaaba'}
                    >
                      🕋
                    </div>
                    <div className="w-0.5 h-16 bg-gradient-to-b from-emerald-600 to-transparent" />
                  </div>

                  {/* Opposite tail */}
                  <div className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                </div>
              </div>

              {/* Center Pivot Pin */}
              <div className="w-4 h-4 rounded-full bg-[#123F35] dark:bg-emerald-500 border-2 border-[#D8BD7B] z-10 shadow-xs" />
            </div>
          </div>
        </div>

        {/* Distance & Bearing Information Card */}
        <div className="grid grid-cols-2 gap-2 text-center text-xs">
          <div className="p-3 rounded-2xl bg-[#FAF6EE] dark:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A] space-y-0.5">
            <span className="text-[11px] text-[#5A6D65] dark:text-[#94A3B8] block">
              {isAr ? 'زاوية القبلة' : 'Qibla Bearing'}
            </span>
            <span className="text-base font-bold font-mono text-[#123F35] dark:text-[#FAF4EB]">
              {qiblaBearing}°
            </span>
          </div>

          <div className="p-3 rounded-2xl bg-[#FAF6EE] dark:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A] space-y-0.5">
            <span className="text-[11px] text-[#5A6D65] dark:text-[#94A3B8] block">
              {isAr ? 'المسافة إلى مكة' : 'Distance to Kaaba'}
            </span>
            <span className="text-base font-bold font-mono text-[#123F35] dark:text-[#FAF4EB]">
              {distanceKm.toLocaleString()} {isAr ? 'كم' : 'km'}
            </span>
          </div>
        </div>

        {/* Manual Calibration Slider for Laptops/Desktops without compass sensor */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs text-[#5A6D65] dark:text-[#94A3B8]">
            <span>{isAr ? 'معايرة الاتجاه اليدوي (للأجهزة المكتبية):' : 'Manual Compass Dial (or rotate):'}</span>
            <span className="font-mono font-bold text-[#123F35] dark:text-[#FAF4EB]">{manualHeading}°</span>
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
            className="w-full h-2 bg-[#EADBCC] dark:bg-[#1E2D4A] rounded-lg appearance-none cursor-pointer accent-[#123F35] dark:accent-emerald-500"
          />
        </div>

        {/* iOS Orientation Permission Trigger */}
        {typeof window !== 'undefined' &&
          typeof (DeviceOrientationEvent as any)?.requestPermission === 'function' &&
          !permissionRequested && (
            <button
              type="button"
              onClick={requestIOSPermission}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAF6EE] dark:bg-[#15223E] hover:bg-[#EADBCC] text-[#123F35] dark:text-[#FAF4EB] border border-[#D8BD7B]/40 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-[#D8BD7B]" />
              <span>{isAr ? 'تفعيل مستشعر حركة الجهاز' : 'Enable Device Compass Sensor'}</span>
            </button>
          )}
      </div>
    </div>
  );
};
