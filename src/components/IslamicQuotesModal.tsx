import React, { useState, useMemo } from 'react';
import {
  X,
  Copy,
  Check,
  Share2,
  Sparkles,
  BookOpen,
  Heart,
  Send,
  MessageCircle,
  Search,
  Shuffle,
  Sun,
  Flame,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export interface IslamicQuote {
  id: string;
  category: 'reminders' | 'duas' | 'relief' | 'friday' | 'quran';
  textAr: string;
  textEn: string;
  sourceAr: string;
  sourceEn: string;
}

export const ISLAMIC_QUOTES: IslamicQuote[] = [
  {
    id: 'quote-1',
    category: 'quran',
    textAr: 'وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ',
    textEn: 'And whoever fears Allah - He will make for him a way out and provide for him from where he does not expect.',
    sourceAr: 'سورة الطلاق: ٢-٣',
    sourceEn: 'Surah At-Talaq: 2-3',
  },
  {
    id: 'quote-2',
    category: 'relief',
    textAr: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ',
    textEn: 'Allah does not burden a soul beyond that it can bear.',
    sourceAr: 'سورة البقرة: ٢٨٦',
    sourceEn: 'Surah Al-Baqarah: 286',
  },
  {
    id: 'quote-3',
    category: 'reminders',
    textAr: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    textEn: 'Unquestionably, by the remembrance of Allah hearts are assured.',
    sourceAr: 'سورة الرعد: ٢٨',
    sourceEn: 'Surah Ar-Ra’d: 28',
  },
  {
    id: 'quote-4',
    category: 'duas',
    textAr: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    textEn: 'Our Lord, give us in this world that which is good and in the Hereafter that which is good and protect us from the punishment of the Fire.',
    sourceAr: 'دعاء قرآني مبارك',
    sourceEn: 'Quranic Supplication',
  },
  {
    id: 'quote-5',
    category: 'duas',
    textAr: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    textEn: 'O Allah, I ask You for beneficial knowledge, good provision, and acceptable deeds.',
    sourceAr: 'حديث صحيح - سنن ابن ماجه',
    sourceEn: 'Sahih Hadith - Ibn Majah',
  },
  {
    id: 'quote-6',
    category: 'relief',
    textAr: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا · إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    textEn: 'For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease.',
    sourceAr: 'سورة الشرح: ٥-٦',
    sourceEn: 'Surah Ash-Sharh: 5-6',
  },
  {
    id: 'quote-7',
    category: 'friday',
    textAr: 'إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا',
    textEn: 'Indeed, Allah confers blessing upon the Prophet, and His angels. O you who have believed, ask [Allah to confer] blessing upon him and ask [Allah to grant him] peace.',
    sourceAr: 'سورة الأحزاب: ٥٦ - سنن الجمعة',
    sourceEn: 'Surah Al-Ahzab: 56',
  },
  {
    id: 'quote-8',
    category: 'friday',
    textAr: 'اللهم صلِّ وسلِّم وبارك على نبينا وحبيبنا محمد وعلى آله وصحبه أجمعين صلاةً تفرّج بها الهموم وتُنير بها الدروب.',
    textEn: 'O Allah, send blessings upon our Prophet Muhammad, easing all worries and illuminating paths.',
    sourceAr: 'صلاة على النبي ﷺ',
    sourceEn: 'Salawat on the Prophet ﷺ',
  },
  {
    id: 'quote-9',
    category: 'reminders',
    textAr: 'احْفَظِ اللَّهَ يَحْفَظْكَ، احْفَظِ اللَّهَ تَجِدْهُ تُجَاهَكَ، إِذَا سَأَلْتَ فَاسْأَلِ اللَّهَ، وَإِذَا اسْتَعَنْتَ فَاسْتَعِنْ بِاللَّهِ',
    textEn: 'Be mindful of Allah and He will protect you. Be mindful of Allah and you will find Him before you.',
    sourceAr: 'حديث شريف - رواه الترمذي',
    sourceEn: 'Hadith - At-Tirmidhi',
  },
  {
    id: 'quote-10',
    category: 'relief',
    textAr: 'لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ · دعاء ذي النون ما دعا به مكروب إلا فرّج الله عنه',
    textEn: 'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
    sourceAr: 'سورة الأنبياء: ٨٧',
    sourceEn: 'Surah Al-Anbiya: 87',
  },
  {
    id: 'quote-11',
    category: 'duas',
    textAr: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',
    textEn: 'O Ever-Living, O Sustainer, in Your mercy I seek relief; set right for me all of my affairs, and do not leave me to myself even for the blink of an eye.',
    sourceAr: 'من أذكار الصباح والمساء',
    sourceEn: 'Morning & Evening Supplication',
  },
  {
    id: 'quote-12',
    category: 'reminders',
    textAr: 'ما من يومٍ يصبح فيه العباد إلا وملكان ينزلان، فيقول أحدهما: اللهم أعطِ منفقًا خلفًا، ويقول الآخر: اللهم أعطِ ممسكًا تلفًا',
    textEn: 'Two angels descend every morning: one says, O Allah, give compensation to the one who spends; the other says, O Allah, give ruin to the one who withholds.',
    sourceAr: 'متفق عليه - البخاري ومسلم',
    sourceEn: 'Sahih Al-Bukhari & Muslim',
  },
  {
    id: 'quote-13',
    category: 'quran',
    textAr: 'وَاصْبِرْ لِحُكْمِ رَبِّكَ فَإِنَّكَ بِأَعْيُنِنَا ۖ وَسَبِّحْ بِحَمْدِ رَبِّكَ حِينَ تَقُومُ',
    textEn: 'And be patient for the decision of your Lord, for indeed, you are in Our eyes. And exalt [Allah] with praise of your Lord when you arise.',
    sourceAr: 'سورة الطور: ٤٨',
    sourceEn: 'Surah At-Tur: 48',
  },
  {
    id: 'quote-14',
    category: 'relief',
    textAr: 'سَيَجْعَلُ اللَّهُ بَعْدَ عُسْرٍ يُسْرًا · ما ضاقت إلا فرجها الله بألطاف خفية لا تخطر على قلب بشر.',
    textEn: 'Allah will bring about, after hardship, ease.',
    sourceAr: 'سورة الطلاق: ٧',
    sourceEn: 'Surah At-Talaq: 7',
  },
  {
    id: 'quote-15',
    category: 'duas',
    textAr: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ',
    textEn: 'O Allah, I seek refuge in You from grief and sadness, weakness and laziness, miserliness and cowardice, the burden of debt and the oppression of men.',
    sourceAr: 'صحيح البخاري',
    sourceEn: 'Sahih Al-Bukhari',
  },
  {
    id: 'quote-16',
    category: 'reminders',
    textAr: 'طوبى لمن وجد في صحيفته استغفاراً كثيراً · أستغفر الله العظيم وأتوب إليه من كل ذنب عظيم.',
    textEn: 'Glad tidings to whoever finds much seeking of forgiveness in their record.',
    sourceAr: 'حديث شريف - سنن ابن ماجه',
    sourceEn: 'Hadith - Sunan Ibn Majah',
  },
];

interface IslamicQuotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'en';
}

export const IslamicQuotesModal: React.FC<IslamicQuotesModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  const { showNotification, isRTL } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = [
    { id: 'all', labelAr: 'الكل', labelEn: 'All' },
    { id: 'reminders', labelAr: 'مواعظ وتذكرة', labelEn: 'Wisdom' },
    { id: 'duas', labelAr: 'أدعية مأثورة', labelEn: 'Supplications' },
    { id: 'relief', labelAr: 'طمأنينة وفرج', labelEn: 'Peace & Relief' },
    { id: 'friday', labelAr: 'يوم الجمعة', labelEn: 'Friday' },
    { id: 'quran', labelAr: 'قبسات قرآنية', labelEn: 'Quran' },
  ];

  const filteredQuotes = useMemo(() => {
    return ISLAMIC_QUOTES.filter((item) => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.textAr.toLowerCase().includes(q) ||
        item.textEn.toLowerCase().includes(q) ||
        item.sourceAr.toLowerCase().includes(q) ||
        item.sourceEn.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  if (!isOpen) return null;

  const handleCopy = (quote: IslamicQuote) => {
    const isAr = lang === 'ar';
    const textToCopy = isAr
      ? `«${quote.textAr}»\n\n📌 ${quote.sourceAr}\n\n— عبر تطبيق ثبات 🌿`
      : `"${quote.textEn}"\n\n— ${quote.sourceEn}\n(Shared from Thabat App 🌿)`;

    if (navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy).then(() => {
        setCopiedId(quote.id);
        showNotification(isAr ? 'تم نسخ المقتطف بنجاح 📋' : 'Quote copied to clipboard 📋', 'success');
        setTimeout(() => setCopiedId(null), 2500);
      }).catch(() => {
        showNotification(isAr ? 'تعذر النسخ تلقائياً' : 'Could not copy', 'info');
      });
    }
  };

  const handleShare = async (quote: IslamicQuote) => {
    const isAr = lang === 'ar';
    const shareText = isAr
      ? `«${quote.textAr}»\n\n📌 ${quote.sourceAr}\n\n— عبر تطبيق ثبات 🌿\nhttps://thabat.app`
      : `"${quote.textEn}"\n\n— ${quote.sourceEn}\n(Shared from Thabat App 🌿)`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: isAr ? 'حالات واقتباسات دينية' : 'Islamic Quote',
          text: shareText,
        });
        showNotification(isAr ? 'تمت المشاركة بنجاح' : 'Shared successfully', 'success');
        return;
      } catch {
        // user cancelled or share failed, fallback to copy
      }
    }

    // Fallback: Copy to clipboard and notify
    handleCopy(quote);
  };

  const getWhatsAppShareUrl = (quote: IslamicQuote) => {
    const isAr = lang === 'ar';
    const shareText = isAr
      ? `«${quote.textAr}»\n\n📌 ${quote.sourceAr}\n\n— عبر تطبيق ثبات 🌿`
      : `"${quote.textEn}"\n\n— ${quote.sourceEn}\n(Thabat App 🌿)`;
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl bg-[#FAF6EE] dark:bg-[#0D1A14] rounded-3xl shadow-2xl border border-[#D8BD7B]/30 flex flex-col max-h-[90vh] overflow-hidden font-tajawal text-[#152A23] dark:text-[#FAF4EB]"
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-[#E8DECF] dark:border-[#1E2D4A] flex items-center justify-between bg-[#F4EBDD]/60 dark:bg-[#12231A]/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#123F35] dark:bg-emerald-600 text-[#D8BD7B] dark:text-emerald-100 flex items-center justify-center shadow-xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#123F35] dark:text-[#FAF4EB]">
                {lang === 'ar' ? 'حالات دينية ومقتطفات' : 'Islamic Quotes & Statuses'}
              </h3>
              <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8]">
                {lang === 'ar'
                  ? 'مقتطفات قرآنية وأدعية مباركة جاهزة للنسخ والمشاركة كحالات واتساب'
                  : 'Categorized Islamic quotes, prayers & daily reminders for sharing'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#5A6D65] hover:text-[#123F35] dark:text-[#94A3B8] dark:hover:text-[#FAF4EB] hover:bg-[#EADBCC] dark:hover:bg-[#15223E] transition-colors cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar & Category Filters */}
        <div className="p-4 border-b border-[#E8DECF] dark:border-[#1E2D4A] space-y-3 bg-[#FAF6EE] dark:bg-[#0D1A14]">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#5A6D65] dark:text-[#94A3B8] absolute top-3.5 start-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={lang === 'ar' ? 'ابحث في الآيات والأدعية والمواعظ...' : 'Search quotes, verses and prayers...'}
              className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-white dark:bg-[#15223E] border border-[#E8DECF] dark:border-[#1E2D4A] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#D8BD7B] placeholder:text-slate-400"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-[#123F35] dark:bg-emerald-600 text-[#FAF4EB] shadow-xs'
                      : 'bg-white/80 dark:bg-[#15223E] text-[#5A6D65] dark:text-[#94A3B8] border border-[#E8DECF] dark:border-[#1E2D4A] hover:bg-[#EADBCC]'
                  }`}
                >
                  {lang === 'ar' ? cat.labelAr : cat.labelEn}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quotes List */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1">
          {filteredQuotes.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <Sparkles className="w-8 h-8 text-[#D8BD7B] mx-auto opacity-70" />
              <p className="text-sm font-bold text-[#123F35] dark:text-[#FAF4EB]">
                {lang === 'ar' ? 'لا توجد مقتطفات مطابقة للبحث' : 'No quotes match your search'}
              </p>
              <p className="text-xs text-[#5A6D65] dark:text-[#94A3B8]">
                {lang === 'ar' ? 'جرّب البحث بكلمة أخرى أو اختر تصنيفاً مختلفاً' : 'Try another search term or category'}
              </p>
            </div>
          ) : (
            filteredQuotes.map((quote) => {
              const isCopied = copiedId === quote.id;
              return (
                <div
                  key={quote.id}
                  className="spiritual-card rounded-2xl p-4 sm:p-5 shadow-xs border border-[#E8DECF] dark:border-[#1E2D4A] hover:border-[#D8BD7B]/50 transition-all space-y-3 bg-white/70 dark:bg-[#12231A]/40"
                >
                  {/* Quote Text */}
                  <div className="space-y-1.5">
                    <p className="text-base sm:text-lg font-amiri font-bold leading-relaxed text-[#123F35] dark:text-[#FAF4EB]">
                      «{lang === 'ar' ? quote.textAr : quote.textEn}»
                    </p>
                    <div className="flex items-center justify-between text-xs text-[#5A6D65] dark:text-[#94A3B8] font-tajawal pt-1">
                      <span className="font-semibold text-[#8B6B23] dark:text-[#D8BD7B]">
                        {lang === 'ar' ? quote.sourceAr : quote.sourceEn}
                      </span>
                    </div>
                  </div>

                  {/* Actions: One-click Copy & WhatsApp Direct Share */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E8DECF]/60 dark:border-[#1E2D4A]/60">
                    {/* Copy Button */}
                    <button
                      type="button"
                      onClick={() => handleCopy(quote)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer min-h-[36px] ${
                        isCopied
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#F4EBDD] dark:bg-[#15223E] hover:bg-[#EADBCC] text-[#123F35] dark:text-[#FAF4EB] border border-[#D8BD7B]/30'
                      }`}
                      title={lang === 'ar' ? 'نسخ المقتطف' : 'Copy quote'}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>{lang === 'ar' ? 'تم النسخ' : 'Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'نسخ' : 'Copy'}</span>
                        </>
                      )}
                    </button>

                    {/* WhatsApp Status Share link */}
                    <a
                      href={getWhatsAppShareUrl(quote)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#128C7E] dark:text-[#25D366] border border-[#25D366]/30 transition-all cursor-pointer min-h-[36px]"
                      title={lang === 'ar' ? 'مشاركة كحالة واتساب' : 'Share to WhatsApp'}
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
                    </a>

                    {/* Native Share / Social Share */}
                    <button
                      type="button"
                      onClick={() => handleShare(quote)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#123F35] hover:bg-[#195447] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-[#FAF4EB] transition-all cursor-pointer min-h-[36px] shadow-xs active:scale-95"
                      title={lang === 'ar' ? 'مشاركة الحالة' : 'Share'}
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'مشاركة' : 'Share'}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 sm:p-4 border-t border-[#E8DECF] dark:border-[#1E2D4A] bg-[#F4EBDD]/60 dark:bg-[#12231A]/60 flex items-center justify-between text-xs text-[#5A6D65] dark:text-[#94A3B8]">
          <span>{lang === 'ar' ? '«الدال على الخير كفاعله»' : 'Whoever guides to good gets its reward'}</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white dark:bg-[#15223E] font-bold text-xs border border-[#E8DECF] dark:border-[#1E2D4A] hover:bg-[#EADBCC] cursor-pointer"
          >
            {lang === 'ar' ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
