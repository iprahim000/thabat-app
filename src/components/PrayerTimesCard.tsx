import React, { useState, useEffect, useMemo } from 'react';
import {
  Clock,
  MapPin,
  Bell,
  BellOff,
  Navigation,
  Compass,
  ChevronDown,
  Check,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  CloudSun,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calculateDailyPrayerTimes,
  getPrayerSettings,
  savePrayerSettings,
  PRESET_CITIES,
  CALCULATION_METHODS,
  requestNotificationPermission,
  isNotificationSupported,
  sendPrayerNotification,
  formatPrayerTime,
} from '../lib/prayerTimes';
import { PrayerSettings, PrayerTimeItem, PrayerName } from '../types';
import { ModalShell } from './ui/ModalShell';

interface PrayerTimesCardProps {
  compact?: boolean;
}

export const PrayerTimesCard: React.FC<PrayerTimesCardProps> = ({ compact = false }) => {
  const { lang, isRTL, showNotification, t } = useApp();

  const [settings, setSettings] = useState<PrayerSettings>(() => getPrayerSettings());
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isLocating, setIsLocating] = useState(false);

  // Update clock every minute for accurate prayer countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const prayerData = useMemo(() => {
    return calculateDailyPrayerTimes(settings, currentTime, lang);
  }, [settings, currentTime, lang]);

  const handleToggleReminder = async (prayerId: PrayerName) => {
    if (prayerId === 'sunrise') return;

    const currentVal = settings.reminders[prayerId] ?? true;
    const newVal = !currentVal;

    if (newVal && isNotificationSupported()) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        showNotification(
          lang === 'ar'
            ? 'يرجى السماح بإشعارات المتصفح لتلقي تنبيهات الأذان'
            : 'Please allow browser notifications to receive prayer alerts',
          'info'
        );
      }
    }

    const updated: PrayerSettings = {
      ...settings,
      reminders: {
        ...settings.reminders,
        [prayerId]: newVal,
      },
    };

    setSettings(updated);
    savePrayerSettings(updated);

    const prayerName =
      lang === 'ar'
        ? prayerData.items.find((i) => i.id === prayerId)?.nameAr || prayerId
        : prayerData.items.find((i) => i.id === prayerId)?.nameEn || prayerId;

    showNotification(
      newVal
        ? lang === 'ar'
          ? `تم تفعيل تنبيه صلاة ${prayerName}`
          : `${prayerName} prayer reminder enabled`
        : lang === 'ar'
          ? `تم إيقاف تنبيه صلاة ${prayerName}`
          : `${prayerName} prayer reminder disabled`,
      'info'
    );
  };

  const handleToggleDhikrReminder = async (key: 'morningDhikr' | 'eveningDhikr' | 'sleepDhikr') => {
    const currentVal = settings.reminders[key] ?? true;
    const newVal = !currentVal;

    if (newVal && isNotificationSupported()) {
      await requestNotificationPermission();
    }

    const updated: PrayerSettings = {
      ...settings,
      reminders: {
        ...settings.reminders,
        [key]: newVal,
      },
    };

    setSettings(updated);
    savePrayerSettings(updated);

    const labelAr =
      key === 'morningDhikr'
        ? 'أذكار الصباح'
        : key === 'eveningDhikr'
          ? 'أذكار المساء'
          : 'أذكار النوم';
    const labelEn =
      key === 'morningDhikr'
        ? 'Morning Dhikr'
        : key === 'eveningDhikr'
          ? 'Evening Dhikr'
          : 'Sleep Dhikr';

    showNotification(
      newVal
        ? lang === 'ar'
          ? `تم تفعيل تنبيه ${labelAr}`
          : `${labelEn} reminder enabled`
        : lang === 'ar'
          ? `تم إيقاف تنبيه ${labelAr}`
          : `${labelEn} reminder disabled`,
      'info'
    );
  };

  const handleSelectCity = (city: (typeof PRESET_CITIES)[0]) => {
    const updated: PrayerSettings = {
      ...settings,
      cityName: city.nameEn,
      cityNameAr: city.nameAr,
      latitude: city.latitude,
      longitude: city.longitude,
      calculationMethod: city.defaultMethod,
    };
    setSettings(updated);
    savePrayerSettings(updated);
    setShowLocationModal(false);

    showNotification(
      lang === 'ar'
        ? `تم ضبط مواقيت الصلاة لمدينة ${city.nameAr}`
        : `Prayer times set to ${city.nameEn}`,
      'success'
    );
  };

  const handleDetectGPS = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showNotification(
        lang === 'ar' ? 'تحديد الموقع غير مدعوم في متصفحك' : 'Geolocation is not supported',
        'info'
      );
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude, longitude } = pos.coords;
        const updated: PrayerSettings = {
          ...settings,
          cityName: 'Current Location',
          cityNameAr: 'موقعي الحالي (GPS)',
          latitude,
          longitude,
        };
        setSettings(updated);
        savePrayerSettings(updated);
        setShowLocationModal(false);

        showNotification(
          lang === 'ar'
            ? 'تم تحديد موقعك بدقة واحتساب مواقيت الصلاة'
            : 'Location detected and prayer times updated successfully',
          'success'
        );
      },
      (err) => {
        setIsLocating(false);
        showNotification(
          lang === 'ar'
            ? 'تعذر الوصول إلى نظام تحديد المواقع. يمكنك اختيار المدينة يدوياً.'
            : 'Unable to retrieve location. Please choose a city manually.',
          'info'
        );
      },
      { timeout: 10000 }
    );
  };

  const getPrayerIcon = (id: PrayerName) => {
    switch (id) {
      case 'fajr':
        return <Moon className="w-4 h-4 text-[var(--accent-fg)]" />;
      case 'sunrise':
        return <Sun className="w-4 h-4 text-[var(--warning)]" />;
      case 'dhuhr':
        return <Sun className="w-4 h-4 text-[var(--accent-fg)]" />;
      case 'asr':
        return <CloudSun className="w-4 h-4 text-[var(--primary)]" />;
      case 'maghrib':
        return <Sunset className="w-4 h-4 text-[var(--danger)]" />;
      case 'isha':
        return <Moon className="w-4 h-4 text-[var(--accent-fg)]" />;
    }
  };

  return (
    <div
      className="spiritual-card rounded-3xl p-5 sm:p-6 shadow-sm border border-[var(--border)] font-tajawal space-y-4"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {/* Top Header: Title, City badge & GPS trigger */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[var(--icon-tile-bg)] text-[var(--icon-fg)] flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text)]">
              {t('prayerTimes')}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {lang === 'ar' ? 'حسب التوقيت الفلكي المحلي المعتمد' : 'Astronomically calculated'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowLocationModal(true)}
          className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[var(--surface-2)] hover:border-[var(--border-strong)] border border-[var(--border)] flex items-center gap-1.5 text-xs font-semibold text-[var(--text)] cursor-pointer transition-colors shadow-2xs"
          title={lang === 'ar' ? 'تغيير المدينة أو الموقع' : 'Change Location'}
        >
          <MapPin className="w-3.5 h-3.5 text-[var(--accent-fg)]" />
          <span>{lang === 'ar' ? settings.cityNameAr : settings.cityName}</span>
          <ChevronDown className="w-3 h-3 text-[var(--text-muted)]" />
        </button>
      </div>

      {/* Next Prayer Highlight Banner */}
      {prayerData.nextPrayer && (
        <div className="bg-[image:var(--hero-bg)] text-[var(--on-hero)] rounded-2xl p-4 sm:p-4.5 flex items-center justify-between gap-3 border border-[var(--hero-border)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--hero-pill-bg)] flex items-center justify-center text-[var(--hero-pill-text)] border border-[var(--hero-pill-border)]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-[var(--on-hero-muted)] font-semibold block">
                {t('nextPrayer')}
              </span>
              <span className="text-base sm:text-lg font-bold text-[var(--on-hero)]">
                {lang === 'ar' ? prayerData.nextPrayer.nameAr : prayerData.nextPrayer.nameEn}
              </span>
            </div>
          </div>

          <div className="text-right sm:text-left rtl:sm:text-right">
            <span className="text-xs text-[var(--on-hero-muted)] block font-medium">
              {lang === 'ar' ? 'الوقت المتبقي' : 'Time Remaining'}
            </span>
            <span className="text-sm sm:text-base font-bold font-mono text-[var(--on-hero)]">
              {prayerData.timeRemainingFormatted}
            </span>
          </div>
        </div>
      )}

      {/* Prayers Row / Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
        {prayerData.items.map((item) => {
          const isNext = item.isNext;
          const isSunrise = item.id === 'sunrise';

          return (
            <div
              key={item.id}
              className={`p-3 rounded-2xl transition-all relative flex flex-col justify-between ${
                isNext
                  ? 'bg-[var(--surface-soft)] border-2 border-[var(--border-strong)] shadow-xs'
                  : 'bg-[var(--surface-2)] border border-[var(--border)]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text)]">
                  {getPrayerIcon(item.id)}
                  <span>{lang === 'ar' ? item.nameAr : item.nameEn}</span>
                </span>

                {/* Reminder toggle button (min 44px tap target via padding) */}
                {!isSunrise && (
                  <button
                    type="button"
                    onClick={() => handleToggleReminder(item.id)}
                    aria-label={`Toggle reminder for ${item.nameEn}`}
                    className={`min-w-[44px] min-h-[44px] -m-2 p-2 flex items-center justify-center rounded-lg cursor-pointer transition-colors ${
                      item.reminderEnabled
                        ? 'text-[var(--primary)] hover:opacity-80'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                    title={
                      item.reminderEnabled
                        ? lang === 'ar'
                          ? 'التنبيه مفعل'
                          : 'Reminder enabled'
                        : lang === 'ar'
                          ? 'التنبيه معطل'
                          : 'Reminder disabled'
                    }
                  >
                    {item.reminderEnabled ? (
                      <Bell className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <BellOff className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              <div className="flex items-baseline justify-between mt-auto">
                <span className="text-sm font-bold font-mono text-[var(--text)]">
                  {item.timeString}
                </span>
                {isNext && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[var(--primary)] text-[var(--on-primary)] font-tajawal">
                    {lang === 'ar' ? 'التالي' : 'Next'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Daily Dhikr Reminder Quick Toggles Section */}
      <div className="pt-2 border-t border-[var(--border-subtle)]">
        <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-2">
          <span className="font-semibold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-fg)]" />
            <span>{lang === 'ar' ? 'تنبيهات الأوراد والأذكار اليومية' : 'Daily Dhikr Reminders'}</span>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            {
              key: 'morningDhikr' as const,
              labelAr: 'أذكار الصباح (الفجر)',
              labelEn: 'Morning Dhikr',
            },
            {
              key: 'eveningDhikr' as const,
              labelAr: 'أذكار المساء (العصر)',
              labelEn: 'Evening Dhikr',
            },
            {
              key: 'sleepDhikr' as const,
              labelAr: 'أذكار النوم (قبل النوم)',
              labelEn: 'Sleep Dhikr',
            },
          ].map((dhikr) => {
            const isEnabled = settings.reminders[dhikr.key] ?? true;
            return (
              <button
                key={dhikr.key}
                type="button"
                onClick={() => handleToggleDhikrReminder(dhikr.key)}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors border ${
                  isEnabled
                    ? 'bg-[var(--surface-soft)] text-[var(--primary)] border-[var(--border-strong)]'
                    : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)]'
                }`}
              >
                {isEnabled ? (
                  <Bell className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <BellOff className="w-3.5 h-3.5" />
                )}
                <span>{lang === 'ar' ? dhikr.labelAr : dhikr.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Location & Calculation Method Picker Modal */}
      <ModalShell
        open={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        variant="sheet"
        maxWidthClass="max-w-md"
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        title={
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[var(--accent-fg)] shrink-0" />
            <span>{lang === 'ar' ? 'تحديد موقع مواقيت الصلاة' : 'Select Prayer Location'}</span>
          </div>
        }
        bodyClassName="p-5 sm:p-6 space-y-5"
      >

            {/* GPS Detection Button */}
            <button
              type="button"
              onClick={handleDetectGPS}
              disabled={isLocating}
              className="w-full min-h-[48px] px-4 py-3 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] rounded-2xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-all"
            >
              <Navigation className={`w-4 h-4 ${isLocating ? 'animate-spin' : ''}`} />
              <span>
                {isLocating
                  ? lang === 'ar'
                    ? 'جاري تحديد الإحداثيات...'
                    : 'Locating via GPS...'
                  : t('detectLocation')}
              </span>
            </button>

            {/* Preset Cities List */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--text-muted)]">
                {lang === 'ar' ? 'أو اختر مدينة من القائمة:' : 'Or choose a city from list:'}
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                {PRESET_CITIES.map((city) => {
                  const isSelected = settings.cityName === city.nameEn;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => handleSelectCity(city)}
                      className={`min-h-[44px] p-2.5 rounded-xl text-xs font-semibold text-start flex items-center justify-between cursor-pointer border transition-colors ${
                        isSelected
                          ? 'bg-[var(--surface-soft)] text-[var(--primary)] border-[var(--border-strong)]'
                          : 'bg-[var(--surface-2)] text-[var(--text)] border-[var(--border)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div>
                        <div className="font-bold">{lang === 'ar' ? city.nameAr : city.nameEn}</div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {lang === 'ar' ? city.countryAr : city.countryEn}
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-[var(--primary)]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Calculation Method Selection */}
            <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
              <label className="block text-xs font-semibold text-[var(--text-muted)]">
                {lang === 'ar' ? 'طريقة الحساب الفلكي:' : 'Calculation Method:'}
              </label>
              <select
                value={settings.calculationMethod}
                onChange={(e) => {
                  const updated: PrayerSettings = {
                    ...settings,
                    calculationMethod: e.target.value,
                  };
                  setSettings(updated);
                  savePrayerSettings(updated);
                }}
                className="w-full min-h-[44px] px-3 py-2 text-xs rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] font-tajawal focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
              >
                {CALCULATION_METHODS.map((method) => (
                  <option key={method.id} value={method.id}>
                    {lang === 'ar' ? method.nameAr : method.nameEn}
                  </option>
                ))}
              </select>
            </div>
      </ModalShell>
    </div>
  );
};
