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
        return <Moon className="w-4 h-4 text-indigo-400" />;
      case 'sunrise':
        return <Sun className="w-4 h-4 text-amber-400" />;
      case 'dhuhr':
        return <Sun className="w-4 h-4 text-amber-500" />;
      case 'asr':
        return <CloudSun className="w-4 h-4 text-emerald-500" />;
      case 'maghrib':
        return <Sunset className="w-4 h-4 text-rose-400" />;
      case 'isha':
        return <Moon className="w-4 h-4 text-purple-400" />;
    }
  };

  return (
    <div
      className="spiritual-card rounded-3xl p-5 sm:p-6 shadow-sm border border-[#D8BD7B]/30 font-tajawal space-y-4"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {/* Top Header: Title, City badge & GPS trigger */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
            <Clock className="w-4 h-4 text-[#123F35] dark:text-[#D8BD7B]" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#152A23] dark:text-[#FAF4EB]">
              {t('prayerTimes')}
            </h3>
            <p className="text-xs text-[#5A6D65] dark:text-slate-400">
              {lang === 'ar' ? 'حسب التوقيت الفلكي المحلي المعتمد' : 'Astronomically calculated'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowLocationModal(true)}
          className="min-h-[44px] px-3.5 py-1.5 rounded-full bg-[#FAF6EE] dark:bg-[#15223E] hover:bg-[#EADBCC] dark:hover:bg-[#1C2C4E] border border-[#E8DECF] dark:border-[#1E2D4A] flex items-center gap-1.5 text-xs font-semibold text-[#123F35] dark:text-[#FAF4EB] cursor-pointer transition-colors shadow-2xs"
          title={lang === 'ar' ? 'تغيير المدينة أو الموقع' : 'Change Location'}
        >
          <MapPin className="w-3.5 h-3.5 text-[#D8BD7B]" />
          <span>{lang === 'ar' ? settings.cityNameAr : settings.cityName}</span>
          <ChevronDown className="w-3 h-3 text-[#5A6D65] dark:text-slate-400" />
        </button>
      </div>

      {/* Next Prayer Highlight Banner */}
      {prayerData.nextPrayer && (
        <div className="bg-gradient-to-r from-[#123F35] via-[#164E41] to-[#0D3028] text-white rounded-2xl p-4 sm:p-4.5 flex items-center justify-between gap-3 shadow-inner border border-[#D8BD7B]/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FAF4EB]/10 flex items-center justify-center text-[#D8BD7B] border border-[#D8BD7B]/30">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider text-emerald-200 font-semibold block">
                {t('nextPrayer')}
              </span>
              <span className="text-base sm:text-lg font-bold text-[#FAF4EB]">
                {lang === 'ar' ? prayerData.nextPrayer.nameAr : prayerData.nextPrayer.nameEn}
              </span>
            </div>
          </div>

          <div className="text-right sm:text-left rtl:sm:text-right">
            <span className="text-xs text-emerald-200 block font-medium">
              {lang === 'ar' ? 'الوقت المتبقي' : 'Time Remaining'}
            </span>
            <span className="text-sm sm:text-base font-bold font-mono text-[#D8BD7B]">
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
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-2 border-[#D8BD7B] dark:border-emerald-600 shadow-xs'
                  : 'bg-[#FAF6EE]/70 dark:bg-[#15223E]/60 border border-[#E8DECF] dark:border-[#1E2D4A]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#152A23] dark:text-[#FAF4EB]">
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
                        ? 'text-emerald-700 dark:text-emerald-300 hover:text-emerald-800'
                        : 'text-slate-400 dark:text-slate-600 hover:text-slate-500'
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
                <span className="text-sm font-bold font-mono text-[#123F35] dark:text-slate-200">
                  {item.timeString}
                </span>
                {isNext && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#123F35] text-[#D8BD7B] font-tajawal">
                    {lang === 'ar' ? 'التالي' : 'Next'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Daily Dhikr Reminder Quick Toggles Section */}
      <div className="pt-2 border-t border-[#E8DECF]/60 dark:border-[#1E2D4A]/60">
        <div className="flex items-center justify-between text-xs text-[#5A6D65] dark:text-slate-400 mb-2">
          <span className="font-semibold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#D8BD7B]" />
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
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700'
                    : 'bg-[#FAF6EE] dark:bg-[#15223E] text-slate-500 dark:text-slate-400 border-[#E8DECF] dark:border-[#1E2D4A]'
                }`}
              >
                {isEnabled ? (
                  <Bell className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 fill-current" />
                ) : (
                  <BellOff className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>{lang === 'ar' ? dhikr.labelAr : dhikr.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Location & Calculation Method Picker Modal */}
      {showLocationModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#152A23] dark:text-[#FAF4EB] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#D8BD7B]" />
                <span>{lang === 'ar' ? 'تحديد موقع مواقيت الصلاة' : 'Select Prayer Location'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowLocationModal(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* GPS Detection Button */}
            <button
              type="button"
              onClick={handleDetectGPS}
              disabled={isLocating}
              className="w-full min-h-[48px] px-4 py-3 bg-gradient-to-r from-[#123F35] to-[#1A5447] text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md hover:opacity-95 transition-all"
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
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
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
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border-emerald-400 dark:border-emerald-600'
                          : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div>
                        <div className="font-bold">{lang === 'ar' ? city.nameAr : city.nameEn}</div>
                        <div className="text-[10px] text-slate-400">
                          {lang === 'ar' ? city.countryAr : city.countryEn}
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Calculation Method Selection */}
            <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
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
                className="w-full min-h-[44px] px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-tajawal focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {CALCULATION_METHODS.map((method) => (
                  <option key={method.id} value={method.id}>
                    {lang === 'ar' ? method.nameAr : method.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
