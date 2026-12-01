'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Heart,
  HelpCircle,
  RotateCcw,
  Search,
  Sparkles,
  Sprout,
  Trees,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { calculateQiblaBearing } from '@/lib/islamic-core';

export interface AllahNameItem {
  number: number;
  arabic: string;
  transliteration: string;
  meaning: string;
  howToUse: string;
  duaArabic: string;
  duaTranslit: string;
  duaMeaning: string;
}

interface Props {
  coords: { lat: number; lng: number };
}

const CORE_NAMES_FALLBACK: { number: number; arabic: string; transliteration: string; meaning: string }[] = [
  { number: 1, arabic: 'الرَّحْمَنُ', transliteration: 'Ar-Rahman', meaning: 'The Entirely Merciful' },
  { number: 2, arabic: 'الرَّحِيمُ', transliteration: 'Ar-Rahim', meaning: 'The Especially Merciful' },
  { number: 3, arabic: 'الْمَلِكُ', transliteration: 'Al-Malik', meaning: 'The Sovereign King' },
  { number: 4, arabic: 'الْقُدُّوسُ', transliteration: 'Al-Quddus', meaning: 'The Pure and Holy' },
  { number: 5, arabic: 'السَّلَامُ', transliteration: 'As-Salam', meaning: 'The Source of Peace and Safety' },
  { number: 6, arabic: 'الْمُؤْمِنُ', transliteration: 'Al-Mu’min', meaning: 'The Granter of Security and Faith' },
  { number: 7, arabic: 'الْمُهَيْمِنُ', transliteration: 'Al-Muhaymin', meaning: 'The Ever-Watchful Guardian' },
  { number: 8, arabic: 'الْعَزِيزُ', transliteration: 'Al-Aziz', meaning: 'The Almighty' },
  { number: 9, arabic: 'الْجَبَّارُ', transliteration: 'Al-Jabbar', meaning: 'The Compeller and Restorer of Broken Hearts' },
  { number: 10, arabic: 'الْمُتَكَبِّرُ', transliteration: 'Al-Mutakabbir', meaning: 'The Supreme in Greatness' },
  { number: 11, arabic: 'الْخَالِقُ', transliteration: 'Al-Khaliq', meaning: 'The Creator' },
  { number: 12, arabic: 'الْبَارِئُ', transliteration: 'Al-Bari’', meaning: 'The Evolver and Maker' },
  { number: 13, arabic: 'الْمُصَوِّرُ', transliteration: 'Al-Musawwir', meaning: 'The Fashioner of Forms' },
  { number: 14, arabic: 'الْغَفَّارُ', transliteration: 'Al-Ghaffar', meaning: 'The Constant Forgiver' },
  { number: 15, arabic: 'الْقَهَّارُ', transliteration: 'Al-Qahhar', meaning: 'The All-Prevailing Subduer' },
  { number: 16, arabic: 'الْوَهَّابُ', transliteration: 'Al-Wahhab', meaning: 'The Supreme Bestower' },
  { number: 17, arabic: 'الرَّزَّاقُ', transliteration: 'Ar-Razzaq', meaning: 'The Total Provider' },
  { number: 18, arabic: 'الْفَتَّاحُ', transliteration: 'Al-Fattah', meaning: 'The Opener of All Doors' },
  { number: 19, arabic: 'اَلْعَلِيْمُ', transliteration: 'Al-Alim', meaning: 'The All-Knowing' },
  { number: 20, arabic: 'الْقَابِضُ', transliteration: 'Al-Qabid', meaning: 'The One Who Withholds by Wisdom' },
  { number: 21, arabic: 'الْبَاسِطُ', transliteration: 'Al-Basit', meaning: 'The One Who Expands Provision and Mercy' },
  { number: 22, arabic: 'الْخَافِضُ', transliteration: 'Al-Khafid', meaning: 'The Abaser of the Arrogant' },
  { number: 23, arabic: 'الرَّافِعُ', transliteration: 'Ar-Rafi’', meaning: 'The Exalter of the Humble' },
  { number: 24, arabic: 'الْمُعِزُّ', transliteration: 'Al-Mu’izz', meaning: 'The Bestower of Honor' },
  { number: 25, arabic: 'المُذِلُّ', transliteration: 'Al-Mudhill', meaning: 'The Humiliator of Tyranny' },
  { number: 26, arabic: 'السَّمِيعُ', transliteration: 'As-Sami’', meaning: 'The All-Hearing' },
  { number: 27, arabic: 'الْبَصِيرُ', transliteration: 'Al-Basir', meaning: 'The All-Seeing' },
  { number: 28, arabic: 'الْحَكَمُ', transliteration: 'Al-Hakam', meaning: 'The Impartial Judge' },
  { number: 29, arabic: 'الْعَدْلُ', transliteration: 'Al-Adl', meaning: 'The Utterly Just' },
  { number: 30, arabic: 'اللَّطِيفُ', transliteration: 'Al-Latif', meaning: 'The Subtle and Most Gentle' },
  { number: 31, arabic: 'الْخَبِيرُ', transliteration: 'Al-Khabir', meaning: 'The All-Aware' },
  { number: 32, arabic: 'الْحَلِيمُ', transliteration: 'Al-Halim', meaning: 'The Most Forbearing' },
  { number: 33, arabic: 'الْعَظِيمُ', transliteration: 'Al-Azim', meaning: 'The Magnificent' },
  { number: 34, arabic: 'الْغَفُورُ', transliteration: 'Al-Ghafur', meaning: 'The Great Forgiver' },
  { number: 35, arabic: 'الشَّكُورُ', transliteration: 'Ash-Shakur', meaning: 'The Most Appreciative' },
  { number: 36, arabic: 'الْعَلِيُّ', transliteration: 'Al-Aliyy', meaning: 'The Most High' },
  { number: 37, arabic: 'الْكَبِيرُ', transliteration: 'Al-Kabir', meaning: 'The Most Great' },
  { number: 38, arabic: 'الْحَفِيظُ', transliteration: 'Al-Hafiz', meaning: 'The Preserver and Protector' },
  { number: 39, arabic: 'المُقيِت', transliteration: 'Al-Muqit', meaning: 'The Sustainer' },
  { number: 40, arabic: 'الْحسِيبُ', transliteration: 'Al-Hasib', meaning: 'The Sufficient Reckoner' },
  { number: 41, arabic: 'الْجَلِيلُ', transliteration: 'Al-Jalil', meaning: 'The Majestic' },
  { number: 42, arabic: 'الْكَرِيمُ', transliteration: 'Al-Karim', meaning: 'The Most Generous' },
  { number: 43, arabic: 'الرَّقِيبُ', transliteration: 'Ar-Raqib', meaning: 'The Watchful' },
  { number: 44, arabic: 'الْمُجِيبُ', transliteration: 'Al-Mujib', meaning: 'The Responsive One' },
  { number: 45, arabic: 'الْوَاسِعُ', transliteration: 'Al-Wasi’', meaning: 'The All-Encompassing' },
  { number: 46, arabic: 'الْحَكِيمُ', transliteration: 'Al-Hakim', meaning: 'The All-Wise' },
  { number: 47, arabic: 'الْوَدُودُ', transliteration: 'Al-Wadud', meaning: 'The Most Loving' },
  { number: 48, arabic: 'الْمَجِيدُ', transliteration: 'Al-Majid', meaning: 'The Glorious' },
  { number: 49, arabic: 'الْبَاعِثُ', transliteration: 'Al-Ba’ith', meaning: 'The Resurrector' },
  { number: 50, arabic: 'الشَّهِيدُ', transliteration: 'Ash-Shahid', meaning: 'The Universal Witness' },
  { number: 51, arabic: 'الْحَقُّ', transliteration: 'Al-Haqq', meaning: 'The Absolute Truth' },
  { number: 52, arabic: 'الْوَكِيلُ', transliteration: 'Al-Wakil', meaning: 'The Ultimate Trustee' },
  { number: 53, arabic: 'الْقَوِيُّ', transliteration: 'Al-Qawiyy', meaning: 'The All-Strong' },
  { number: 54, arabic: 'الْمَتِينُ', transliteration: 'Al-Matin', meaning: 'The Firm and Steadfast' },
  { number: 55, arabic: 'الْوَلِيُّ', transliteration: 'Al-Waliyy', meaning: 'The Protecting Friend' },
  { number: 56, arabic: 'الْحَمِيدُ', transliteration: 'Al-Hamid', meaning: 'The Praiseworthy' },
  { number: 57, arabic: 'الْمُحْصِي', transliteration: 'Al-Muhsi', meaning: 'The All-Enumerating' },
  { number: 58, arabic: 'الْمُبْدِئُ', transliteration: 'Al-Mubdi’', meaning: 'The Originator' },
  { number: 59, arabic: 'الْمُعِيدُ', transliteration: 'Al-Mu’id', meaning: 'The Restorer' },
  { number: 60, arabic: 'الْمُحْيِي', transliteration: 'Al-Muhyi', meaning: 'The Giver of Life' },
  { number: 61, arabic: 'اَلْمُمِيتُ', transliteration: 'Al-Mumit', meaning: 'The Creator of Death' },
  { number: 62, arabic: 'الْحَيُّ', transliteration: 'Al-Hayy', meaning: 'The Ever-Living' },
  { number: 63, arabic: 'الْقَيُّومُ', transliteration: 'Al-Qayyum', meaning: 'The Self-Subsisting Sustainer' },
  { number: 64, arabic: 'الْوَاجِدُ', transliteration: 'Al-Wajid', meaning: 'The Perceiver and Finder' },
  { number: 65, arabic: 'الْمَاجِدُ', transliteration: 'Al-Majid', meaning: 'The Illustrious' },
  { number: 66, arabic: 'الْواحِدُ', transliteration: 'Al-Wahid', meaning: 'The One' },
  { number: 67, arabic: 'اَلاَحَدُ', transliteration: 'Al-Ahad', meaning: 'The Unique and Indivisible' },
  { number: 68, arabic: 'الصَّمَدُ', transliteration: 'As-Samad', meaning: 'The Eternal Refuge' },
  { number: 69, arabic: 'الْقَادِرُ', transliteration: 'Al-Qadir', meaning: 'The Omnipotent' },
  { number: 70, arabic: 'الْمُقْتَدِرُ', transliteration: 'Al-Muqtadir', meaning: 'The All-Determiner' },
  { number: 71, arabic: 'الْمُقَدِّمُ', transliteration: 'Al-Muqaddim', meaning: 'The Expediter' },
  { number: 72, arabic: 'الْمُؤَخِّرُ', transliteration: 'Al-Mu’akhkhir', meaning: 'The Delayer by Wisdom' },
  { number: 73, arabic: 'الأوَّلُ', transliteration: 'Al-Awwal', meaning: 'The First' },
  { number: 74, arabic: 'الآخِرُ', transliteration: 'Al-Akhir', meaning: 'The Last' },
  { number: 75, arabic: 'الظَّاهِرُ', transliteration: 'Az-Zahir', meaning: 'The Manifest' },
  { number: 76, arabic: 'الْبَاطِنُ', transliteration: 'Al-Batin', meaning: 'The Hidden and Near' },
  { number: 77, arabic: 'الْوَالِي', transliteration: 'Al-Wali', meaning: 'The Sole Governor' },
  { number: 78, arabic: 'الْمُتَعَالِي', transliteration: 'Al-Muta’ali', meaning: 'The Self-Exalted' },
  { number: 79, arabic: 'الْبَرُّ', transliteration: 'Al-Barr', meaning: 'The Source of All Goodness' },
  { number: 80, arabic: 'التَّوَابُ', transliteration: 'At-Tawwab', meaning: 'The Ever-Acceptor of Repentance' },
  { number: 81, arabic: 'الْمُنْتَقِمُ', transliteration: 'Al-Muntaqim', meaning: 'The Avenger of Oppression' },
  { number: 82, arabic: 'العَفُوُّ', transliteration: 'Al-Afuww', meaning: 'The Pardoner Who Erases Sins' },
  { number: 83, arabic: 'الرَّؤُوفُ', transliteration: 'Ar-Ra’uf', meaning: 'The Most Kind and Compassionate' },
  { number: 84, arabic: 'مَالِكُ الْمُلْكِ', transliteration: 'Malik-ul-Mulk', meaning: 'Master of All Sovereignty' },
  { number: 85, arabic: 'ذُوالْجَلَالِ وَالإكْرَامِ', transliteration: 'Dhul-Jalali wal-Ikram', meaning: 'Lord of Majesty and Generosity' },
  { number: 86, arabic: 'الْمُقْسِطُ', transliteration: 'Al-Muqsit', meaning: 'The Equitable' },
  { number: 87, arabic: 'الْجَامِعُ', transliteration: 'Al-Jami’', meaning: 'The Gatherer' },
  { number: 88, arabic: 'الْغَنِيُّ', transliteration: 'Al-Ghaniyy', meaning: 'The Self-Sufficient' },
  { number: 89, arabic: 'الْمُغْنِي', transliteration: 'Al-Mughni', meaning: 'The Enricher' },
  { number: 90, arabic: 'اَلْمَانِعُ', transliteration: 'Al-Mani’', meaning: 'The Preventer of Harm' },
  { number: 91, arabic: 'الضَّارَّ', transliteration: 'Ad-Darr', meaning: 'The Distresser by Justice' },
  { number: 92, arabic: 'النَّافِعُ', transliteration: 'An-Nafi’', meaning: 'The Creator of Good and Benefit' },
  { number: 93, arabic: 'النُّورُ', transliteration: 'An-Nur', meaning: 'The Light of the Heavens and Earth' },
  { number: 94, arabic: 'الْهَادِي', transliteration: 'Al-Hadi', meaning: 'The Guide' },
  { number: 95, arabic: 'الْبَدِيعُ', transliteration: 'Al-Badi’', meaning: 'The Incomparable Originator' },
  { number: 96, arabic: 'اَلْبَاقِي', transliteration: 'Al-Baqi', meaning: 'The Everlasting' },
  { number: 97, arabic: 'الْوَارِثُ', transliteration: 'Al-Warith', meaning: 'The Supreme Inheritor' },
  { number: 98, arabic: 'الرَّشِيدُ', transliteration: 'Ar-Rashid', meaning: 'The Guide to the Right Path' },
  { number: 99, arabic: 'الصَّبُورُ', transliteration: 'As-Sabur', meaning: 'The Most Patient' },
];

function enrichNameWithAuthenticDua(base: {
  number: number;
  arabic: string;
  transliteration: string;
  meaning: string;
}): AllahNameItem {
  const n = base.number;

  if (n === 1 || n === 2 || n === 30 || n === 47 || n === 83) {
    return {
      ...base,
      howToUse: `Invoke Allah SWT by "${base.transliteration}" (${base.meaning}) when seeking mercy for yourself, your parents, and the Ummah, and show gentleness to creation.`,
      duaArabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ أَصْلِحْ لِي شَأْنِي كُلَّهُ',
      duaTranslit: 'Ya Hayyu Ya Qayyumu birahmatika astaghith, aslih li sha’ni kullah',
      duaMeaning: 'O Ever-Living, O Self-Subsisting, by Your Mercy I seek assistance; rectify all of my affairs. (Sahih al-Jami 5820)',
    };
  }
  if (n === 14 || n === 34 || n === 80 || n === 82) {
    return {
      ...base,
      howToUse: `Call upon "${base.transliteration}" (${base.meaning}) during Sujood, after Salah, and in the last third of the night when turning back to Allah in sincere repentance.`,
      duaArabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
      duaTranslit: 'Allahumma innaka Afuwwun tuhibbul-afwa fa’fu anni',
      duaMeaning: 'O Allah, You are the Most Pardoning and You love to pardon, so pardon me. (Jami` at-Tirmidhi 3513)',
    };
  }
  if (n === 16 || n === 17 || n === 18 || n === 20 || n === 21 || n === 42 || n === 88 || n === 89) {
    return {
      ...base,
      howToUse: `Trust in "${base.transliteration}" (${base.meaning}) whether provision feels tight or abundant—knowing Allah withholds and expands purely out of wisdom.`,
      duaArabic: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ',
      duaTranslit: 'Allahummak-fini bihalalika an haramika wa aghnini bifadlika amman siwak',
      duaMeaning: 'O Allah, suffice me with what You have made lawful against what You have made unlawful, and enrich me by Your bounty from needing anyone besides You. (Tirmidhi 3563)',
    };
  }
  if (n === 5 || n === 6 || n === 7 || n === 38 || n === 52 || n === 55 || n === 90) {
    return {
      ...base,
      howToUse: `Call upon "${base.transliteration}" (${base.meaning}) morning and evening for protection of your family, heart, and faith from anxiety and harm.`,
      duaArabic: 'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
      duaTranslit: 'Allahumma Antas-Salamu wa minkas-salam, tabarakta ya Dhal-Jalali wal-Ikram',
      duaMeaning: 'O Allah, You are Peace and from You comes peace; Blessed are You, O Possessor of Majesty and Honor. (Sahih Muslim 591)',
    };
  }
  if (n === 19 || n === 46 || n === 93 || n === 94 || n === 98) {
    return {
      ...base,
      howToUse: `Invoke "${base.transliteration}" (${base.meaning}) before studying Quran, making life decisions, or praying Istikhara for clarity and right guidance.`,
      duaArabic: 'رَبِّ زِدْنِي عِلْمًا وَارْزُقْنِي فَهْمًا',
      duaTranslit: 'Rabbi zidni ilma warzuqni fahma',
      duaMeaning: 'My Lord, increase me in knowledge and grant me sound understanding. (Surah Ta-Ha 20:114)',
    };
  }
  return {
    ...base,
    howToUse: `Reflect on "${base.transliteration}" (${base.meaning}) in your daily Dua, praising Allah SWT by this attribute before asking for your needs in humility.`,
    duaArabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ بِكُلِّ اسْمٍ هُوَ لَكَ سَمَّيْتَ بِهِ نَفْسَكَ أَنْ تَجْعَلَ الْقُرْآنَ رَبِيعَ قَلْبِي',
    duaTranslit: 'Allahumma inni as’aluka bikulli ismin huwa laka sammayta bihi nafsaka an taj’alal-Qur’ana rabi’a qalbi',
    duaMeaning: 'O Allah, I ask You by every Name belonging to You with which You have named Yourself, to make the Quran the spring of my heart. (Musnad Ahmad 3712)',
  };
}

interface DailyAdhkarItem {
  id: string;
  arabic: string;
  translit: string;
  meaning: string;
  target: number;
}

const DAILY_ADHKAR: DailyAdhkarItem[] = [
  { id: 'current-name', arabic: 'يَا اللَّهُ', translit: 'Invoke Selected Name', meaning: 'Call upon Allah SWT by the active Name above', target: 33 },
  { id: 'subhanallah', arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', translit: 'SubhanAllahi wa bihamdihi', meaning: 'Glory and praise be to Allah', target: 100 },
  { id: 'istighfar', arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ', translit: 'Astaghfirullahal-Azim', meaning: 'I seek forgiveness from Allah, the Magnificent', target: 100 },
  { id: 'durood', arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', translit: 'Allahumma salli ‘ala Muhammad', meaning: 'O Allah, send blessings upon Muhammad ﷺ', target: 100 },
  { id: 'tahlil', arabic: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', translit: 'La ilaha illallahu wahdahu la sharika lah', meaning: 'None has the right to be worshipped except Allah alone', target: 100 },
];

const UNIVERSE_STARS = Array.from({ length: 42 }, (_, i) => ({
  id: i,
  cx: ((i * 73 + 19) % 340) + 10,
  cy: ((i * 47 + 23) % 250) + 10,
  r: i % 5 === 0 ? 1.6 : 0.9,
  opacity: i % 3 === 0 ? 0.8 : 0.4,
}));

export function AsmaDhikrTasbihView({ coords }: Props) {
  const [namesList, setNamesList] = useState<AllahNameItem[]>(() =>
    CORE_NAMES_FALLBACK.map(enrichNameWithAuthenticDua)
  );
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [showHadithGuide, setShowHadithGuide] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [activeDhikrId, setActiveDhikrId] = useState<string>('current-name');
  const [sessionCount, setSessionCount] = useState<number>(0);
  const [cycleCount, setCycleCount] = useState<number>(0);
  const [groveTrees, setGroveTrees] = useState<number>(0);
  const [waterSplash, setWaterSplash] = useState<boolean>(false);

  useEffect(() => {
    const savedCycle = Number(localStorage.getItem('nafs_dhikr_cycle') || '0');
    const savedTrees = Number(localStorage.getItem('nafs_orchard_trees') || '0');
    setCycleCount(savedCycle);
    setGroveTrees(savedTrees);

    fetch('https://api.aladhan.com/v1/asmaAlHusna')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (Array.isArray(json?.data) && json.data.length === 99) {
          const mapped = json.data.map(
            (item: { number: number; name: string; transliteration: string; en?: { meaning?: string } }) =>
              enrichNameWithAuthenticDua({
                number: item.number,
                arabic: item.name,
                transliteration: item.transliteration,
                meaning: item.en?.meaning || CORE_NAMES_FALLBACK[item.number - 1]?.meaning || '',
              })
          );
          setNamesList(mapped);
        }
      })
      .catch(() => {});
  }, []);

  const currentName = namesList[selectedIndex] || namesList[0];

  const speakTargetName = useCallback((target: AllahNameItem) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const arUtterance = new SpeechSynthesisUtterance(target.arabic);
    arUtterance.lang = 'ar-SA';
    arUtterance.rate = 0.85;

    const enUtterance = new SpeechSynthesisUtterance(`${target.transliteration}. ${target.meaning}`);
    enUtterance.lang = 'en-US';
    enUtterance.rate = 0.95;

    enUtterance.onend = () => setIsSpeaking(false);
    enUtterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(arUtterance);
    window.speechSynthesis.speak(enUtterance);
  }, []);

  // Selecting any Asma updates the view and pronounces it immediately
  const selectAndPronounceIndex = (idx: number) => {
    const normalized = ((idx % 99) + 99) % 99;
    setSelectedIndex(normalized);
    const chosen = namesList[normalized] || namesList[0];
    if (chosen) {
      speakTargetName(chosen);
    }
  };

  const toggleManualPronounce = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } else {
      speakTargetName(currentName);
    }
  };

  const filteredNames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return namesList;
    return namesList.filter(
      (n) =>
        String(n.number) === q ||
        n.transliteration.toLowerCase().includes(q) ||
        n.meaning.toLowerCase().includes(q) ||
        n.arabic.includes(q)
    );
  }, [searchQuery, namesList]);

  const handleTasbihTap = () => {
    const nextSession = sessionCount + 1;
    let nextCycle = cycleCount + 1;
    let nextTrees = groveTrees;

    if (nextCycle >= 100) {
      nextTrees += 1;
      nextCycle = 0;
      setGroveTrees(nextTrees);
      localStorage.setItem('nafs_orchard_trees', String(nextTrees));
    }

    setSessionCount(nextSession);
    setCycleCount(nextCycle);
    localStorage.setItem('nafs_dhikr_cycle', String(nextCycle));

    setWaterSplash(true);
    setTimeout(() => setWaterSplash(false), 400);

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(25);
    }
  };

  const activeDhikr =
    activeDhikrId === 'current-name'
      ? {
          id: 'current-name',
          arabic: `يَا ${currentName.arabic.replace(/^الْ?/, '')}`,
          translit: `Ya ${currentName.transliteration.replace(/^(Al-|Ar-|As-|Ash-|At-|Az-|Ad-|An-)/i, '')}`,
          meaning: `O ${currentName.meaning} — calling upon Allah by His Name`,
          target: 33,
        }
      : DAILY_ADHKAR.find((d) => d.id === activeDhikrId) || DAILY_ADHKAR[1];

  const growthStage =
    cycleCount < 15
      ? { level: 1, name: 'Seedling in Soil' }
      : cycleCount < 35
      ? { level: 2, name: 'Fresh Green Sprout' }
      : cycleCount < 60
      ? { level: 3, name: 'Growing Sapling' }
      : cycleCount < 85
      ? { level: 4, name: 'Blossoming Shrub' }
      : { level: 5, name: 'Flourishing Tree' };

  const qiblaBearing = Math.round(calculateQiblaBearing(coords.lat, coords.lng));

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-[#c8a265]/40 bg-gradient-to-b from-[#070a12] via-[#0c1222] to-[#0f1115] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#c8a265]">
              Asma-ul-Husna • Cosmic Calligraphy
            </span>
            <h2 className="font-serif text-lg font-bold text-[#f3f0e8]">The 99 Names of Allah SWT</h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleManualPronounce}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                isSpeaking
                  ? 'border-[#c8a265] bg-[#1f1c16] text-[#c8a265]'
                  : 'border-[#3d7a68] bg-[#1e2c29] text-[#a7d7c5]'
              }`}
              title="Pronounce Name"
            >
              {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{isSpeaking ? 'Stop Voice' : 'Pronounce'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHadithGuide((s) => !s)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#252932] bg-[#161920] px-2.5 py-1.5 text-xs font-medium text-[#c8a265]"
              title="Hadith & Navigation Guide"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Guide</span>
            </button>
          </div>
        </div>

        {showHadithGuide && (
          <div className="mt-3 rounded-xl border border-[#c8a265]/40 bg-[#0b0e17]/95 p-3.5 text-xs space-y-2">
            <div className="font-semibold text-[#c8a265]">
              Authentic Hadith & How to Navigate Asma-ul-Husna
            </div>
            <p className="leading-relaxed text-[#f3f0e8]">
              <strong>Prophetic Hadith:</strong> Prophet Muhammad ﷺ said: “Allah has ninety-nine Names, one hundred less one; whoever learns, understands, and acts upon them enters Paradise.” <em>(Sahih al-Bukhari 2736, Sahih Muslim 2677)</em>
            </p>
            <p className="leading-relaxed text-[#d6d3cb]">
              <strong>Quranic Command:</strong> “And to Allah belong the Best Names, so invoke Him by them.” <em>(Surah Al-A'raf 7:180)</em>
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#a7d7c5]">
              <li>Tap any Name card below or any glowing constellation star—it pronounces automatically in free voice.</li>
              <li>Use the <strong>Pronounce</strong> button anytime to replay the Arabic and English meaning.</li>
              <li>Recite the tailored <strong>Authentic Dua</strong> and use the merged <strong>Tasbih</strong> below to call upon Allah by that Name.</li>
            </ul>
          </div>
        )}

        {/* Cosmic Space SVG with Concentric Calligraphic Rings */}
        <div className="relative mt-3 flex flex-col items-center justify-center rounded-xl border border-[#1f2738] bg-[#060911]/90 py-3">
          <svg viewBox="0 0 360 270" className="h-64 w-full select-none">
            <defs>
              <radialGradient id="cosmicCoreGlow" cx="50%" cy="68%" r="48%">
                <stop offset="0%" stopColor="#c8a265" stopOpacity="0.32" />
                <stop offset="55%" stopColor="#529984" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#060911" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect x="0" y="0" width="360" height="270" fill="url(#cosmicCoreGlow)" />

            {UNIVERSE_STARS.map((st) => (
              <circle key={st.id} cx={st.cx} cy={st.cy} r={st.r} fill="#f3f0e8" opacity={st.opacity} />
            ))}

            <g transform="translate(180, 185)">
              <circle r="76" fill="none" stroke="#c8a265" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="3 3" />
              <circle r="56" fill="none" stroke="#c8a265" strokeOpacity="0.28" strokeWidth="1" />
              <circle r="36" fill="none" stroke="#529984" strokeOpacity="0.35" strokeWidth="1" />

              {Array.from({ length: 33 }, (_, i) => {
                const ring = selectedIndex % 3;
                const nameIdx = ring * 33 + i;
                const angle = (i / 33) * Math.PI * 2 - Math.PI / 2;
                const radius = 66;
                const nx = Math.cos(angle) * radius;
                const ny = Math.sin(angle) * radius;
                const isSelected = nameIdx === selectedIndex;

                return (
                  <g
                    key={i}
                    onClick={() => selectAndPronounceIndex(nameIdx)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle cx={nx} cy={ny} r="9" fill="#c8a265" opacity="0.35">
                        <animate attributeName="r" values="6;11;6" dur="2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    <circle
                      cx={nx}
                      cy={ny}
                      r={isSelected ? 4 : 2.3}
                      fill={isSelected ? '#f3f0e8' : '#c8a265'}
                      opacity={isSelected ? 1 : 0.55}
                    />
                  </g>
                );
              })}

              <circle r="21" fill="#181510" stroke="#c8a265" strokeWidth="1.5" />
              <text
                x="0"
                y="7"
                textAnchor="middle"
                fill="#e5c17b"
                fontSize="20"
                fontWeight="700"
                fontFamily="serif"
              >
                الله
              </text>
            </g>

            <text
              x="180"
              y="48"
              textAnchor="middle"
              fill="#e8c784"
              fontSize="34"
              fontWeight="700"
              fontFamily="serif"
              onClick={toggleManualPronounce}
              className="cursor-pointer"
            >
              {currentName.arabic}
            </text>
            <text
              x="180"
              y="74"
              textAnchor="middle"
              fill="#f3f0e8"
              fontSize="15"
              fontWeight="700"
            >
              {currentName.transliteration}
            </text>
            <text
              x="180"
              y="93"
              textAnchor="middle"
              fill="#a7d7c5"
              fontSize="11.5"
              fontWeight="500"
            >
              {currentName.meaning}
            </text>
          </svg>

          <div className="mt-1 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => selectAndPronounceIndex(selectedIndex - 1)}
              className="rounded-lg border border-[#252932] bg-[#161920] p-1.5 text-[#d6d3cb]"
              aria-label="Previous Name"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="rounded-full border border-[#c8a265]/40 bg-[#161920] px-3.5 py-1 text-xs font-bold text-[#c8a265] tabular-nums">
              {currentName.number} of 99
            </span>

            <button
              type="button"
              onClick={toggleManualPronounce}
              className="inline-flex items-center gap-1 rounded-full border border-[#3d7a68] bg-[#1e2c29] px-3 py-1 text-xs font-semibold text-[#a7d7c5]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Pronounce</span>
            </button>

            <button
              type="button"
              onClick={() => selectAndPronounceIndex(selectedIndex + 1)}
              className="rounded-lg border border-[#252932] bg-[#161920] p-1.5 text-[#d6d3cb]"
              aria-label="Next Name"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Search & Tap Any of the 99 Names (Auto-Pronounces on Tap) */}
        <div className="relative mt-3">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#9ca3af]" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tap any Name below or filter by number, meaning, or Arabic..."
            className="w-full rounded-lg border border-[#252932] bg-[#0f1115] py-2 pl-8 pr-3 text-xs text-[#f3f0e8] focus:border-[#c8a265] focus:outline-none"
          />
        </div>

        <div className="mt-2 grid max-h-36 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border border-[#252932] bg-[#0f1115] p-2 sm:grid-cols-3">
          {filteredNames.map((item) => {
            const isActive = item.number === currentName.number;
            return (
              <button
                key={item.number}
                type="button"
                onClick={() => selectAndPronounceIndex(item.number - 1)}
                className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 text-left transition ${
                  isActive
                    ? 'border-[#c8a265] bg-[#1f1c16] text-[#f3f0e8]'
                    : 'border-[#252932] bg-[#161920] text-[#d6d3cb] hover:border-[#3d7a68]'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-semibold">
                    {item.number}. {item.transliteration}
                  </div>
                  <div className="truncate text-[9px] text-[#9ca3af]">{item.meaning}</div>
                </div>
                <Volume2 className={`h-3 w-3 shrink-0 ${isActive ? 'text-[#c8a265]' : 'text-[#529984]'}`} />
              </button>
            );
          })}
        </div>

        {/* How to Call Upon Allah With This Name + Authentic Supplication (Dua) */}
        <div className="mt-3 rounded-xl border border-[#252932] bg-[#0f1115]/95 p-3.5 space-y-2.5">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#529984]">
              <BookOpen className="h-3 w-3" /> How to Invoke Allah by {currentName.transliteration}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#d6d3cb]">{currentName.howToUse}</p>
          </div>

          <div className="border-t border-[#252932] pt-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#c8a265]">
              Authentic Supplication (Dua)
            </div>
            <p className="arabic-script mt-1.5 text-lg text-[#f3f0e8]">{currentName.duaArabic}</p>
            <p className="mt-1 text-xs italic text-[#c8a265]">{currentName.duaTranslit}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#a7d7c5]">{currentName.duaMeaning}</p>
          </div>
        </div>
      </div>

      {/* MERGED DHIKR, DUAS & TASBIH SEEDING COUNTER */}
      <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#529984]">
              Merged Dhikr & Tasbih • Good Deeds & Rahmah
            </span>
            <h3 className="font-serif text-base font-bold text-[#f3f0e8]">{growthStage.name}</h3>
          </div>

          <div className="flex items-center gap-2">
            {groveTrees > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#3d7a68]/60 bg-[#1e2c29] px-2.5 py-1 text-xs font-semibold text-[#a7d7c5]">
                <Trees className="h-3.5 w-3.5 text-[#529984]" />
                <span>{groveTrees} {groveTrees === 1 ? 'Tree' : 'Trees'}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#c8a265]/40 bg-[#1f1c16] px-2.5 py-1 text-[11px] font-medium text-[#e5dec9]">
              <Heart className="h-3 w-3 text-[#c8a265]" />
              <span>Qibla {qiblaBearing}°</span>
            </span>
          </div>
        </div>

        <div className="relative mt-3 flex flex-col items-center justify-center overflow-hidden rounded-xl border border-[#252932] bg-gradient-to-b from-[#0f141c] to-[#131b18] pt-3 pb-2">
          {waterSplash && (
            <div className="absolute top-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-[#3d7a68]/30 px-2.5 py-0.5 text-[10px] font-medium text-[#a7d7c5] animate-bounce">
              <Droplets className="h-3 w-3" /> Ya Allah, grant Rahmah
            </div>
          )}

          <svg viewBox="0 0 220 135" className="h-28 w-48">
            <ellipse cx="110" cy="124" rx="75" ry="9" fill="#2a221b" />
            <ellipse cx="110" cy="122" rx="52" ry="5" fill="#3a2e24" />

            {growthStage.level === 1 && <ellipse cx="110" cy="117" rx="6" ry="4" fill="#c8a265" />}

            {growthStage.level >= 2 && (
              <path
                d={
                  growthStage.level === 2
                    ? 'M 110,121 Q 108,106 110,95'
                    : growthStage.level === 3
                    ? 'M 110,121 Q 106,92 110,68'
                    : 'M 110,121 Q 105,82 110,45'
                }
                stroke="#4d8b6f"
                strokeWidth={growthStage.level >= 4 ? '6' : '3.5'}
                strokeLinecap="round"
                fill="none"
              />
            )}

            {growthStage.level >= 2 && (
              <>
                <ellipse cx="98" cy="99" rx="11" ry="5" transform="rotate(-25 98 99)" fill="#529984" />
                <ellipse cx="122" cy="95" rx="11" ry="5" transform="rotate(25 122 95)" fill="#68b39b" />
              </>
            )}

            {growthStage.level >= 3 && (
              <>
                <ellipse cx="92" cy="76" rx="15" ry="7" transform="rotate(-20 92 76)" fill="#3d7a68" />
                <ellipse cx="128" cy="72" rx="15" ry="7" transform="rotate(20 128 72)" fill="#529984" />
                <circle cx="110" cy="62" r="14" fill="#468c76" />
              </>
            )}

            {growthStage.level >= 4 && (
              <>
                <circle cx="88" cy="54" r="19" fill="#3d7a68" />
                <circle cx="132" cy="54" r="19" fill="#3d7a68" />
                <circle cx="110" cy="39" r="22" fill="#529984" />
                <circle cx="94" cy="45" r="3" fill="#f3f0e8" />
                <circle cx="125" cy="43" r="3" fill="#f3f0e8" />
                <circle cx="110" cy="28" r="3" fill="#f3f0e8" />
              </>
            )}

            {growthStage.level >= 5 && (
              <>
                <circle cx="86" cy="58" r="4" fill="#c8a265" />
                <circle cx="134" cy="58" r="4" fill="#c8a265" />
                <circle cx="104" cy="38" r="4" fill="#c8a265" />
                <circle cx="119" cy="46" r="4" fill="#c8a265" />
              </>
            )}
          </svg>

          <div className="w-full px-4">
            <div className="mb-1 flex justify-between text-[10px] text-[#9ca3af]">
              <span>Nurtured with Sincere Remembrance</span>
              <span className="tabular-nums">{cycleCount} / 100 Adhkar</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0f1115]">
              <div
                style={{ width: `${Math.min(100, cycleCount)}%` }}
                className="h-full rounded-full bg-[#529984] transition-all duration-300"
              />
            </div>
          </div>
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {DAILY_ADHKAR.map((item) => {
            const label =
              item.id === 'current-name'
                ? `Ya ${currentName.transliteration.replace(/^(Al-|Ar-|As-|Ash-|At-|Az-|Ad-|An-)/i, '')}`
                : item.translit;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveDhikrId(item.id);
                  setSessionCount(0);
                }}
                className={`whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  activeDhikrId === item.id
                    ? 'border-[#529984] bg-[#1e2c29] text-[#a7d7c5]'
                    : 'border-[#252932] bg-[#0f1115] text-[#9ca3af]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="mt-3 rounded-xl border border-[#252932] bg-[#0f1115] p-3.5 text-center">
          <div className="text-xl font-bold text-[#f3f0e8]">{activeDhikr.arabic}</div>
          <div className="mt-0.5 text-xs font-semibold text-[#c8a265]">{activeDhikr.translit}</div>
          <div className="text-[11px] text-[#9ca3af]">{activeDhikr.meaning}</div>

          <button
            type="button"
            onClick={handleTasbihTap}
            className="mt-3 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-[#529984] bg-[#1e2c29] py-4 text-[#f3f0e8] active:scale-[0.99]"
          >
            <span className="font-serif text-3xl font-bold tabular-nums">
              {sessionCount} <span className="text-base font-normal text-[#9ca3af]">/ {activeDhikr.target}</span>
            </span>
            <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#a7d7c5]">
              <Sprout className="h-4 w-4 text-[#529984]" />
              <span>Recite for Good Deeds & Allah's Mercy</span>
            </span>
          </button>

          <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#9ca3af]">
            <span className="inline-flex items-center gap-1 text-left">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#c8a265]" />
              <span>Purely for the pleasure and Rahmah of Allah SWT</span>
            </span>
            <button
              type="button"
              onClick={() => setSessionCount(0)}
              className="ml-2 inline-flex shrink-0 items-center gap-1 rounded border border-[#252932] bg-[#161920] px-2 py-1 text-[10px] text-[#d6d3cb]"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}