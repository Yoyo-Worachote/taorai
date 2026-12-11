/** Built-in fallback questions. Server-only: never import this from the client, or answers would ship in the bundle. */
import { randomInt } from 'node:crypto';
import { CATEGORIES, DIFFICULTIES, type Category, type CategoryChoice, type Difficulty, type DifficultyChoice, type Lang, type RoundQuestion } from '../shared/types.ts';

type Pair = [en: string, th: string];
export interface BankEntry { id: string; category: Category; difficulty: Difficulty; answer: number; unit: Pair; text: Pair; why: Pair; source: string }

const YEAR: Pair = ['year (CE)', 'ค.ศ.'];
const N = (en: string, th: string): Pair => [en, th];
type Row = [answer: number, unit: Pair, textEn: string, textTh: string, whyEn: string, whyTh: string, source: string];

// Two questions per difficulty, in the order easy, normal, hard, expert.
const DATA: Record<Category, Row[]> = {
  general: [
    [88, N('keys', 'คีย์'), 'How many keys does a standard full-size piano have?', 'เปียโนมาตรฐานขนาดเต็มมีทั้งหมดกี่คีย์?', '52 white keys and 36 black keys.', 'คีย์ขาว 52 คีย์ และคีย์ดำ 36 คีย์', 'Encyclopaedia Britannica'],
    [168, N('hours', 'ชั่วโมง'), 'How many hours are there in one week?', 'หนึ่งสัปดาห์มีกี่ชั่วโมง?', '7 days × 24 hours.', '7 วัน × 24 ชั่วโมง', 'Arithmetic'],
    [21, N('dots', 'จุด'), 'How many dots are there in total on a standard six-sided die?', 'ลูกเต๋ามาตรฐาน 6 หน้า มีจุดรวมกันทั้งหมดกี่จุด?', '1+2+3+4+5+6.', '1+2+3+4+5+6', 'Arithmetic'],
    [86400, N('seconds', 'วินาที'), 'How many seconds are there in a 24-hour day?', 'หนึ่งวัน (24 ชั่วโมง) มีกี่วินาที?', '24 × 60 × 60.', '24 × 60 × 60', 'Arithmetic'],
    [204, N('squares', 'รูป'), 'Counting squares of every size (1×1 up to 8×8), how many squares are on a chessboard?', 'ถ้านับสี่เหลี่ยมจัตุรัสทุกขนาด (1×1 ถึง 8×8) บนกระดานหมากรุกสากลจะมีทั้งหมดกี่รูป?', 'The sum of 1² to 8².', 'ผลรวมของ 1² ถึง 8²', 'Arithmetic'],
    [500500, N('', ''), 'What is the sum of all whole numbers from 1 to 1,000?', 'ผลบวกของจำนวนเต็มตั้งแต่ 1 ถึง 1,000 เท่ากับเท่าไหร่?', '1,000 × 1,001 ÷ 2.', '1,000 × 1,001 ÷ 2', 'Arithmetic'],
    [36524, N('days', 'วัน'), 'How many days are in the 21st century (1 January 2001 to 31 December 2100)?', 'ศตวรรษที่ 21 (1 ม.ค. ค.ศ. 2001 ถึง 31 ธ.ค. ค.ศ. 2100) มีทั้งหมดกี่วัน?', '36,500 days plus 24 leap days; 2100 is not a leap year.', '36,500 วัน บวกวันอธิกสุรทิน 24 วัน (ปี 2100 ไม่ใช่ปีอธิกสุรทิน)', 'Gregorian calendar'],
    [400, N('positions', 'รูปแบบ'), 'In chess, how many different positions are possible after White and Black have each made one move?', 'ในหมากรุกสากล หลังจากฝ่ายขาวและฝ่ายดำเดินคนละหนึ่งครั้ง จะมีตำแหน่งที่เป็นไปได้กี่แบบ?', 'Each side has 20 possible first moves.', 'แต่ละฝ่ายมีตาเดินแรกที่เป็นไปได้ 20 แบบ', 'Arithmetic'],
  ],
  history: [
    [1969, YEAR, 'In which year did humans first land on the Moon?', 'มนุษย์ลงเหยียบดวงจันทร์ครั้งแรกใน ค.ศ. ใด?', 'Apollo 11 landed in July 1969.', 'ยานอะพอลโล 11 ลงจอดในเดือนกรกฎาคม ค.ศ. 1969 (พ.ศ. 2512)', 'NASA'],
    [1945, YEAR, 'In which year did World War II end?', 'สงครามโลกครั้งที่สองสิ้นสุดใน ค.ศ. ใด?', 'Japan formally surrendered on 2 September 1945.', 'ญี่ปุ่นลงนามยอมแพ้อย่างเป็นทางการวันที่ 2 กันยายน ค.ศ. 1945', 'Encyclopaedia Britannica'],
    [1989, YEAR, 'In which year did the Berlin Wall fall?', 'กำแพงเบอร์ลินถูกเปิดใน ค.ศ. ใด?', 'The border opened on 9 November 1989.', 'เปิดพรมแดนในวันที่ 9 พฤศจิกายน ค.ศ. 1989', 'Encyclopaedia Britannica'],
    [1912, YEAR, 'In which year did the Titanic sink?', 'เรือไททานิกจมใน ค.ศ. ใด?', 'It sank on 15 April 1912.', 'จมในวันที่ 15 เมษายน ค.ศ. 1912', 'Encyclopaedia Britannica'],
    [1782, YEAR, 'In which year was Bangkok established as the capital of Siam?', 'กรุงเทพฯ ได้รับการสถาปนาเป็นราชธานีใน ค.ศ. ใด?', 'King Rama I founded the Rattanakosin capital in 1782.', 'รัชกาลที่ 1 ทรงสถาปนากรุงรัตนโกสินทร์ใน พ.ศ. 2325', 'Encyclopaedia Britannica'],
    [1889, YEAR, 'In which year was the Eiffel Tower completed?', 'หอไอเฟลสร้างเสร็จใน ค.ศ. ใด?', "It opened for the 1889 World's Fair.", 'เปิดในงานมหกรรมโลก ค.ศ. 1889', 'toureiffel.paris'],
    [116, N('years', 'ปี'), "Counting from 1337 to 1453, how many years did the Hundred Years' War last?", 'สงครามร้อยปีเริ่ม ค.ศ. 1337 และจบ ค.ศ. 1453 กินเวลากี่ปี?', '1453 − 1337.', '1453 − 1337', 'Encyclopaedia Britannica'],
    [1215, YEAR, 'In which year was Magna Carta first sealed in England?', 'มหากฎบัตรแมกนาคาร์ตาของอังกฤษประทับตราครั้งแรกใน ค.ศ. ใด?', 'King John sealed it at Runnymede in June 1215.', 'พระเจ้าจอห์นทรงประทับตราที่รันนีมีดในเดือนมิถุนายน ค.ศ. 1215', 'British Library'],
  ],
  geography: [
    [77, N('provinces', 'จังหวัด'), 'How many provinces does Thailand have, counting Bangkok as one?', 'ประเทศไทยมีกี่จังหวัด (นับรวมกรุงเทพมหานคร)?', '76 provinces plus Bangkok.', '76 จังหวัด รวมกับกรุงเทพมหานคร', 'Thai Ministry of Interior'],
    [50, N('states', 'รัฐ'), 'How many states are in the United States?', 'สหรัฐอเมริกามีกี่รัฐ?', 'Hawaii became the 50th in 1959.', 'ฮาวายเป็นรัฐที่ 50 ใน ค.ศ. 1959', 'usa.gov'],
    [2565, N('metres', 'เมตร'), "How high is Doi Inthanon, Thailand's tallest mountain, above sea level?", 'ดอยอินทนนท์ ยอดเขาที่สูงที่สุดในไทย สูงจากระดับน้ำทะเลกี่เมตร?', 'It stands 2,565 m above sea level.', 'สูง 2,565 เมตรจากระดับน้ำทะเลปานกลาง', 'Thai Department of National Parks'],
    [193, N('countries', 'ประเทศ'), 'How many member states did the United Nations have at the end of 2024?', 'ณ สิ้นปี ค.ศ. 2024 สหประชาชาติมีรัฐสมาชิกกี่ประเทศ?', 'South Sudan became the 193rd member in 2011.', 'ซูดานใต้เป็นสมาชิกลำดับที่ 193 ใน ค.ศ. 2011', 'un.org'],
    [8849, N('metres', 'เมตร'), 'To the nearest metre, how high is Mount Everest by the 2020 official survey?', 'จากการสำรวจอย่างเป็นทางการปี ค.ศ. 2020 ยอดเขาเอเวอเรสต์สูงกี่เมตร (ปัดเป็นจำนวนเต็ม)?', 'Nepal and China announced 8,848.86 m.', 'เนปาลและจีนประกาศความสูง 8,848.86 เมตร', 'Nepal Survey Department'],
    [1642, N('metres', 'เมตร'), 'How deep is Lake Baikal, the deepest lake in the world, at its deepest point?', 'ทะเลสาบไบคาล ทะเลสาบที่ลึกที่สุดในโลก มีจุดลึกที่สุดกี่เมตร?', 'Its maximum depth is 1,642 m.', 'ความลึกสูงสุด 1,642 เมตร', 'Encyclopaedia Britannica'],
    [979, N('metres', 'เมตร'), 'What is the total height of Angel Falls in Venezuela, the tallest waterfall in the world?', 'น้ำตกแองเจิลในเวเนซุเอลา น้ำตกที่สูงที่สุดในโลก สูงทั้งหมดกี่เมตร?', 'The total drop is 979 m.', 'ความสูงรวม 979 เมตร', 'Encyclopaedia Britannica'],
    [193.3, N('kilometres', 'กิโลเมตร'), 'How long is the Suez Canal, according to the Suez Canal Authority?', 'คลองสุเอซยาวกี่กิโลเมตร ตามข้อมูลของหน่วยงานคลองสุเอซ?', 'It is 193.30 km long.', 'ยาว 193.30 กิโลเมตร', 'Suez Canal Authority'],
  ],
  science: [
    [206, N('bones', 'ชิ้น'), 'How many bones does a typical adult human have?', 'ผู้ใหญ่ทั่วไปมีกระดูกกี่ชิ้น?', 'Babies have more; some fuse with age.', 'ทารกมีมากกว่านี้ แต่บางชิ้นจะเชื่อมกันเมื่อโตขึ้น', 'Encyclopaedia Britannica'],
    [8, N('planets', 'ดวง'), 'How many planets are in our Solar System?', 'ระบบสุริยะของเรามีดาวเคราะห์กี่ดวง?', 'Pluto was reclassified as a dwarf planet in 2006.', 'ดาวพลูโตถูกจัดเป็นดาวเคราะห์แคระตั้งแต่ ค.ศ. 2006', 'IAU'],
    [79, N('', ''), 'What is the atomic number of gold?', 'ทองคำมีเลขอะตอมเท่าไหร่?', 'A gold atom has 79 protons.', 'อะตอมทองคำมีโปรตอน 79 ตัว', 'IUPAC'],
    [212, N('°F', '°F'), 'At standard sea-level pressure, at what temperature in degrees Fahrenheit does water boil?', 'ที่ความดันระดับน้ำทะเล น้ำเดือดที่กี่องศาฟาเรนไฮต์?', '212 °F equals 100 °C.', '212 °F เท่ากับ 100 °C', 'NIST'],
    [299792, N('km/s', 'กม./วินาที'), 'How fast does light travel in a vacuum, in kilometres per second (rounded to a whole number)?', 'แสงเดินทางในสุญญากาศด้วยความเร็วกี่กิโลเมตรต่อวินาที (ปัดเป็นจำนวนเต็ม)?', 'Exactly 299,792.458 km/s.', 'ค่าที่แน่นอนคือ 299,792.458 กม./วินาที', 'BIPM'],
    [40075, N('kilometres', 'กิโลเมตร'), "What is the Earth's circumference around the equator, to the nearest kilometre?", 'เส้นรอบวงโลกที่เส้นศูนย์สูตรยาวกี่กิโลเมตร (ปัดเป็นจำนวนเต็ม)?', 'About 40,075 km.', 'ประมาณ 40,075 กิโลเมตร', 'WGS 84'],
    [-459.67, N('°F', '°F'), 'What is absolute zero in degrees Fahrenheit?', 'ศูนย์สัมบูรณ์เท่ากับกี่องศาฟาเรนไฮต์?', 'It equals −273.15 °C.', 'เท่ากับ −273.15 °C', 'NIST'],
    [74, N('', ''), 'What is the atomic number of tungsten?', 'ทังสเตนมีเลขอะตอมเท่าไหร่?', 'Its symbol, W, comes from wolfram.', 'สัญลักษณ์ W มาจากชื่อวูลแฟรม', 'IUPAC'],
  ],
  technology: [
    [2007, YEAR, 'In which year did the first iPhone go on sale?', 'ไอโฟนรุ่นแรกวางขายใน ค.ศ. ใด?', 'It launched in the US on 29 June 2007.', 'วางขายในสหรัฐฯ วันที่ 29 มิถุนายน ค.ศ. 2007', 'Apple'],
    [8, N('bits', 'บิต'), 'How many bits are in one byte?', 'หนึ่งไบต์มีกี่บิต?', 'A modern byte is 8 bits.', 'ไบต์ในปัจจุบันมี 8 บิต', 'IEC 80000-13'],
    [1024, N('bytes', 'ไบต์'), 'How many bytes are in one kibibyte (KiB)?', 'หนึ่งคิบิไบต์ (KiB) มีกี่ไบต์?', '2 to the power of 10.', '2 ยกกำลัง 10', 'IEC 80000-13'],
    [2005, YEAR, 'In which year was the first video uploaded to YouTube?', 'วิดีโอแรกบนยูทูบถูกอัปโหลดใน ค.ศ. ใด?', '"Me at the zoo" was uploaded on 23 April 2005.', 'คลิป "Me at the zoo" อัปโหลดวันที่ 23 เมษายน ค.ศ. 2005', 'YouTube'],
    [65535, N('', ''), 'What is the largest value an unsigned 16-bit integer can hold?', 'จำนวนเต็มไม่มีเครื่องหมายขนาด 16 บิต เก็บค่าได้สูงสุดเท่าไหร่?', '2¹⁶ − 1.', '2¹⁶ − 1', 'Arithmetic'],
    [1992, YEAR, 'In which year was the first SMS text message sent?', 'ข้อความ SMS ข้อความแรกถูกส่งใน ค.ศ. ใด?', 'It said "Merry Christmas", sent in the UK on 3 December 1992.', 'ข้อความคือ "Merry Christmas" ส่งในอังกฤษวันที่ 3 ธันวาคม ค.ศ. 1992', 'Vodafone'],
    [2147483647, N('', ''), 'What is the largest value a signed 32-bit integer can hold?', 'จำนวนเต็มมีเครื่องหมายขนาด 32 บิต เก็บค่าได้สูงสุดเท่าไหร่?', '2³¹ − 1.', '2³¹ − 1', 'Arithmetic'],
    [23040, N('pixels', 'พิกเซล'), 'How many pixels did the original Nintendo Game Boy screen have in total?', 'หน้าจอเกมบอยรุ่นแรกของนินเทนโดมีทั้งหมดกี่พิกเซล?', '160 × 144.', '160 × 144', 'Nintendo'],
  ],
  sports: [
    [11, N('players', 'คน'), 'How many players does one football (soccer) team have on the pitch at kick-off?', 'ทีมฟุตบอลหนึ่งทีมมีผู้เล่นในสนามกี่คนตอนเริ่มเกม?', 'Ten outfield players and a goalkeeper.', 'ผู้เล่น 10 คนและผู้รักษาประตู 1 คน', 'IFAB Laws of the Game'],
    [18, N('holes', 'หลุม'), 'How many holes are in a standard full round of golf?', 'กอล์ฟหนึ่งรอบมาตรฐานมีกี่หลุม?', 'Two halves of nine.', 'ครึ่งละ 9 หลุม สองครึ่ง', 'The R&A'],
    [42.195, N('kilometres', 'กิโลเมตร'), 'How long is an official marathon?', 'การวิ่งมาราธอนอย่างเป็นทางการมีระยะทางกี่กิโลเมตร?', '42.195 km, or about 26.2 miles.', '42.195 กม. หรือประมาณ 26.2 ไมล์', 'World Athletics'],
    [180, N('points', 'คะแนน'), 'What is the highest score possible with three darts?', 'ปาลูกดอก 3 ดอก ทำคะแนนสูงสุดได้เท่าไหร่?', 'Three triple 20s.', 'ทริปเปิล 20 สามดอก', 'World Darts Federation'],
    [147, N('points', 'คะแนน'), 'What is the standard maximum break in snooker, with no free ball?', 'แม็กซิมัมเบรกในสนุกเกอร์ (ไม่มีฟรีบอล) เท่ากับกี่คะแนน?', '15 reds and 15 blacks, then all the colours.', 'แดง 15 ลูก ดำ 15 ครั้ง แล้วเก็บสีครบทุกลูก', 'WPBSA'],
    [23.77, N('metres', 'เมตร'), 'How long is a tennis court, baseline to baseline?', 'สนามเทนนิสยาวกี่เมตร วัดจากเส้นหลังถึงเส้นหลัง?', '23.77 m, or 78 feet.', '23.77 เมตร หรือ 78 ฟุต', 'ITF Rules of Tennis'],
    [2.24, N('metres', 'เมตร'), "How high is the net in senior women's indoor volleyball?", 'ตาข่ายวอลเลย์บอลหญิงในร่มสูงกี่เมตร?', "The men's net is 2.43 m.", 'ตาข่ายทีมชายสูง 2.43 เมตร', 'FIVB'],
    [42.67, N('millimetres', 'มิลลิเมตร'), 'What is the minimum diameter of a legal golf ball?', 'ลูกกอล์ฟตามกติกาต้องมีเส้นผ่านศูนย์กลางอย่างน้อยกี่มิลลิเมตร?', '42.67 mm, or 1.68 inches.', '42.67 มม. หรือ 1.68 นิ้ว', 'The R&A'],
  ],
  entertainment: [
    [7, N('books', 'เล่ม'), 'How many novels are in the main Harry Potter series?', 'นิยายชุดหลักแฮร์รี่ พอตเตอร์ มีกี่เล่ม?', "From Philosopher's Stone to Deathly Hallows.", 'ตั้งแต่ศิลาอาถรรพ์ถึงเครื่องรางยมทูต', 'Bloomsbury'],
    [6, N('friends', 'คน'), 'How many main characters are in the sitcom "Friends"?', 'ซิตคอมเรื่อง "Friends" มีตัวละครหลักกี่คน?', 'Rachel, Monica, Phoebe, Joey, Chandler and Ross.', 'เรเชล โมนิกา ฟีบี โจอี้ แชนด์เลอร์ และรอสส์', 'NBC'],
    [11, N('Oscars', 'รางวัล'), 'How many Academy Awards did the film "Titanic" (1997) win?', 'ภาพยนตร์ "Titanic" (1997) ได้รางวัลออสการ์กี่รางวัล?', 'It won 11 of its 14 nominations.', 'ได้ 11 รางวัลจากการเข้าชิง 14 สาขา', 'Academy of Motion Picture Arts and Sciences'],
    [8, N('seasons', 'ซีซัน'), 'How many seasons does the TV series "Game of Thrones" have?', 'ซีรีส์ "Game of Thrones" มีกี่ซีซัน?', 'It ran from 2011 to 2019.', 'ออกอากาศระหว่าง ค.ศ. 2011–2019', 'HBO'],
    [62, N('episodes', 'ตอน'), 'How many episodes of "Breaking Bad" were made?', 'ซีรีส์ "Breaking Bad" มีทั้งหมดกี่ตอน?', 'Five seasons, 2008 to 2013.', '5 ซีซัน ระหว่าง ค.ศ. 2008–2013', 'AMC'],
    [236, N('episodes', 'ตอน'), 'How many episodes of "Friends" were made?', 'ซิตคอม "Friends" มีทั้งหมดกี่ตอน?', 'Ten seasons, 1994 to 2004.', '10 ซีซัน ระหว่าง ค.ศ. 1994–2004', 'NBC'],
    [73, N('episodes', 'ตอน'), 'How many episodes of "Game of Thrones" were made?', 'ซีรีส์ "Game of Thrones" มีทั้งหมดกี่ตอน?', 'Eight seasons.', 'ทั้งหมด 8 ซีซัน', 'HBO'],
    [1929, YEAR, 'In which year was the first Academy Awards ceremony held?', 'พิธีมอบรางวัลออสการ์ครั้งแรกจัดขึ้นใน ค.ศ. ใด?', 'It was held on 16 May 1929.', 'จัดในวันที่ 16 พฤษภาคม ค.ศ. 1929', 'Academy of Motion Picture Arts and Sciences'],
  ],
  food: [
    [3, N('teaspoons', 'ช้อนชา'), 'How many US teaspoons make one US tablespoon?', 'ในระบบอเมริกัน หนึ่งช้อนโต๊ะเท่ากับกี่ช้อนชา?', 'Three teaspoons to a tablespoon.', '3 ช้อนชาเท่ากับ 1 ช้อนโต๊ะ', 'NIST'],
    [13, N('items', 'ชิ้น'), 'How many items are in a "baker\'s dozen"?', '"โหลของคนทำขนมปัง" (baker\'s dozen) หมายถึงกี่ชิ้น?', 'A dozen plus one extra.', 'หนึ่งโหลแถมอีกหนึ่งชิ้น', 'Encyclopaedia Britannica'],
    [750, N('millilitres', 'มิลลิลิตร'), 'How much wine does a standard bottle hold?', 'ขวดไวน์มาตรฐานบรรจุกี่มิลลิลิตร?', '750 ml is the international standard size.', '750 มล. เป็นขนาดมาตรฐานสากล', 'EU Directive 2007/45/EC'],
    [9, N('kcal', 'กิโลแคลอรี'), 'By the standard nutrition-label factor, how many kilocalories are in one gram of fat?', 'ตามค่ามาตรฐานบนฉลากโภชนาการ ไขมัน 1 กรัมให้พลังงานกี่กิโลแคลอรี?', 'Protein and carbohydrate give 4 each.', 'โปรตีนและคาร์โบไฮเดรตให้ 4 กิโลแคลอรีต่อกรัม', 'FAO'],
    [453.592, N('grams', 'กรัม'), 'How many grams are in one pound, to three decimal places?', 'หนึ่งปอนด์เท่ากับกี่กรัม (ทศนิยม 3 ตำแหน่ง)?', 'Exactly 453.59237 g.', 'ค่าที่แน่นอนคือ 453.59237 กรัม', 'NIST'],
    [3.785, N('litres', 'ลิตร'), 'How many litres are in one US liquid gallon, to three decimal places?', 'หนึ่งแกลลอน (สหรัฐฯ) เท่ากับกี่ลิตร (ทศนิยม 3 ตำแหน่ง)?', 'Exactly 3.785411784 litres.', 'ค่าที่แน่นอนคือ 3.785411784 ลิตร', 'NIST'],
    [16000000, N('SHU', 'SHU'), 'On the Scoville scale, how hot is pure capsaicin usually rated?', 'แคปไซซินบริสุทธิ์มักระบุค่าความเผ็ดตามมาตราสโกวิลล์ไว้เท่าไหร่?', 'About 16 million Scoville heat units.', 'ประมาณ 16 ล้านหน่วยสโกวิลล์', 'Encyclopaedia Britannica'],
    [20, N('bottles', 'ขวด'), 'How many standard 750 ml bottles fit in a 15-litre "Nebuchadnezzar" of champagne?', 'ขวดแชมเปญขนาด "เนบูคัดเนสซาร์" 15 ลิตร เท่ากับขวดมาตรฐาน 750 มล. กี่ขวด?', '15 litres ÷ 0.75 litres.', '15 ลิตร ÷ 0.75 ลิตร', 'Comité Champagne'],
  ],
  lifestyle: [
    [24, N('karats', 'กะรัต'), 'How many karats is pure gold?', 'ทองคำบริสุทธิ์มีกี่กะรัต (K)?', '24 parts gold out of 24.', 'เป็นทอง 24 ส่วนจาก 24 ส่วน', 'World Gold Council'],
    [25, N('years', 'ปี'), 'How many years of marriage does a silver wedding anniversary celebrate?', 'ครบรอบแต่งงาน "เงิน" คือแต่งงานกันมากี่ปี?', 'Gold is 50 years.', 'ครบรอบทองคำคือ 50 ปี', 'Encyclopaedia Britannica'],
    [297, N('millimetres', 'มิลลิเมตร'), 'How long is the longer side of an A4 sheet of paper?', 'กระดาษ A4 ด้านยาวยาวกี่มิลลิเมตร?', 'A4 is 210 × 297 mm.', 'A4 มีขนาด 210 × 297 มม.', 'ISO 216'],
    [40, N('years', 'ปี'), 'How many years of marriage does a ruby wedding anniversary celebrate?', 'ครบรอบแต่งงาน "ทับทิม" คือแต่งงานกันมากี่ปี?', 'Ruby marks 40 years.', 'ทับทิมหมายถึงครบรอบ 40 ปี', 'Encyclopaedia Britannica'],
    [0.2, N('grams', 'กรัม'), 'How much does a one-carat diamond weigh?', 'เพชรหนึ่งกะรัตหนักกี่กรัม?', 'A metric carat is exactly 0.2 g.', 'หนึ่งเมตริกกะรัตเท่ากับ 0.2 กรัมพอดี', 'GIA'],
    [108, N('cards', 'ใบ'), 'How many cards were in the classic UNO deck?', 'สำรับอูโน่ (UNO) แบบดั้งเดิมมีกี่ใบ?', 'The classic deck had 108 cards; newer editions add a few.', 'สำรับดั้งเดิมมี 108 ใบ รุ่นใหม่บางรุ่นมีการ์ดเพิ่ม', 'Mattel'],
    [15.244, N('grams', 'กรัม'), 'In Thailand, how much does one baht-weight of gold bar weigh?', 'ทองคำแท่งหนัก 1 บาท เท่ากับกี่กรัม?', 'Gold bars use 15.244 g; gold jewellery uses 15.16 g.', 'ทองแท่ง 15.244 กรัม ส่วนทองรูปพรรณ 15.16 กรัม', 'Gold Traders Association (Thailand)'],
    [85.6, N('millimetres', 'มิลลิเมตร'), 'How wide is a standard credit card along its longer side?', 'บัตรเครดิตมาตรฐานด้านยาวยาวกี่มิลลิเมตร?', 'The ID-1 format is 85.60 × 53.98 mm.', 'ขนาดมาตรฐาน ID-1 คือ 85.60 × 53.98 มม.', 'ISO/IEC 7810'],
  ],
  business: [
    [9, N('zeros', 'ตัว'), 'How many zeros are in one billion (short scale)?', 'หนึ่งพันล้านเขียนเป็นตัวเลขมีเลขศูนย์กี่ตัว?', '1,000,000,000.', '1,000,000,000', 'Arithmetic'],
    [12.5, N('%', '%'), 'What percentage is one eighth?', 'หนึ่งในแปดคิดเป็นกี่เปอร์เซ็นต์?', '1 ÷ 8 = 0.125.', '1 ÷ 8 = 0.125', 'Arithmetic'],
    [1998, YEAR, 'In which year was Google founded as a company?', 'บริษัทกูเกิลก่อตั้งใน ค.ศ. ใด?', 'It was incorporated in September 1998.', 'จดทะเบียนบริษัทในเดือนกันยายน ค.ศ. 1998', 'Google'],
    [100, N('basis points', 'เบซิสพอยต์'), 'How many basis points make one percentage point?', 'หนึ่งจุดเปอร์เซ็นต์เท่ากับกี่เบซิสพอยต์ (basis point)?', 'One basis point is 0.01%.', 'หนึ่งเบซิสพอยต์เท่ากับ 0.01%', 'Investopedia'],
    [1975, YEAR, 'In which year did the Stock Exchange of Thailand start trading?', 'ตลาดหลักทรัพย์แห่งประเทศไทยเริ่มเปิดซื้อขายใน ค.ศ. ใด?', 'Trading began on 30 April 1975.', 'เริ่มซื้อขายวันที่ 30 เมษายน พ.ศ. 2518', 'SET'],
    [30, N('companies', 'บริษัท'), 'How many companies are in the Dow Jones Industrial Average?', 'ดัชนีดาวโจนส์ (Dow Jones Industrial Average) ประกอบด้วยหุ้นกี่บริษัท?', 'It has had 30 members since 1928.', 'มี 30 บริษัทมาตั้งแต่ ค.ศ. 1928', 'S&P Dow Jones Indices'],
    [22.61, N('%', '%'), 'By what percentage did the Dow Jones fall on Black Monday, 19 October 1987?', 'ในวันจันทร์ทมิฬ 19 ตุลาคม ค.ศ. 1987 ดัชนีดาวโจนส์ร่วงลงกี่เปอร์เซ็นต์?', 'It is still the biggest one-day percentage fall.', 'ยังเป็นการร่วงในวันเดียวที่มากที่สุดเมื่อคิดเป็นเปอร์เซ็นต์', 'Federal Reserve History'],
    [1602, YEAR, 'In which year was the Dutch East India Company (VOC) founded?', 'บริษัทอินเดียตะวันออกของดัตช์ (VOC) ก่อตั้งใน ค.ศ. ใด?', 'It was chartered on 20 March 1602.', 'ได้รับใบอนุญาตวันที่ 20 มีนาคม ค.ศ. 1602', 'Encyclopaedia Britannica'],
  ],
  art: [
    [4, N('strings', 'สาย'), 'How many strings does a standard violin have?', 'ไวโอลินมาตรฐานมีกี่สาย?', 'They are tuned G, D, A and E.', 'ตั้งสายเป็น G, D, A และ E', 'Encyclopaedia Britannica'],
    [44, N('letters', 'ตัว'), 'How many consonant letters are in the Thai alphabet?', 'พยัญชนะไทยมีกี่ตัว?', 'Two of them, ฃ and ฅ, are no longer used.', 'มีสองตัวที่เลิกใช้แล้ว คือ ฃ และ ฅ', 'Royal Society of Thailand'],
    [9, N('symphonies', 'บท'), 'How many symphonies did Beethoven complete?', 'เบโธเฟนแต่งซิมโฟนีจนจบกี่บท?', 'The Ninth premiered in 1824.', 'บทที่ 9 แสดงครั้งแรกใน ค.ศ. 1824', 'Encyclopaedia Britannica'],
    [17, N('syllables', 'พยางค์'), 'How many syllables are in a traditional haiku?', 'บทกวีไฮกุแบบดั้งเดิมมีทั้งหมดกี่พยางค์?', '5 + 7 + 5.', '5 + 7 + 5', 'Encyclopaedia Britannica'],
    [154, N('sonnets', 'บท'), "How many sonnets are in Shakespeare's 1609 collection?", 'รวมบทกวีซอนเน็ตของเชกสเปียร์ฉบับ ค.ศ. 1609 มีทั้งหมดกี่บท?', 'The 1609 quarto has 154 sonnets.', 'ฉบับพิมพ์ ค.ศ. 1609 มี 154 บท', 'Folger Shakespeare Library'],
    [77, N('centimetres', 'เซนติเมตร'), 'How tall is the Mona Lisa painting, to the nearest centimetre?', 'ภาพวาดโมนาลิซ่าสูงกี่เซนติเมตร (ปัดเป็นจำนวนเต็ม)?', 'It is about 77 × 53 cm.', 'ขนาดประมาณ 77 × 53 ซม.', 'Musée du Louvre'],
    [626, N('', ''), "In the original Köchel catalogue, what K number is Mozart's Requiem?", 'ในบัญชีเคอเชลฉบับดั้งเดิม เพลงเรเควียมของโมสาร์ตมีหมายเลข K ใด?', 'K. 626 was left unfinished at his death in 1791.', 'K. 626 แต่งไม่จบเมื่อเขาเสียชีวิตใน ค.ศ. 1791', 'Köchel catalogue'],
    [5.17, N('metres', 'เมตร'), "How tall is Michelangelo's statue of David, including its base?", 'รูปปั้นเดวิดของมีเกลันเจโลสูงกี่เมตร (รวมฐาน)?', '5.17 m, according to the Accademia Gallery.', '5.17 เมตร ตามข้อมูลของหอศิลป์อัคคาเดเมีย', "Galleria dell'Accademia"],
  ],
};

export const BANK: BankEntry[] = CATEGORIES.flatMap((category) =>
  DATA[category].map(([answer, unit, en, th, whyEn, whyTh, source], i): BankEntry => ({
    id: `${category}-${i}`, category, difficulty: DIFFICULTIES[Math.floor(i / 2)], answer, unit, text: [en, th], why: [whyEn, whyTh], source,
  })));

/** Pick an unused question; relaxes difficulty, then category, then allows repeats rather than fail. */
export function drawFromBank(category: CategoryChoice, difficulty: DifficultyChoice, lang: Lang, usedIds: string[], reason?: RoundQuestion['fallbackReason']): { id: string; question: RoundQuestion } {
  const fresh = BANK.filter((b) => !usedIds.includes(b.id));
  const cat = (b: BankEntry): boolean => category === 'random' || b.category === category;
  const dif = (b: BankEntry): boolean => difficulty === 'mixed' || b.difficulty === difficulty;
  const pools = [fresh.filter((b) => cat(b) && dif(b)), fresh.filter(cat), fresh.filter(dif), fresh, BANK];
  const pool = pools.find((p) => p.length > 0)!;
  const b = pool[randomInt(pool.length)];
  const i = lang === 'th' ? 1 : 0;
  return {
    id: b.id,
    question: {
      text: b.text[i], answer: b.answer, unit: b.unit[i], category: b.category, difficulty: b.difficulty, explanation: b.why[i],
      source: b.source, integerOnly: false, origin: 'bank', ...(reason ? { fallbackReason: reason } : {}),
    },
  };
}
