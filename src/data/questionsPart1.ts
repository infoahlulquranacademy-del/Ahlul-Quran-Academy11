import type { QuestionTheme } from '../components/quiz/QuestionIllustration.tsx';

export interface RawQuestion {
  id: string;
  level: number;
  q: string;
  image: QuestionTheme;
  correct: string;
  wrong: [string, string, string];
}

export const QUESTIONS_PART_1: RawQuestion[] = [
  // LEVEL 1 — Arabic Alphabet & Harakat Basics
  { id: 'L01Q01', level: 1, image: 'tajweed', q: 'Which letter is the very first letter of the Arabic alphabet?', correct: 'Alif (ا)', wrong: ['Baa (ب)', 'Jeem (ج)', 'Meem (م)'] },
  { id: 'L01Q02', level: 1, image: 'tajweed', q: 'How many dots does the letter Baa (ب) have and where is it placed?', correct: 'One dot below', wrong: ['Two dots above', 'Three dots above', 'One dot above'] },
  { id: 'L01Q03', level: 1, image: 'tajweed', q: 'Which vowel mark sits as a small diagonal stroke ABOVE a letter making an "a" sound?', correct: 'Fathah', wrong: ['Kasrah', 'Dammah', 'Sukoon'] },
  { id: 'L01Q04', level: 1, image: 'tajweed', q: 'Which vowel mark sits BELOW a letter making an "i" sound?', correct: 'Kasrah', wrong: ['Fathah', 'Dammah', 'Shaddah'] },
  { id: 'L01Q05', level: 1, image: 'tajweed', q: 'What shape does Dammah look like above an Arabic letter?', correct: 'A small loop like Waaw', wrong: ['A straight vertical line', 'Two horizontal dots', 'A small circle'] },
  { id: 'L01Q06', level: 1, image: 'tajweed', q: 'Which letter has three dots placed above it?', correct: 'Thaa (ث)', wrong: ['Taa (ت)', 'Baa (ب)', 'Noon (ن)'] },
  { id: 'L01Q07', level: 1, image: 'tajweed', q: 'What does a Sukoon (ْ) above a letter tell the reader?', correct: 'Stop cleanly on the letter without a vowel', wrong: ['Double the letter', 'Stretch for four counts', 'Pronounce with a heavy echo'] },
  { id: 'L01Q08', level: 1, image: 'tajweed', q: 'Which Arabic letter looks like a cup with TWO dots inside above?', correct: 'Taa (ت)', wrong: ['Baa (ب)', 'Yaa (ي)', 'Fa (ف)'] },
  { id: 'L01Q09', level: 1, image: 'tajweed', q: 'What does Shaddah (ّ) mean when placed over a letter?', correct: 'The letter is stressed and pronounced doubled', wrong: ['The letter is silent', 'The letter ends a Surah', 'The letter is always skipped'] },
  { id: 'L01Q10', level: 1, image: 'tajweed', q: 'Which direction is Arabic written and read?', correct: 'From right to left', wrong: ['From left to right', 'From bottom to top', 'Alternating each line'] },

  // LEVEL 2 — Five Pillars & Basic Beliefs
  { id: 'L02Q01', level: 2, image: 'kaaba', q: 'How many Pillars of Islam are there?', correct: 'Five', wrong: ['Three', 'Six', 'Seven'] },
  { id: 'L02Q02', level: 2, image: 'kaaba', q: 'What is the very first Pillar of Islam?', correct: 'Shahadah (Declaration of Faith)', wrong: ['Zakat (Charity)', 'Sawm (Fasting)', 'Hajj (Pilgrimage)'] },
  { id: 'L02Q03', level: 2, image: 'prayer', q: 'How many obligatory daily prayers (Salah) does a Muslim perform each day?', correct: 'Five', wrong: ['Three', 'Four', 'Seven'] },
  { id: 'L02Q04', level: 2, image: 'lantern', q: 'During which lunar month do Muslims fast from dawn to sunset?', correct: 'Ramadan', wrong: ['Muharram', 'Shawwal', 'Rajab'] },
  { id: 'L02Q05', level: 2, image: 'kaaba', q: 'Toward which direction do Muslims face when praying Salah?', correct: 'The Qiblah (Kaaba in Makkah)', wrong: ['East only', 'Jerusalem', 'The rising sun'] },
  { id: 'L02Q06', level: 2, image: 'stars', q: 'Who is the final Prophet and Messenger of Allah?', correct: 'Prophet Muhammad ﷺ', wrong: ['Prophet Isa (AS)', 'Prophet Musa (AS)', 'Prophet Ibrahim (AS)'] },
  { id: 'L02Q07', level: 2, image: 'quran', q: 'What is the Holy Book revealed to Prophet Muhammad ﷺ?', correct: 'The Noble Quran', wrong: ['The Tawrah', 'The Zabur', 'The Injil'] },
  { id: 'L02Q08', level: 2, image: 'kaaba', q: 'What is the annual obligatory charity given to those in need called?', correct: 'Zakat', wrong: ['Riba', 'Hijrah', 'Tawaf'] },
  { id: 'L02Q09', level: 2, image: 'stars', q: 'How many Articles of Faith (Arkan al-Iman) do Muslims believe in?', correct: 'Six', wrong: ['Four', 'Five', 'Eight'] },
  { id: 'L02Q10', level: 2, image: 'kaaba', q: 'Which Pillar of Islam is the pilgrimage to Makkah once in a lifetime if able?', correct: 'Hajj', wrong: ['Sawm', 'Zakat', 'Shahadah'] },

  // LEVEL 3 — Short Surahs of Juz Amma
  { id: 'L03Q01', level: 3, image: 'quran', q: 'Which Surah is the opening chapter of the entire Quran?', correct: 'Surah Al-Fatihah', wrong: ['Surah Al-Baqarah', 'Surah Al-Ikhlas', 'Surah An-Nas'] },
  { id: 'L03Q02', level: 3, image: 'quran', q: 'Which Surah teaches pure monotheism starting with "Qul Huwa Allahu Ahad"?', correct: 'Surah Al-Ikhlas', wrong: ['Surah Al-Falaq', 'Surah Al-Kawthar', 'Surah Al-Asr'] },
  { id: 'L03Q03', level: 3, image: 'quran', q: 'Which Surah is the very shortest chapter of the Quran with only 3 verses?', correct: 'Surah Al-Kawthar', wrong: ['Surah Al-Fatihah', 'Surah Al-Ikhlas', 'Surah Quraysh'] },
  { id: 'L03Q04', level: 3, image: 'quran', q: 'Which Surah is the very last chapter in the Quran?', correct: 'Surah An-Nas', wrong: ['Surah Al-Falaq', 'Surah Al-Masad', 'Surah An-Nasr'] },
  { id: 'L03Q05', level: 3, image: 'quran', q: 'What is the meaning of "Al-Falaq"?', correct: 'The Daybreak / Dawn', wrong: ['The Night', 'The Star', 'The Mountain'] },
  { id: 'L03Q06', level: 3, image: 'quran', q: 'Which Surah begins with "Inna a‘taynakal-Kawthar"?', correct: 'Surah Al-Kawthar', wrong: ['Surah Al-Ma‘un', 'Surah Al-Fil', 'Surah Al-Qadr'] },
  { id: 'L03Q07', level: 3, image: 'lantern', q: 'Which Surah speaks about the Night of Decree (Laylatul Qadr)?', correct: 'Surah Al-Qadr', wrong: ['Surah Al-Tin', 'Surah Ad-Duha', 'Surah Al-Humazah'] },
  { id: 'L03Q08', level: 3, image: 'desert', q: 'Which Surah mentions the Army of the Elephant?', correct: 'Surah Al-Fil', wrong: ['Surah Quraysh', 'Surah Al-Adiyat', 'Surah Al-Qari‘ah'] },
  { id: 'L03Q09', level: 3, image: 'quran', q: 'How many verses (Ayaat) are in Surah Al-Fatihah?', correct: 'Seven', wrong: ['Five', 'Six', 'Ten'] },
  { id: 'L03Q10', level: 3, image: 'quran', q: 'With which phrase do almost all Surahs begin?', correct: 'Bismillahir-Rahmanir-Rahim', wrong: ['Alhamdulillahi Rabbil-Alamin', 'SubhanAllahi wa bihamdihi', 'Allahu Akbar Kabira'] },

  // LEVEL 4 — Cleanliness (Wudu) & Daily Salah
  { id: 'L04Q01', level: 4, image: 'prayer', q: 'What is the washing before Salah called?', correct: 'Wudu (Ablution)', wrong: ['Sujud', 'Tawaf', 'Qiyam'] },
  { id: 'L04Q02', level: 4, image: 'prayer', q: 'Which prayer is performed before sunrise at dawn?', correct: 'Fajr', wrong: ['Dhuhr', 'Asr', 'Isha'] },
  { id: 'L04Q03', level: 4, image: 'prayer', q: 'Which prayer is performed immediately after sunset?', correct: 'Maghrib', wrong: ['Fajr', 'Dhuhr', 'Asr'] },
  { id: 'L04Q04', level: 4, image: 'prayer', q: 'How many obligatory Rakaat are in the Fajr prayer?', correct: 'Two', wrong: ['Three', 'Four', 'One'] },
  { id: 'L04Q05', level: 4, image: 'prayer', q: 'How many obligatory Rakaat are in the Maghrib prayer?', correct: 'Three', wrong: ['Two', 'Four', 'Five'] },
  { id: 'L04Q06', level: 4, image: 'prayer', q: 'What do we say while bowing (Ruku) in prayer?', correct: 'Subhana Rabbiyal-Adheem', wrong: ['Subhana Rabbiyal-A‘la', 'Allahu Akbar', 'Assalamu Alaikum'] },
  { id: 'L04Q07', level: 4, image: 'prayer', q: 'What do we say while in prostration (Sujud)?', correct: 'Subhana Rabbiyal-A‘la', wrong: ['Subhana Rabbiyal-Adheem', 'Sami‘Allahu liman hamidah', 'Ameen'] },
  { id: 'L04Q08', level: 4, image: 'masjid', q: 'What is the public call to prayer announced from a Masjid called?', correct: 'Adhan', wrong: ['Khutbah', 'Qunut', 'Tashahhud'] },
  { id: 'L04Q09', level: 4, image: 'prayer', q: 'Which action concludes every Salah by turning the head right and left?', correct: 'Taslim (Assalamu Alaikum wa Rahmatullah)', wrong: ['Takbiratul Ihram', 'Ruku', 'Iftitah'] },
  { id: 'L04Q10', level: 4, image: 'prayer', q: 'How many times do we wash our hands, mouth, nose, and arms typically in Sunnah Wudu?', correct: 'Three times each', wrong: ['Seven times each', 'Five times each', 'Ten times each'] },

  // LEVEL 5 — Daily Duas & Islamic Manners
  { id: 'L05Q01', level: 5, image: 'prayer', q: 'What should a Muslim say before starting to eat or drink?', correct: 'Bismillah', wrong: ['Alhamdulillah', 'Astaghfirullah', 'Inna lillah'] },
  { id: 'L05Q02', level: 5, image: 'prayer', q: 'What do we say after finishing a meal to thank Allah?', correct: 'Alhamdulillah', wrong: ['SubhanAllah', 'YarhamukAllah', 'Bismillah'] },
  { id: 'L05Q03', level: 5, image: 'prayer', q: 'Which hand did Prophet Muhammad ﷺ teach us to eat and drink with?', correct: 'The right hand', wrong: ['The left hand', 'Either hand behind the back', 'No preference'] },
  { id: 'L05Q04', level: 5, image: 'prayer', q: 'What does "Assalamu Alaikum" mean?', correct: 'Peace be upon you', wrong: ['Good morning', 'Thank you very much', 'See you soon'] },
  { id: 'L05Q05', level: 5, image: 'masjid', q: 'Which foot do we step into the Masjid with first?', correct: 'The right foot', wrong: ['The left foot', 'Both together', 'Either backwards'] },
  { id: 'L05Q06', level: 5, image: 'prayer', q: 'What dua asks Allah for more knowledge: "Rabbi ____ ‘ilma"?', correct: 'zidni (increase me)', wrong: ['irhamni', 'ghfirli', 'barikli'] },
  { id: 'L05Q07', level: 5, image: 'prayer', q: 'When someone sneezes and says "Alhamdulillah", how do we reply?', correct: 'YarhamukAllah', wrong: ['MashAllah', 'JazakAllahu Khayran', 'InshAllah'] },
  { id: 'L05Q08', level: 5, image: 'prayer', q: 'Which phrase means "If Allah wills" when speaking about future plans?', correct: 'In sha Allah', wrong: ['MashaAllah', 'Alhamdulillah', 'Astaghfirullah'] },
  { id: 'L05Q09', level: 5, image: 'prayer', q: 'What do we say when thanking someone warmly in Islam?', correct: 'JazakAllahu Khayran', wrong: ['SubhanAllah', 'Bismillah', 'Allahu Akbar'] },
  { id: 'L05Q10', level: 5, image: 'stars', q: 'Which phrase do we say when admiring something wonderful that Allah blessed someone with?', correct: 'MashaAllah', wrong: ['Inna lillah', 'Astaghfirullah', 'A‘udhu billah'] },

  // LEVEL 6 — Names of Allah & Angels
  { id: 'L06Q01', level: 6, image: 'stars', q: 'How many Beautiful Names of Allah (Asma ul-Husna) are famously mentioned in Hadith?', correct: '99', wrong: ['50', '77', '120'] },
  { id: 'L06Q02', level: 6, image: 'stars', q: 'What does Allah’s name "Ar-Rahman" mean?', correct: 'The Most Merciful (to all creation)', wrong: ['The Strict Judge', 'The Hidden One', 'The Destroyer'] },
  { id: 'L06Q03', level: 6, image: 'stars', q: 'What does Allah’s name "Al-Khaliq" mean?', correct: 'The Creator', wrong: ['The Provider', 'The Forgiver', 'The Listener'] },
  { id: 'L06Q04', level: 6, image: 'stars', q: 'What does Allah’s name "Ar-Razzaq" mean?', correct: 'The Sustainer / Provider', wrong: ['The King', 'The Light', 'The Protector'] },
  { id: 'L06Q05', level: 6, image: 'quran', q: 'Which Angel brought the revelation of the Quran to Prophet Muhammad ﷺ?', correct: 'Angel Jibreel (AS)', wrong: ['Angel Mikaeel (AS)', 'Angel Israfeel (AS)', 'Angel Malik (AS)'] },
  { id: 'L06Q06', level: 6, image: 'stars', q: 'From what were the Angels created?', correct: 'Light (Noor)', wrong: ['Clay', 'Smokeless fire', 'Water'] },
  { id: 'L06Q07', level: 6, image: 'stars', q: 'Which Angel is entrusted with rain and sustenance for creation?', correct: 'Angel Mikaeel (AS)', wrong: ['Angel Israfeel (AS)', 'Angel Ridwan (AS)', 'Angel Munkar (AS)'] },
  { id: 'L06Q08', level: 6, image: 'stars', q: 'Which Angel will blow the Trumpet (Sur) to signal the Day of Judgment?', correct: 'Angel Israfeel (AS)', wrong: ['Angel Jibreel (AS)', 'Angel Mikaeel (AS)', 'Angel Kiram (AS)'] },
  { id: 'L06Q09', level: 6, image: 'stars', q: 'What do the noble recording angels Kiraman Katibin write down?', correct: 'Our good and bad deeds', wrong: ['The rainfall levels', 'The orbit of stars', 'The names of trees'] },
  { id: 'L06Q10', level: 6, image: 'stars', q: 'What does Allah’s name "As-Sami‘" mean?', correct: 'The All-Hearing', wrong: ['The All-Seeing', 'The Eternal', 'The First'] },

  // LEVEL 7 — Early Prophets (Adam, Nuh, Ibrahim)
  { id: 'L07Q01', level: 7, image: 'desert', q: 'Who was the very first human being and first Prophet created by Allah?', correct: 'Prophet Adam (AS)', wrong: ['Prophet Nuh (AS)', 'Prophet Ibrahim (AS)', 'Prophet Idris (AS)'] },
  { id: 'L07Q02', level: 7, image: 'desert', q: 'Who built a giant Ark (ship) by Allah’s command before the great flood?', correct: 'Prophet Nuh (AS)', wrong: ['Prophet Hud (AS)', 'Prophet Salih (AS)', 'Prophet Musa (AS)'] },
  { id: 'L07Q03', level: 7, image: 'kaaba', q: 'Which Prophet rebuilt the Kaaba in Makkah alongside his son Ismail (AS)?', correct: 'Prophet Ibrahim (AS)', wrong: ['Prophet Sulayman (AS)', 'Prophet Dawud (AS)', 'Prophet Yunus (AS)'] },
  { id: 'L07Q04', level: 7, image: 'desert', q: 'What miracle happened when Prophet Ibrahim (AS) was thrown into the blazing fire?', correct: 'Allah made the fire cool and safe for him', wrong: ['An earthquake put it out', 'A river washed him away', 'Rain turned it into gold'] },
  { id: 'L07Q05', level: 7, image: 'kaaba', q: 'Which sacred well sprang forth in Makkah near Hajar and baby Ismail (AS)?', correct: 'Zamzam', wrong: ['Kawthar', 'Tasnim', 'Salsabil'] },
  { id: 'L07Q06', level: 7, image: 'desert', q: 'Which Prophet was swallowed by a great fish and praised Allah from its belly?', correct: 'Prophet Yunus (AS)', wrong: ['Prophet Ayub (AS)', 'Prophet Lut (AS)', 'Prophet Zakariya (AS)'] },
  { id: 'L07Q07', level: 7, image: 'desert', q: 'Which Prophet is famous in the Quran for extreme patience during years of illness?', correct: 'Prophet Ayub (AS)', wrong: ['Prophet Shu‘ayb (AS)', 'Prophet Yahya (AS)', 'Prophet Ilyas (AS)'] },
  { id: 'L07Q08', level: 7, image: 'desert', q: 'What title did Allah give Prophet Ibrahim (AS) meaning "Close Friend of Allah"?', correct: 'Khalilullah', wrong: ['Kalimullah', 'Ruhullah', 'Habibullah'] },
  { id: 'L07Q09', level: 7, image: 'desert', q: 'For how many years did Prophet Nuh (AS) call his people to Allah?', correct: '950 years', wrong: ['120 years', '400 years', '70 years'] },
  { id: 'L07Q10', level: 7, image: 'desert', q: 'To which tribe was Prophet Salih (AS) sent with the miracle of the she-camel?', correct: 'Thamud', wrong: ['‘Ad', 'Madyan', 'Quraysh'] },

  // LEVEL 8 — Prophet Muhammad ﷺ Early Life
  { id: 'L08Q01', level: 8, image: 'kaaba', q: 'In which city was Prophet Muhammad ﷺ born?', correct: 'Makkah', wrong: ['Madinah', 'Taif', 'Jerusalem'] },
  { id: 'L08Q02', level: 8, image: 'desert', q: 'What was the name of Prophet Muhammad’s ﷺ mother?', correct: 'Aminah bint Wahb', wrong: ['Khadijah', 'Halimah', 'Fatimah'] },
  { id: 'L08Q03', level: 8, image: 'desert', q: 'What was the name of Prophet Muhammad’s ﷺ father, who passed away before his birth?', correct: 'Abdullah', wrong: ['Abu Talib', 'Abdul Muttalib', 'Hamzah'] },
  { id: 'L08Q04', level: 8, image: 'kaaba', q: 'What two noble titles did the people of Makkah give Prophet Muhammad ﷺ for his honesty?', correct: 'As-Sadiq and Al-Amin', wrong: ['Al-Faruq and As-Siddiq', 'Dhun-Nurayn', 'Sayfullah'] },
  { id: 'L08Q05', level: 8, image: 'desert', q: 'In which cave outside Makkah did Prophet Muhammad ﷺ receive the first Quran revelation?', correct: 'Cave of Hira', wrong: ['Cave of Thawr', 'Cave of Uhud', 'Cave of Badr'] },
  { id: 'L08Q06', level: 8, image: 'quran', q: 'What was the very first word revealed to Prophet Muhammad ﷺ?', correct: 'Iqra (Read)', wrong: ['Qul (Say)', 'Salli (Pray)', 'Sabbih (Glorify)'] },
  { id: 'L08Q07', level: 8, image: 'stars', q: 'How old was Prophet Muhammad ﷺ when revelation began?', correct: '40 years old', wrong: ['25 years old', '33 years old', '50 years old'] },
  { id: 'L08Q08', level: 8, image: 'masjid', q: 'Who was the very first person to believe in Prophet Muhammad’s ﷺ message?', correct: 'Khadijah (RA)', wrong: ['Umar ibn al-Khattab (RA)', 'Bilal (RA)', 'Khalid ibn al-Walid (RA)'] },
  { id: 'L08Q09', level: 8, image: 'desert', q: 'Which foster mother cared for Prophet Muhammad ﷺ in the desert of Banu Sa‘d?', correct: 'Halimah as-Sa‘diyyah', wrong: ['Barakah (Umm Ayman)', 'Asma bint Abi Bakr', 'Safiyyah'] },
  { id: 'L08Q10', level: 8, image: 'kaaba', q: 'Who was the Prophet’s ﷺ uncle who protected and raised him after his grandfather passed away?', correct: 'Abu Talib', wrong: ['Abu Lahab', 'Al-Abbas', 'Abu Jahl'] },

  // LEVEL 9 — Ramadan, Fasting & Eid
  { id: 'L09Q01', level: 9, image: 'lantern', q: 'What is the pre-dawn meal eaten before beginning a fast called?', correct: 'Suhoor', wrong: ['Iftar', 'Walimah', 'Aqiqah'] },
  { id: 'L09Q02', level: 9, image: 'lantern', q: 'What is the meal used to break the fast at Maghrib called?', correct: 'Iftar', wrong: ['Suhoor', 'Zakat', 'Fidyah'] },
  { id: 'L09Q03', level: 9, image: 'lantern', q: 'With what fruit is it Sunnah to break one’s fast first if available?', correct: 'Dates', wrong: ['Figs', 'Apples', 'Pomegranates'] },
  { id: 'L09Q04', level: 9, image: 'lantern', q: 'What special night prayer is prayed in congregation during the nights of Ramadan?', correct: 'Tarawih', wrong: ['Istikhara', 'Janazah', 'Kusuf'] },
  { id: 'L09Q05', level: 9, image: 'lantern', q: 'In which part of Ramadan do Muslims especially seek Laylatul Qadr?', correct: 'The last ten odd nights', wrong: ['The first three days', 'Midday of the 15th', 'Only the final afternoon'] },
  { id: 'L09Q06', level: 9, image: 'lantern', q: 'According to Surah Al-Qadr, Laylatul Qadr is better than how many months?', correct: 'A thousand months', wrong: ['Twelve months', 'One hundred months', 'Fifty months'] },
  { id: 'L09Q07', level: 9, image: 'masjid', q: 'Which festival celebrates the completion of fasting in Ramadan on 1st Shawwal?', correct: 'Eid al-Fitr', wrong: ['Eid al-Adha', 'Ashura', 'Mawlid'] },
  { id: 'L09Q08', level: 9, image: 'kaaba', q: 'What special charity is paid before Eid al-Fitr prayer so everyone can celebrate joyfully?', correct: 'Zakat al-Fitr', wrong: ['Jizyah', 'Ushr', 'Waqf'] },
  { id: 'L09Q09', level: 9, image: 'kaaba', q: 'Which Eid falls on the 10th of Dhul-Hijjah during Hajj?', correct: 'Eid al-Adha', wrong: ['Eid al-Fitr', 'Laylatul Bara’ah', 'Hijri New Year'] },
  { id: 'L09Q10', level: 9, image: 'lantern', q: 'What special worship involves staying inside a Masjid for devotion during the last ten days of Ramadan?', correct: 'I‘tikaf', wrong: ['Umrah', 'Sa‘y', 'Istisqa'] },

  // LEVEL 10 — Parents, Kindness & Character
  { id: 'L10Q01', level: 10, image: 'quran', q: 'In Surah Al-Isra (17:23), what word are children forbidden from even saying to their parents in annoyance?', correct: '"Uff" (any word of disrespect)', wrong: ['"Salam"', '"Na‘am"', '"Afwan"'] },
  { id: 'L10Q02', level: 10, image: 'prayer', q: 'Who did Prophet Muhammad ﷺ say is most deserving of your good companionship three times before naming the father?', correct: 'Your mother', wrong: ['Your neighbor', 'Your friend', 'Your merchant'] },
  { id: 'L10Q03', level: 10, image: 'stars', q: 'What did Prophet Muhammad ﷺ say about smiling at your brother or sister?', correct: 'It is charity (Sadaqah)', wrong: ['It breaks Wudu', 'It is only for elders', 'It should be avoided in public'] },
  { id: 'L10Q04', level: 10, image: 'stars', q: 'What is the opposite of pride and arrogance that Islam teaches every believer to have?', correct: 'Humility (Tawadu‘)', wrong: ['Boasting', 'Anger', 'Greed'] },
  { id: 'L10Q05', level: 10, image: 'quran', q: 'Which companion’s narration reminds us: "The best among you are those who learn the Quran and teach it"?', correct: 'Uthman ibn Affan (RA)', wrong: ['Abu Sufyan (RA)', 'Musaylimah', 'Wahshi'] },
  { id: 'L10Q06', level: 10, image: 'prayer', q: 'How does the Prophet ﷺ advise us to treat neighbors regardless of their background?', correct: 'With kindness, generosity, and never harming them', wrong: ['Ignore them completely', 'Only greet them once a year', 'Compete loudly with them'] },
  { id: 'L10Q07', level: 10, image: 'stars', q: 'Even removing a harmful object from a pathway is considered what in Islam?', correct: 'A branch of faith and charity', wrong: ['Someone else’s duty', 'Wasted effort', 'Forbidden on Fridays'] },
  { id: 'L10Q08', level: 10, image: 'prayer', q: 'What does Prophet Muhammad ﷺ teach when someone feels angry?', correct: 'Say A‘udhu billah, sit or lie down, and stay calm', wrong: ['Shout louder', 'Break nearby objects', 'Hold a grudge forever'] },
  { id: 'L10Q09', level: 10, image: 'quran', q: 'Which Quranic Surah urges honesty and warns against cheating in weights and measures?', correct: 'Surah Al-Mutaffifin', wrong: ['Surah Al-Inshiqaq', 'Surah Al-Buruj', 'Surah At-Tariq'] },
  { id: 'L10Q10', level: 10, image: 'stars', q: 'What ongoing charity continues to reward a person even after they pass away?', correct: 'Sadaqah Jariyah', wrong: ['Temporary loan', 'Hidden debt', 'Secret boast'] },

  // LEVEL 11 — Al-Fatihah & Al-Ikhlas Meanings
  { id: 'L11Q01', level: 11, image: 'quran', q: 'What does the name "Al-Fatihah" mean?', correct: 'The Opening', wrong: ['The Victory', 'The Light', 'The Covenant'] },
  { id: 'L11Q02', level: 11, image: 'quran', q: 'Which title did the Prophet ﷺ give Surah Al-Fatihah because it is the greatest chapter?', correct: 'Umm al-Quran (Mother of the Quran)', wrong: ['Qalb al-Quran', 'Arus al-Quran', 'Nisf al-Quran'] },
  { id: 'L11Q03', level: 11, image: 'quran', q: 'In Surah Al-Fatihah, what does "Maliki Yawmid-Din" mean?', correct: 'Sovereign / Master of the Day of Judgment', wrong: ['Creator of the Mountains', 'Guide of the Travelers', 'Lord of the Stars'] },
  { id: 'L11Q04', level: 11, image: 'quran', q: 'What are Muslims asking Allah for when reciting "Ihdinas-Siratal-Mustaqim"?', correct: 'Guide us to the Straight Path', wrong: ['Grant us wealth today', 'Give us long journeys', 'Keep rain away'] },
  { id: 'L11Q05', level: 11, image: 'quran', q: 'How much reward is reciting Surah Al-Ikhlas once compared to in authentic Hadith?', correct: 'One-third of the Quran', wrong: ['One-tenth of the Quran', 'Half of a Juz', 'Two verses only'] },
  { id: 'L11Q06', level: 11, image: 'quran', q: 'In Surah Al-Ikhlas, what does "Allahu-s-Samad" mean?', correct: 'Allah, the Eternal Refuge whom all creation depends on', wrong: ['Allah who travels at night', 'Allah who rests after creation', 'Allah of the oceans only'] },
  { id: 'L11Q07', level: 11, image: 'quran', q: 'What does "Iyyaka na‘budu wa iyyaka nasta‘in" declare?', correct: 'You alone we worship, and You alone we ask for help', wrong: ['We seek guidance from angels', 'We rely upon our wealth', 'We pray only on Fridays'] },
  { id: 'L11Q08', level: 11, image: 'quran', q: 'What are Surahs Al-Falaq and An-Nas called together?', correct: 'Al-Mu‘awwidhatayn (The Two Chapters of Seeking Refuge)', wrong: ['Al-Zahrawayn', 'Al-Mufassal', 'Al-Hawamim'] },
  { id: 'L11Q09', level: 11, image: 'quran', q: 'In Surah Al-Fatihah, what is meant by "Alhamdulillahi Rabbil-Alamin"?', correct: 'All praise is due to Allah, Lord of all worlds', wrong: ['Glory to the heavens alone', 'Peace upon Makkah alone', 'Blessings for kings'] },
  { id: 'L11Q10', level: 11, image: 'quran', q: 'How many times a day does a Muslim recite Surah Al-Fatihah in the 17 obligatory Rakaat?', correct: 'At least 17 times', wrong: ['3 times', '5 times', '10 times'] },

  // LEVEL 12 — Prophets Yusuf, Musa & Dawud
  { id: 'L12Q01', level: 12, image: 'desert', q: 'Which Prophet saw eleven stars, the sun, and the moon prostrating in a dream?', correct: 'Prophet Yusuf (AS)', wrong: ['Prophet Sulayman (AS)', 'Prophet Yahya (AS)', 'Prophet Isa (AS)'] },
  { id: 'L12Q02', level: 12, image: 'desert', q: 'Where did Prophet Yusuf’s (AS) brothers leave him when he was a young boy?', correct: 'Inside a deep well', wrong: ['On a snowy mountain', 'At a harbor market', 'Inside a royal palace'] },
  { id: 'L12Q03', level: 12, image: 'desert', q: 'Which Prophet’s mother placed him in a basket upon the river Nile to protect him from Fir‘awn?', correct: 'Prophet Musa (AS)', wrong: ['Prophet Harun (AS)', 'Prophet Dawud (AS)', 'Prophet Ilyas (AS)'] },
  { id: 'L12Q04', level: 12, image: 'desert', q: 'What turned into a great serpent when Prophet Musa (AS) threw it down by Allah’s command?', correct: 'His wooden staff', wrong: ['A silver ring', 'A stone tablet', 'A woven cloak'] },
  { id: 'L12Q05', level: 12, image: 'desert', q: 'Which brother was appointed by Allah to assist Prophet Musa (AS) in speaking to Fir‘awn?', correct: 'Prophet Harun (AS)', wrong: ['Prophet Yusha (AS)', 'Prophet Dawud (AS)', 'Prophet Ismail (AS)'] },
  { id: 'L12Q06', level: 12, image: 'quran', q: 'Which revealed Scripture was given to Prophet Dawud (AS)?', correct: 'The Zabur (Psalms)', wrong: ['The Tawrah', 'The Injil', 'The Scrolls of Ibrahim'] },
  { id: 'L12Q07', level: 12, image: 'desert', q: 'What special miracle did Allah grant Prophet Dawud (AS) with his hands and voice?', correct: 'Iron softened for him and mountains echoed his praise', wrong: ['He breathed underwater for months', 'Fire came from his eyes', 'He built ships of cloud'] },
  { id: 'L12Q08', level: 12, image: 'desert', q: 'Which Prophet understood the speech of birds and commanded the wind?', correct: 'Prophet Sulayman (AS)', wrong: ['Prophet Nuh (AS)', 'Prophet Lut (AS)', 'Prophet Hud (AS)'] },
  { id: 'L12Q09', level: 12, image: 'quran', q: 'Which Surah tells the entire life story of Prophet Yusuf (AS) in one continuous narrative?', correct: 'Surah Yusuf (Surah 12)', wrong: ['Surah Maryam', 'Surah Ta-Ha', 'Surah Al-Qasas'] },
  { id: 'L12Q10', level: 12, image: 'desert', q: 'How did Prophet Musa (AS) and Bani Isra’il escape Fir‘awn’s pursuing army?', correct: 'Allah parted the sea into dry paths for them', wrong: ['They flew across on eagles', 'They dug a tunnel under sand', 'A blizzard hid them'] },

  // LEVEL 13 — Stories of the Quran
  { id: 'L13Q01', level: 13, image: 'desert', q: 'In Surah Al-Kahf, for how many solar years did the Companions of the Cave sleep?', correct: '300 years (309 lunar years)', wrong: ['40 years', '100 years', '700 years'] },
  { id: 'L13Q02', level: 13, image: 'desert', q: 'Which animal lay faithfully at the entrance of the Cave with the young believers?', correct: 'A dog', wrong: ['A horse', 'A falcon', 'A camel'] },
  { id: 'L13Q03', level: 13, image: 'desert', q: 'Who was the righteous ruler in Surah Al-Kahf who built an iron barrier against Ya’juj and Ma’juj?', correct: 'Dhul-Qarnayn', wrong: ['Qarun', 'Jalut', 'Namrud'] },
  { id: 'L13Q04', level: 13, image: 'desert', q: 'In Surah An-Naml, which small creature warned its colony before Prophet Sulayman’s army arrived?', correct: 'An ant', wrong: ['A spider', 'A bee', 'A locust'] },
  { id: 'L13Q05', level: 13, image: 'desert', q: 'Which bird brought news of the Queen of Saba (Sheba) to Prophet Sulayman (AS)?', correct: 'The Hoopoe (Hudhud)', wrong: ['An eagle', 'A crow', 'A sparrow'] },
  { id: 'L13Q06', level: 13, image: 'kaaba', q: 'Which ruler marched elephants toward Makkah to destroy the Kaaba in the year the Prophet ﷺ was born?', correct: 'Abrahah', wrong: ['Kisra', 'Qaysar', 'Fir‘awn'] },
  { id: 'L13Q07', level: 13, image: 'desert', q: 'How did Allah protect the Kaaba from Abrahah’s army?', correct: 'Flocks of birds (Ababil) dropped baked clay stones upon them', wrong: ['Roman ships stopped them', 'A flood washed Makkah away', 'A wall of fire surrounded the city'] },
  { id: 'L13Q08', level: 13, image: 'quran', q: 'Which Surah is recommended to read every Friday because it lights up faith between two Fridays?', correct: 'Surah Al-Kahf', wrong: ['Surah Al-Mulk', 'Surah Al-Waqiah', 'Surah Al-Jinn'] },
  { id: 'L13Q09', level: 13, image: 'stars', q: 'Who was the wise father in Surah 31 whose heartfelt advice to his son is preserved in the Quran?', correct: 'Luqman the Wise', wrong: ['Talut', 'Khidr', 'Imran'] },
  { id: 'L13Q10', level: 13, image: 'desert', q: 'Who accompanied Prophet Musa (AS) in Surah Al-Kahf to teach him hidden wisdom behind events?', correct: 'Al-Khidr', wrong: ['Yusha ibn Nun', 'Harun', 'Shu‘ayb'] },

  // LEVEL 14 — Hijrah & Madinah
  { id: 'L14Q01', level: 14, image: 'masjid', q: 'What is the migration of Prophet Muhammad ﷺ and Muslims from Makkah to Madinah called?', correct: 'The Hijrah', wrong: ['The Mi‘raj', 'The Fath', 'The Bay‘ah'] },
  { id: 'L14Q02', level: 14, image: 'masjid', q: 'Who accompanied Prophet Muhammad ﷺ on the Hijrah journey to Madinah?', correct: 'Abu Bakr as-Siddiq (RA)', wrong: ['Umar ibn al-Khattab (RA)', 'Uthman ibn Affan (RA)', 'Hamzah (RA)'] },
  { id: 'L14Q03', level: 14, image: 'desert', q: 'In which cave did the Prophet ﷺ and Abu Bakr (RA) shelter during the Hijrah?', correct: 'Cave of Thawr', wrong: ['Cave of Hira', 'Cave of Uhud', 'Cave of Tabuk'] },
  { id: 'L14Q04', level: 14, image: 'masjid', q: 'Who slept in Prophet Muhammad’s ﷺ bed on the night of Hijrah to return Makkans’ trusts safely?', correct: 'Ali ibn Abi Talib (RA)', wrong: ['Bilal ibn Rabah (RA)', 'Zayd ibn Harithah (RA)', 'Talhah (RA)'] },
  { id: 'L14Q05', level: 14, image: 'masjid', q: 'What was the very first Masjid built by Prophet Muhammad ﷺ upon arriving near Madinah?', correct: 'Masjid Quba', wrong: ['Masjid al-Aqsa', 'Masjid al-Haram', 'Masjid Qiblatayn'] },
  { id: 'L14Q06', level: 14, image: 'masjid', q: 'What were the believers of Madinah who warmly welcomed the migrants from Makkah called?', correct: 'Al-Ansar (The Helpers)', wrong: ['Al-Muhajirun', 'Al-Tabi‘un', 'Al-Hawariyyun'] },
  { id: 'L14Q07', level: 14, image: 'masjid', q: 'What were the Muslims who migrated from Makkah to Madinah called?', correct: 'Al-Muhajirun', wrong: ['Al-Ansar', 'Al-Muqimun', 'Al-Khulafa'] },
  { id: 'L14Q08', level: 14, image: 'masjid', q: 'Who was the very first Mu’adhin (caller to prayer) appointed in Madinah?', correct: 'Bilal ibn Rabah (RA)', wrong: ['Salman al-Farsi (RA)', 'Abu Hurayrah (RA)', 'Mu‘adh ibn Jabal (RA)'] },
  { id: 'L14Q09', level: 14, image: 'masjid', q: 'What earlier name did the city of Madinah have before the Prophet’s ﷺ arrival?', correct: 'Yathrib', wrong: ['Taif', 'Khaybar', 'Jeddah'] },
  { id: 'L14Q10', level: 14, image: 'masjid', q: 'Whose camel stopped at the blessed site where Masjid an-Nabawi was built?', correct: 'Al-Qaswa (the Prophet’s ﷺ camel)', wrong: ['Al-Buraq', 'Al-Duldul', 'Al-Abjar'] },

  // LEVEL 15 — Tajweed Essentials
  { id: 'L15Q01', level: 15, image: 'tajweed', q: 'What does the Arabic word "Tajweed" literally mean?', correct: 'To improve, make better, and excel', wrong: ['To recite rapidly', 'To memorize silently', 'To translate'] },
  { id: 'L15Q02', level: 15, image: 'tajweed', q: 'What is "Makhraj" in Quran recitation?', correct: 'The articulation point where a letter’s sound originates', wrong: ['The title of a Surah', 'The number of pages', 'A long pause mark'] },
  { id: 'L15Q03', level: 15, image: 'tajweed', q: 'Which five Arabic letters have the bouncing echo quality called Qalqalah when silent?', correct: 'Qaf, Ta, Ba, Jeem, Dal (ق ط ب ج د)', wrong: ['Alif, Waw, Ya, Noon, Meem', 'Saad, Daad, Sheen, Seen, Zay', 'Haa, Khaa, Ain, Ghayn, Faa'] },
  { id: 'L15Q04', level: 15, image: 'tajweed', q: 'From which part of the nose does the sound of Ghunnah resonate?', correct: 'The nasal passage (Al-Khayshum)', wrong: ['The upper chest', 'The bottom of the throat', 'The side molars'] },
  { id: 'L15Q05', level: 15, image: 'tajweed', q: 'How many counts (Harakat) is a natural vowel elongation (Madd Tabi‘i / Asli) held?', correct: '2 counts', wrong: ['1 count', '4 counts', '6 counts'] },
  { id: 'L15Q06', level: 15, image: 'tajweed', q: 'Which three letters are the letters of natural Madd (lengthening)?', correct: 'Alif (preceded by Fathah), Waw (by Dammah), Ya (by Kasrah)', wrong: ['Ba, Ta, Tha', 'Qaf, Kaf, Lam', 'Ha, Kha, Ayn'] },
  { id: 'L15Q07', level: 15, image: 'tajweed', q: 'When Noon or Meem carries a Shaddah (نّ / مّ), how long must Ghunnah be held?', correct: '2 full counts with clear nasalization', wrong: ['Zero counts', 'Six counts always', 'Half a count'] },
  { id: 'L15Q08', level: 15, image: 'tajweed', q: 'How many heavy letters (Huruf al-Tafkhim) are always pronounced full-mouth (خص ضغط قظ)?', correct: 'Seven heavy letters', wrong: ['Three heavy letters', 'Twelve heavy letters', 'Two heavy letters'] },
  { id: 'L15Q09', level: 15, image: 'tajweed', q: 'What is "Waqf" during Quran recitation?', correct: 'Pausing/stopping cleanly at the end of a verse or valid place', wrong: ['Reading two verses in one breath only', 'Changing a vowel to a Fathah', 'Repeating every word twice'] },
  { id: 'L15Q10', level: 15, image: 'tajweed', q: 'Which six letters originate from the throat (Huruf al-Halq)?', correct: 'Hamzah, Haa, Ain, Haa, Ghayn, Khaa (ء ه ع ح غ خ)', wrong: ['Ba, Ta, Tha, Jeem, Dal, Dhal', 'Meem, Noon, Waw, Ya, Lam, Ra', 'Qaf, Kaf, Seen, Sheen, Saad, Daad'] },
];
