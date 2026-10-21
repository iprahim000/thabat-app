// Global Verse Audio Player service for individual Quran verses recitation
// Uses legitimate, licensed and authentic EveryAyah / Quran.com CDNs

export interface ReciterOption {
  id: string;
  nameAr: string;
  nameEn: string;
  baseUrl: string;
}

export const RECITERS_LIST: ReciterOption[] = [
  {
    id: 'alafasy',
    nameAr: 'مشاري بن راشد العفاسي',
    nameEn: 'Mishary Rashid Alafasy',
    baseUrl: 'https://everyayah.com/data/Alafasy_128kbps',
  },
  {
    id: 'abdulbasit',
    nameAr: 'عبد الباسط عبد الصمد (مرتل)',
    nameEn: 'AbdulBaset AbdulSamad (Murattal)',
    baseUrl: 'https://everyayah.com/data/Abdul_Basit_Murattal_192kbps',
  },
  {
    id: 'husary',
    nameAr: 'محمود خليل الحصري (مرتل)',
    nameEn: 'Mahmoud Khalil Al-Husary',
    baseUrl: 'https://everyayah.com/data/Husary_128kbps',
  },
  {
    id: 'minshawi',
    nameAr: 'محمد صديق المنشاوي (مرتل)',
    nameEn: 'Mohamed Siddiq Al-Minshawi',
    baseUrl: 'https://everyayah.com/data/Minshawy_Murattal_128kbps',
  },
  {
    id: 'ghamadi',
    nameAr: 'سعد الغامدي',
    nameEn: 'Saad Al-Ghamdi',
    baseUrl: 'https://everyayah.com/data/Ghamadi_40kbps',
  },
];

export interface AudioPlaybackState {
  isPlaying: boolean;
  verseKey: string | null;
  currentTime: number;
  duration: number;
  reciterId: string;
  isLoading: boolean;
}

class VerseAudioService {
  private audio: HTMLAudioElement | null = null;
  private currentVerseKey: string | null = null;
  private currentReciterId: string = 'alafasy';
  private listeners: Array<(state: AudioPlaybackState) => void> = [];
  private isLoadingAudio: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const savedReciter = localStorage.getItem('thabat_selected_reciter');
      if (savedReciter && RECITERS_LIST.some((r) => r.id === savedReciter)) {
        this.currentReciterId = savedReciter;
      }
    }
  }

  public getReciterId(): string {
    return this.currentReciterId;
  }

  public setReciter(reciterId: string) {
    if (this.currentReciterId === reciterId) return;
    this.currentReciterId = reciterId;
    try {
      localStorage.setItem('thabat_selected_reciter', reciterId);
    } catch {}

    if (this.audio && this.currentVerseKey) {
      const wasPlaying = !this.audio.paused;
      const key = this.currentVerseKey;
      this.stop();
      if (wasPlaying) {
        this.playVerse(key);
      }
    }
    this.notify();
  }

  public subscribe(listener: (state: AudioPlaybackState) => void): () => void {
    this.listeners.push(listener);
    listener(this.getState());
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private getState(): AudioPlaybackState {
    return {
      isPlaying: !!(this.audio && !this.audio.paused),
      verseKey: this.currentVerseKey,
      currentTime: this.audio ? this.audio.currentTime : 0,
      duration: this.audio && !isNaN(this.audio.duration) ? this.audio.duration : 0,
      reciterId: this.currentReciterId,
      isLoading: this.isLoadingAudio,
    };
  }

  private notify() {
    const st = this.getState();
    this.listeners.forEach((l) => l(st));
  }

  public getAudioUrlForVerse(verseKey: string, reciterId: string = this.currentReciterId): string {
    const [surahStr, ayahStr] = verseKey.split(':');
    const sNum = parseInt(surahStr, 10).toString().padStart(3, '0');
    const aNum = parseInt(ayahStr, 10).toString().padStart(3, '0');
    const reciter = RECITERS_LIST.find((r) => r.id === reciterId) || RECITERS_LIST[0];
    return `${reciter.baseUrl}/${sNum}${aNum}.mp3`;
  }

  public playVerse(verseKey: string) {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('thabat_offline_audio_notice', {
            detail: {
              messageAr: 'التلاوة الصوتية تحتاج لاتصال بالإنترنت، بينما النص القرآني والتفاسير والأذكار متاحة بالكامل دون إنترنت.',
              messageEn: 'Audio recitation requires an internet connection. Quran text, tafsir, and adhkar work completely offline.',
            },
          })
        );
      }
      return;
    }

    if (this.currentVerseKey === verseKey && this.audio) {
      if (this.audio.paused) {
        this.audio.play().catch(console.warn);
      } else {
        this.audio.pause();
      }
      this.notify();
      return;
    }

    this.stop();
    this.currentVerseKey = verseKey;
    this.isLoadingAudio = true;
    this.notify();

    const url = this.getAudioUrlForVerse(verseKey, this.currentReciterId);
    const audio = new Audio(url);
    this.audio = audio;

    audio.addEventListener('canplay', () => {
      this.isLoadingAudio = false;
      this.notify();
    });

    audio.addEventListener('timeupdate', () => {
      this.notify();
    });

    audio.addEventListener('ended', () => {
      this.currentVerseKey = null;
      this.notify();
    });

    audio.addEventListener('error', () => {
      this.isLoadingAudio = false;
      this.stop();
      if (typeof window !== 'undefined' && typeof navigator !== 'undefined' && !navigator.onLine) {
        window.dispatchEvent(
          new CustomEvent('thabat_offline_audio_notice', {
            detail: {
              messageAr: 'التلاوة الصوتية تحتاج لاتصال بالإنترنت، بينما النص القرآني والتفاسير والأذكار متاحة بالكامل دون إنترنت.',
              messageEn: 'Audio recitation requires an internet connection. Quran text, tafsir, and adhkar work completely offline.',
            },
          })
        );
      }
    });

    audio.play().catch((err) => {
      console.warn('Playback error:', err);
      this.isLoadingAudio = false;
      this.notify();
    });
  }

  public pause() {
    if (this.audio) {
      this.audio.pause();
      this.notify();
    }
  }

  public seek(seconds: number) {
    if (this.audio) {
      this.audio.currentTime = seconds;
      this.notify();
    }
  }

  public stop() {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.audio = null;
    }
    this.currentVerseKey = null;
    this.isLoadingAudio = false;
    this.notify();
  }

  public toggleVerse(verseKey: string) {
    if (this.isVersePlaying(verseKey)) {
      this.stop();
    } else {
      this.playVerse(verseKey);
    }
  }

  public isVersePlaying(verseKey: string): boolean {
    return this.currentVerseKey === verseKey && !!(this.audio && !this.audio.paused);
  }
}

export const verseAudioService = new VerseAudioService();
export const verseAudio = verseAudioService;
