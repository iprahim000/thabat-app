import React, { useState, useEffect } from 'react';
import {
  X,
  Bell,
  CheckCircle2,
  Clock,
  BookOpen,
  Users,
  Trophy,
  Check,
  Settings,
  Volume2,
  VolumeX,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  SpiritualNotification,
  NotificationPreferences,
  getStoredNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getNotificationPreferences,
  saveNotificationPreferences,
  requestWebNotificationPermission,
} from '../lib/notificationService';

interface NotificationCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenKhatmahModal?: () => void;
  onOpenMilestonesModal?: () => void;
}

type CategoryFilter = 'all' | 'prayer' | 'quran' | 'khatmah' | 'milestone';

export const NotificationCenterModal: React.FC<NotificationCenterModalProps> = ({
  isOpen,
  onClose,
  onOpenKhatmahModal,
  onOpenMilestonesModal,
}) => {
  const { lang, isRTL, navigateTo } = useApp();
  const [notifications, setNotifications] = useState<SpiritualNotification[]>([]);
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>('all');
  const [activeTab, setActiveTab] = useState<'feed' | 'settings'>('feed');
  const [prefs, setPrefs] = useState<NotificationPreferences>(() => getNotificationPreferences());

  const isAr = lang === 'ar';

  useEffect(() => {
    if (isOpen) {
      setNotifications(getStoredNotifications());
      setPrefs(getNotificationPreferences());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleMarkAsRead = (id: string) => {
    const updated = markNotificationAsRead(id);
    setNotifications(updated);
  };

  const handleMarkAllRead = () => {
    const updated = markAllNotificationsAsRead();
    setNotifications(updated);
  };

  const handlePrefToggle = (key: keyof NotificationPreferences) => {
    const updated = { ...prefs, [key]: !prefs[key] };
    setPrefs(updated);
    saveNotificationPreferences(updated);
  };

  const handleRequestPermission = async () => {
    await requestWebNotificationPermission();
  };

  const handleActionClick = (notif: SpiritualNotification) => {
    handleMarkAsRead(notif.id);
    onClose();

    if (notif.actionType === 'quran') {
      navigateTo('quran');
    } else if (notif.actionType === 'khatmah' && onOpenKhatmahModal) {
      onOpenKhatmahModal();
    } else if (notif.actionType === 'milestones' && onOpenMilestonesModal) {
      onOpenMilestonesModal();
    } else if (notif.actionType === 'dhikr') {
      navigateTo('dhikr');
    } else {
      navigateTo('today');
    }
  };

  const filteredNotifs =
    activeFilter === 'all'
      ? notifications
      : notifications.filter((n) => n.category === activeFilter);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
      dir={isRTL ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FAF6EE] dark:bg-[#0B1528] border border-[#D8BD7B]/40 dark:border-[#1E2D4A] rounded-3xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8DECF] dark:border-[#1E2D4A] flex items-center justify-between bg-[#F4EBDD]/60 dark:bg-[#111C33]/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#123F35] text-[#D8BD7B] flex items-center justify-center shadow-xs">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#123F35] dark:text-[#F1F5F9] font-tajawal">
                  {isAr ? 'مركز التنبيهات الإيمانية' : 'Spiritual Notifications'}
                </h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-stone-900">
                    {unreadCount} {isAr ? 'جديد' : 'New'}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal">
                {isAr ? 'تذكير بالصلوات، الأوراد، والختمات' : 'Prayers, adhkar, and khatmah alerts'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#5A6D65] dark:text-slate-400 hover:bg-[#EADBCC] dark:hover:bg-[#1E2D4A] cursor-pointer transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Segmented Control (Feed vs Settings) */}
        <div className="p-3 bg-[#FAF6EE] dark:bg-[#0B1528] border-b border-[#E8DECF] dark:border-[#1E2D4A] flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'feed'
                ? 'bg-[#123F35] text-white shadow-xs'
                : 'text-[#5A6D65] dark:text-slate-400 hover:bg-[#F4EBDD] dark:hover:bg-[#15223E]'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>{isAr ? 'التنبيهات' : 'Alerts Feed'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#123F35] text-white shadow-xs'
                : 'text-[#5A6D65] dark:text-slate-400 hover:bg-[#F4EBDD] dark:hover:bg-[#15223E]'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>{isAr ? 'إعدادات الإشعارات' : 'Preferences'}</span>
          </button>
        </div>

        {/* Content Body */}
        {activeTab === 'feed' ? (
          <>
            {/* Filter Pills & Mark All Read */}
            <div className="px-4 py-2.5 bg-[#F4EBDD]/40 dark:bg-[#111C33]/40 border-b border-[#E8DECF] dark:border-[#1E2D4A] flex items-center justify-between gap-2 overflow-x-auto text-xs">
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveFilter('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    activeFilter === 'all'
                      ? 'bg-[#123F35] text-white'
                      : 'text-[#5A6D65] dark:text-slate-400 hover:bg-stone-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {isAr ? 'الكل' : 'All'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilter('prayer')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    activeFilter === 'prayer'
                      ? 'bg-[#123F35] text-white'
                      : 'text-[#5A6D65] dark:text-slate-400 hover:bg-stone-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {isAr ? 'الصلوات' : 'Prayers'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilter('quran')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    activeFilter === 'quran'
                      ? 'bg-[#123F35] text-white'
                      : 'text-[#5A6D65] dark:text-slate-400 hover:bg-stone-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {isAr ? 'القرآن' : 'Quran'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilter('khatmah')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    activeFilter === 'khatmah'
                      ? 'bg-[#123F35] text-white'
                      : 'text-[#5A6D65] dark:text-slate-400 hover:bg-stone-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {isAr ? 'الختمة' : 'Khatmah'}
                </button>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-[11px] font-semibold text-[#123F35] dark:text-emerald-400 hover:underline shrink-0 cursor-pointer"
                >
                  {isAr ? 'تحديد الكل كمقروء' : 'Mark all read'}
                </button>
              )}
            </div>

            {/* Notification Cards List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {filteredNotifs.length === 0 ? (
                <div className="py-12 text-center text-[#7A8C84] dark:text-slate-400">
                  <Bell className="w-10 h-10 mx-auto mb-2 opacity-40 text-[#D8BD7B]" />
                  <p className="text-sm font-semibold">{isAr ? 'لا توجد تنبيهات حالياً' : 'No notifications'}</p>
                </div>
              ) : (
                filteredNotifs.map((item) => {
                  let IconComp = Bell;
                  let iconBg = 'bg-emerald-500/10 text-[#123F35] dark:text-emerald-400';

                  if (item.category === 'prayer') {
                    IconComp = Clock;
                    iconBg = 'bg-blue-500/15 text-blue-600 dark:text-blue-400';
                  } else if (item.category === 'quran') {
                    IconComp = BookOpen;
                    iconBg = 'bg-amber-500/15 text-amber-600 dark:text-amber-400';
                  } else if (item.category === 'khatmah') {
                    IconComp = Users;
                    iconBg = 'bg-purple-500/15 text-purple-600 dark:text-purple-400';
                  } else if (item.category === 'milestone') {
                    IconComp = Trophy;
                    iconBg = 'bg-amber-500/15 text-amber-500';
                  }

                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                        item.read
                          ? 'bg-white dark:bg-[#131F36] border-[#E8DECF] dark:border-[#1E2D4A] opacity-80'
                          : 'bg-[#FAF6EE] dark:bg-[#162544] border-[#D8BD7B]/60 dark:border-emerald-500/40 shadow-xs ring-1 ring-[#D8BD7B]/30'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
                        <IconComp className="w-5 h-5" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs sm:text-sm font-bold text-[#123F35] dark:text-slate-100 font-tajawal truncate">
                            {isAr ? item.titleAr : item.titleEn}
                          </h4>
                          {!item.read && (
                            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                          )}
                        </div>

                        <p className="text-xs text-[#3E544A] dark:text-slate-300 mt-1 leading-relaxed">
                          {isAr ? item.bodyAr : item.bodyEn}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-[#E8DECF]/60 dark:border-slate-800">
                          {item.actionType && (
                            <button
                              type="button"
                              onClick={() => handleActionClick(item)}
                              className="text-xs font-bold text-[#123F35] dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <span>{isAr ? 'الانتقال والمشاهدة' : 'View Action'}</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                          {!item.read && (
                            <button
                              type="button"
                              onClick={() => handleMarkAsRead(item.id)}
                              className="text-[11px] text-[#7A8C84] dark:text-slate-400 hover:text-[#123F35] cursor-pointer"
                            >
                              {isAr ? 'تم الاطلاع' : 'Mark as read'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        ) : (
          /* Preferences Tab */
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            <div className="p-4 rounded-2xl bg-[#F4EBDD]/80 dark:bg-[#132038] border border-[#E8DECF] dark:border-[#1E2D4A] space-y-3">
              <h4 className="text-sm font-bold text-[#123F35] dark:text-emerald-300 font-tajawal">
                {isAr ? 'تخصيص الإشعارات الإيمانية:' : 'Notification Alert Settings:'}
              </h4>

              <label className="flex items-center justify-between py-2 border-b border-[#E8DECF]/60 dark:border-slate-800 cursor-pointer">
                <div>
                  <p className="text-xs sm:text-sm font-semibold text-[#123F35] dark:text-slate-200">
                    {isAr ? 'تنبيهات مواقيت الصلاة والأذان' : 'Prayer Times & Adhan Alerts'}
                  </p>
                  <p className="text-[11px] text-[#5A6D65] dark:text-slate-400">
                    {isAr ? 'إشعار عند حلول وقت كل صلاة مفروضة' : 'Alert at each obligatory prayer time'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.prayerAlerts}
                  onChange={() => handlePrefToggle('prayerAlerts')}
                  className="w-4 h-4 rounded text-[#123F35] focus:ring-[#123F35] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between py-2 border-b border-[#E8DECF]/60 dark:border-slate-800 cursor-pointer">
                <div>
                  <p className="text-xs sm:text-sm font-semibold text-[#123F35] dark:text-slate-200">
                    {isAr ? 'أذكار الصباح والمساء' : 'Morning & Evening Adhkar'}
                  </p>
                  <p className="text-[11px] text-[#5A6D65] dark:text-slate-400">
                    {isAr ? 'تذكير رقيق بعد الفجر وقبل الغروب' : 'Gentle reminders at dawn and dusk'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.morningAdhkarAlert}
                  onChange={() => handlePrefToggle('morningAdhkarAlert')}
                  className="w-4 h-4 rounded text-[#123F35] focus:ring-[#123F35] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between py-2 border-b border-[#E8DECF]/60 dark:border-slate-800 cursor-pointer">
                <div>
                  <p className="text-xs sm:text-sm font-semibold text-[#123F35] dark:text-slate-200">
                    {isAr ? 'آية اليوم وتدبر' : 'Daily Quranic Contemplation'}
                  </p>
                  <p className="text-[11px] text-[#5A6D65] dark:text-slate-400">
                    {isAr ? 'قبس قرآني يومي ملهم' : 'Daily inspiring Quran verse'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.dailyAyahAlert}
                  onChange={() => handlePrefToggle('dailyAyahAlert')}
                  className="w-4 h-4 rounded text-[#123F35] focus:ring-[#123F35] cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between py-2 cursor-pointer">
                <div>
                  <p className="text-xs sm:text-sm font-semibold text-[#123F35] dark:text-slate-200">
                    {isAr ? 'مستجدات الختمة الجماعية' : 'Group Khatmah Updates'}
                  </p>
                  <p className="text-[11px] text-[#5A6D65] dark:text-slate-400">
                    {isAr ? 'تنبيه عند اكتمال أو حجز جزء' : 'Alert when Ajzaa are completed or reserved'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.khatmahCircleAlert}
                  onChange={() => handlePrefToggle('khatmahCircleAlert')}
                  className="w-4 h-4 rounded text-[#123F35] focus:ring-[#123F35] cursor-pointer"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={handleRequestPermission}
              className="w-full py-2.5 px-4 rounded-xl bg-white dark:bg-[#1E2D4A] hover:bg-stone-50 dark:hover:bg-[#25375A] border border-[#D8BD7B]/50 text-[#123F35] dark:text-slate-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Bell className="w-4 h-4 text-[#D8BD7B]" />
              <span>{isAr ? 'تفعيل إشعارات المتصفح والنظام' : 'Enable System Browser Notifications'}</span>
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-[#E8DECF] dark:border-[#1E2D4A] bg-[#F4EBDD]/60 dark:bg-[#111C33]/60 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-5 rounded-xl bg-[#123F35] hover:bg-[#195447] text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
