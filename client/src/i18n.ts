import { useSyncExternalStore } from 'react';
import type { Lang } from '../../shared/types.ts';

const en = {
  tagline: 'Guess the number. Back the best guess.',
  create: 'Create a room', join: 'Join a room', howTo: 'How to play', library: 'My questions', language: 'Language',
  yourName: 'Your name', roomCode: 'Room code', joinThis: 'Join room {code}', back: 'Back', close: 'Close', cancel: 'Cancel', save: 'Save', home: 'Home',
  connecting: 'Connecting…', reconnecting: 'Connection lost. Reconnecting…',
  lost_expired: 'This room has closed because nobody was using it.', lost_removed: 'You have been removed from this room.', lost_invalid: 'Your seat in this room is gone. You can join again.', lost_missing: 'That room no longer exists.',

  how1t: 'One player asks', how1: 'Each round a different player is the setter. They pick a question whose answer is a number, and sit that round out.',
  how2t: 'Everyone else guesses', how2: 'Type your estimate and lock it. Nobody sees it until all are revealed together, lowest to highest.',
  how3t: 'Place your markers', how3: 'You get two markers. Put them on the guesses you trust: both on one, one on each of two, or keep them. They are only points, never money.',
  how4t: 'Closest without going over wins', how4: 'The highest guess that is not above the answer wins. If every guess is above it, ALL TOO HIGH wins.',
  how5t: 'Scoring', how5: '+1 for each marker on the winner. +1 if the winning guess is yours. +1 more if it is exactly right. You never lose points.',

  lobby: 'Lobby', invite: 'Invite friends', copyLink: 'Copy invite link', copied: 'Invite link copied', copyFailed: 'Could not copy. The link is {link}',
  players: 'Players', host: 'Host', you: 'You', ready: 'Ready', notReady: 'Not ready', offline: 'Offline', left: 'Left', watching: 'Watching',
  imReady: 'I’m ready', notReadyYet: 'Not ready yet', start: 'Start game', startNotReady: 'Start anyway',
  needPlayers: 'At least {n} players are needed to start.', waitingHost: 'Waiting for {name} to start the game.', notAllReady: 'Some players are not ready yet.',
  remove: 'Remove', removeAsk: 'Remove {name} from the room?', leave: 'Leave room', leaveAsk: 'Leave this room? You will lose your seat and your score.',
  settings: 'Game settings', rounds: 'Rounds', customRounds: 'Number of rounds (1–{max})', custom: 'Custom', mode: 'Questions', mode_ai: 'AI questions', mode_custom: 'Players write them', mode_mixed: 'Setter chooses',
  aiOff: 'No AI is connected on this server, so questions come from the built-in question bank.',
  gameLang: 'Question language', category: 'Category', difficulty: 'Difficulty', guessTimer: 'Time to guess', betTimer: 'Time to bet', noLimit: 'No limit', seconds: '{n} seconds',
  selfBet: 'Players may bet on their own guess', publicBets: 'Show bets while they are being placed', yes: 'Yes', no: 'No',
  rotation: 'Who sets each round', shuffle: 'Shuffle order', pastGames: 'Earlier games in this room', pastGame: '{n} rounds. Winner: {name}',

  cat_random: 'Mixed', cat_general: 'General knowledge', cat_history: 'History', cat_geography: 'Geography', cat_science: 'Science', cat_technology: 'Technology', cat_sports: 'Sports', cat_entertainment: 'Entertainment', cat_food: 'Food', cat_lifestyle: 'Lifestyle', cat_business: 'Business', cat_art: 'Art and culture',
  dif_mixed: 'Mixed', dif_easy: 'Easy', dif_normal: 'Normal', dif_hard: 'Hard', dif_expert: 'Expert',
  origin_ai: 'AI question', origin_bank: 'Question bank', origin_custom: 'Written by the setter',
  bank_not_configured: 'From the built-in question bank, not AI.', bank_unavailable: 'The AI could not supply a question, so this one is from the built-in question bank.',

  roundOf: 'Round {n} of {total}', setterIs: 'Setter: {name}', youSet: 'You are the setter', setter: 'Setter',
  step_prepare: 'Question', step_guessing: 'Guess', step_betting: 'Bet', step_answer: 'Answer',
  prepWait: '{name} is choosing a question', prepWaitSub: 'You will guess as soon as it is ready.', setterOffline: '{name} is offline.', house: 'Use a question from the bank instead', waitOrHost: 'The host can continue without them.',
  prepTitle: 'Choose your question', prepSub: 'Only you can see this. You will not guess or bet this round.',
  tab_ai: 'AI question', tab_bank: 'Get a question', tab_write: 'Write one', tab_library: 'My questions',
  generate: 'Get a question', regenerate: 'Try another', generating: 'Writing a question…', keepSecret: 'Keep the answer to yourself until it is revealed.',
  preview: 'Preview', theySee: 'The others will see', onlyYou: 'Only you can see', answer: 'Answer', unit: 'Unit', explanation: 'Explanation', source: 'Source', startRound: 'Start the round', checkAnswer: 'Check the answer is right before you start.',
  q_text: 'Question', q_answer: 'Correct answer (a number)', q_unit: 'Unit (optional)', q_category: 'Category (optional)', q_difficulty: 'Difficulty (optional)', q_explanation: 'Explanation (optional)', q_source: 'Source (optional)', q_tags: 'Tags, separated by ; (optional)', q_integer: 'Only whole-number guesses', none: 'None', usePreview: 'Preview question', saveToLibrary: 'Save to my questions', saved: 'Saved to your questions', unitEx: 'metres, years, baht…',

  yourGuess: 'Your guess', lockGuess: 'Lock my guess', guessLocked: 'Your guess is locked: {n}', wholeOnly: 'Whole numbers only', guessHint: 'Closest without going over wins. You cannot change it once it is locked.', flipSign: 'Switch between plus and minus',
  lockedCount: '{n} of {total} locked', waitingFor: 'Waiting for {names}', locked: 'Locked', thinking: 'Thinking', setterWaits: 'Your friends are guessing. The answer is {n}.', watchNote: 'You are watching. You will play from the next game.',
  endGuess: 'End guessing now', endGuessAsk: 'End guessing now? Guesses that were typed but not locked will count, marked as auto-locked. Anyone who has not typed one sits out.', reopen: 'Let {name} change their guess', hostTools: 'Host controls',
  revealTitle: 'Here are the guesses', openBetting: 'Open betting', bettingSoon: 'Betting opens in a moment.', autoLocked: 'Not locked in time', noGuess: 'No guess from {names}',
  allTooHigh: 'All too high', allTooHighSub: 'Wins if the answer is below every guess',
  betTitle: 'Place your markers', betSub: 'Tap a guess to place a marker. {n} left.', betNone: 'All placed. Tap another guess to move one.', lockBets: 'Lock my bets', lockNoBets: 'Lock without betting', betsLocked: 'Your bets are locked.', addMarker: 'Place a marker on {slot}', takeMarker: 'Take back', ownSlot: 'Your own guess', noSelfBet: 'No betting on your own guess', setterBets: 'Your friends are placing their markers.', endBet: 'End betting now', endBetAsk: 'End betting now? Markers already placed will be locked in.',
  showTitle: 'All bets are in', showSub: '{name} will reveal the answer.', revealAnswer: 'Reveal the answer',
  theAnswer: 'The answer', winner: 'Winner', voidRound: 'Nobody guessed, so this round does not count.', roundScores: 'Points this round', s_markers: 'Markers', s_owner: 'Winning guess', s_exact: 'Exact', s_total: 'Total', s_round: 'This round', setterSat: 'Set the question', nextRound: 'Next round', finishGame: 'See the final scores', waitNext: 'Waiting for {name} to continue.', nobodyScored: 'Nobody scored this round.',
  leaderboard: 'Leaderboard', points: '{n} pts', allGuesses: 'All guesses and bets',
  finalTitle: 'Final scores', wins: '{names} wins!', winTie: '{names} share the win!', noWinner: 'The game ended before a round was played.', rematch: 'Play again', waitRematch: 'Waiting for {name} to start another game.', perRound: 'Round by round', summary: 'How it went', f_winning: 'Winning guesses', f_exact: 'Exact answers', f_bets: 'Markers that won',

  libTitle: 'My questions', libSub: 'Saved on this server and linked to this browser. Export a copy to keep them safe or move them.', libEmpty: 'No questions yet. Add one, or import a file.', libNone: 'Nothing matches your search.', add: 'Add question', edit: 'Edit', duplicate: 'Duplicate', del: 'Delete', delAsk: 'Delete this question? This cannot be undone.', search: 'Search', importFile: 'Import CSV or JSON', exportCsv: 'Export CSV', exportJson: 'Export JSON', imported: '{n} imported, {bad} skipped', importBad: 'That file could not be read. Use CSV with a “question” and an “answer” column, or JSON.', use: 'Use this', showAnswer: 'Show answer', hideAnswer: 'Hide answer', deleted: 'Question deleted',

  e_NAME_INVALID: 'Enter a name of 1 to 20 characters.', e_NAME_TAKEN: 'Someone in this room already has that name.', e_ROOM_FULL: 'This room is full.', e_ROOM_NOT_FOUND: 'No room has that code. Check it and try again.', e_SESSION_INVALID: 'Your seat in this room is gone. You can join again.', e_TOO_FAST: 'Too many tries. Wait a moment.', e_SERVER_FULL: 'The server is full right now. Try again later.', e_NEED_PLAYERS: 'At least 3 connected players are needed.', e_QUESTION_TEXT: 'Write a question first.', e_QUESTION_ANSWER: 'The answer must be a number.', e_GUESS_INVALID: 'Enter a number.', e_GUESS_INTEGER: 'Enter a whole number.', e_BET_SELF: 'You cannot bet on your own guess in this game.', e_OFFLINE: 'Not connected. Try again in a moment.', e_OTHER: 'That did not work. Try again.', e_LIMIT: 'Your question list is full (500).',
};
export type Key = keyof typeof en;

const th: Record<Key, string> = {
  tagline: 'ทายตัวเลข แล้วลงหมากให้คำทายที่ใช่',
  create: 'สร้างห้อง', join: 'เข้าห้อง', howTo: 'วิธีเล่น', library: 'คำถามของฉัน', language: 'ภาษา',
  yourName: 'ชื่อของคุณ', roomCode: 'รหัสห้อง', joinThis: 'เข้าห้อง {code}', back: 'กลับ', close: 'ปิด', cancel: 'ยกเลิก', save: 'บันทึก', home: 'หน้าแรก',
  connecting: 'กำลังเชื่อมต่อ…', reconnecting: 'การเชื่อมต่อหลุด กำลังเชื่อมต่อใหม่…',
  lost_expired: 'ห้องนี้ปิดแล้วเพราะไม่มีใครใช้งาน', lost_removed: 'คุณถูกนำออกจากห้องนี้', lost_invalid: 'ที่นั่งของคุณในห้องนี้หมดอายุแล้ว เข้าร่วมใหม่ได้เลย', lost_missing: 'ไม่พบห้องนี้แล้ว',

  how1t: 'หนึ่งคนตั้งโจทย์', how1: 'แต่ละรอบผลัดกันเป็นคนตั้งโจทย์ เลือกคำถามที่คำตอบเป็นตัวเลข และพักเล่นในรอบนั้น',
  how2t: 'คนอื่นทายตัวเลข', how2: 'พิมพ์คำทายแล้วกดล็อก จะไม่มีใครเห็นจนกว่าจะเปิดพร้อมกัน เรียงจากน้อยไปมาก',
  how3t: 'ลงหมาก', how3: 'ทุกคนมีหมาก 2 ตัว ลงให้คำทายที่คิดว่าใช่ จะลงช่องเดียวทั้งคู่ แยกสองช่อง หรือไม่ลงก็ได้ หมากเป็นแค่แต้มในเกม ไม่ใช่เงิน',
  how4t: 'ใกล้ที่สุดโดยไม่เกิน ชนะ', how4: 'คำทายที่สูงที่สุดแต่ไม่เกินคำตอบจริงเป็นผู้ชนะ ถ้าทุกคนทายเกินหมด ช่อง "ทายสูงเกินหมด" ชนะ',
  how5t: 'การให้คะแนน', how5: 'หมากในช่องที่ชนะได้ตัวละ +1 เจ้าของคำทายที่ชนะได้ +1 และถ้าทายตรงเป๊ะได้เพิ่มอีก +1 ไม่มีการหักคะแนน',

  lobby: 'ห้องรอ', invite: 'ชวนเพื่อน', copyLink: 'คัดลอกลิงก์ชวนเพื่อน', copied: 'คัดลอกลิงก์แล้ว', copyFailed: 'คัดลอกไม่ได้ ลิงก์คือ {link}',
  players: 'ผู้เล่น', host: 'หัวห้อง', you: 'คุณ', ready: 'พร้อม', notReady: 'ยังไม่พร้อม', offline: 'ออฟไลน์', left: 'ออกแล้ว', watching: 'กำลังดู',
  imReady: 'พร้อมแล้ว', notReadyYet: 'ยังไม่พร้อม', start: 'เริ่มเกม', startNotReady: 'เริ่มเลย',
  needPlayers: 'ต้องมีผู้เล่นอย่างน้อย {n} คนจึงจะเริ่มได้', waitingHost: 'รอ {name} เริ่มเกม', notAllReady: 'ยังมีผู้เล่นที่ไม่พร้อม',
  remove: 'นำออก', removeAsk: 'นำ {name} ออกจากห้อง?', leave: 'ออกจากห้อง', leaveAsk: 'ออกจากห้องนี้? คุณจะเสียที่นั่งและคะแนน',
  settings: 'ตั้งค่าเกม', rounds: 'จำนวนรอบ', customRounds: 'จำนวนรอบ (1–{max})', custom: 'กำหนดเอง', mode: 'คำถาม', mode_ai: 'ให้ AI ตั้ง', mode_custom: 'ผู้เล่นเขียนเอง', mode_mixed: 'คนตั้งโจทย์เลือกเอง',
  aiOff: 'เซิร์ฟเวอร์นี้ยังไม่ได้เชื่อมต่อ AI จึงใช้คำถามจากคลังในเกมแทน',
  gameLang: 'ภาษาของคำถาม', category: 'หมวด', difficulty: 'ความยาก', guessTimer: 'เวลาทาย', betTimer: 'เวลาลงหมาก', noLimit: 'ไม่จำกัด', seconds: '{n} วินาที',
  selfBet: 'ลงหมากให้คำทายของตัวเองได้', publicBets: 'ให้ทุกคนเห็นหมากระหว่างลง', yes: 'ใช่', no: 'ไม่',
  rotation: 'ลำดับคนตั้งโจทย์', shuffle: 'สุ่มลำดับ', pastGames: 'เกมก่อนหน้าในห้องนี้', pastGame: '{n} รอบ ผู้ชนะ: {name}',

  cat_random: 'คละหมวด', cat_general: 'ความรู้ทั่วไป', cat_history: 'ประวัติศาสตร์', cat_geography: 'ภูมิศาสตร์', cat_science: 'วิทยาศาสตร์', cat_technology: 'เทคโนโลยี', cat_sports: 'กีฬา', cat_entertainment: 'บันเทิง', cat_food: 'อาหาร', cat_lifestyle: 'ไลฟ์สไตล์', cat_business: 'ธุรกิจ', cat_art: 'ศิลปะและวัฒนธรรม',
  dif_mixed: 'คละระดับ', dif_easy: 'ง่าย', dif_normal: 'ปานกลาง', dif_hard: 'ยาก', dif_expert: 'เซียน',
  origin_ai: 'คำถามจาก AI', origin_bank: 'คลังคำถาม', origin_custom: 'คนตั้งโจทย์เขียนเอง',
  bank_not_configured: 'มาจากคลังคำถามในเกม ไม่ได้มาจาก AI', bank_unavailable: 'AI ตั้งคำถามไม่สำเร็จ ข้อนี้จึงมาจากคลังคำถามในเกม',

  roundOf: 'รอบ {n} จาก {total}', setterIs: 'คนตั้งโจทย์: {name}', youSet: 'คุณเป็นคนตั้งโจทย์', setter: 'ตั้งโจทย์',
  step_prepare: 'โจทย์', step_guessing: 'ทาย', step_betting: 'ลงหมาก', step_answer: 'เฉลย',
  prepWait: '{name} กำลังเลือกคำถาม', prepWaitSub: 'พร้อมเมื่อไหร่ได้ทายกันเลย', setterOffline: '{name} ออฟไลน์อยู่', house: 'ใช้คำถามจากคลังแทน', waitOrHost: 'หัวห้องกดเล่นต่อได้โดยไม่ต้องรอ',
  prepTitle: 'เลือกคำถามของคุณ', prepSub: 'มีแค่คุณที่เห็นหน้านี้ รอบนี้คุณไม่ต้องทายและไม่ต้องลงหมาก',
  tab_ai: 'คำถามจาก AI', tab_bank: 'ขอคำถาม', tab_write: 'เขียนเอง', tab_library: 'คำถามของฉัน',
  generate: 'ขอคำถาม', regenerate: 'ขอข้ออื่น', generating: 'กำลังคิดคำถาม…', keepSecret: 'อย่าเพิ่งบอกคำตอบใครจนกว่าจะเฉลย',
  preview: 'ดูตัวอย่าง', theySee: 'คนอื่นจะเห็น', onlyYou: 'มีแค่คุณที่เห็น', answer: 'คำตอบ', unit: 'หน่วย', explanation: 'คำอธิบาย', source: 'ที่มา', startRound: 'เริ่มรอบนี้', checkAnswer: 'ตรวจให้แน่ใจว่าคำตอบถูกก่อนเริ่ม',
  q_text: 'คำถาม', q_answer: 'คำตอบที่ถูก (ตัวเลข)', q_unit: 'หน่วย (ไม่บังคับ)', q_category: 'หมวด (ไม่บังคับ)', q_difficulty: 'ความยาก (ไม่บังคับ)', q_explanation: 'คำอธิบาย (ไม่บังคับ)', q_source: 'ที่มา (ไม่บังคับ)', q_tags: 'แท็ก คั่นด้วย ; (ไม่บังคับ)', q_integer: 'ให้ทายเป็นจำนวนเต็มเท่านั้น', none: 'ไม่ระบุ', usePreview: 'ดูตัวอย่างคำถาม', saveToLibrary: 'บันทึกเป็นคำถามของฉัน', saved: 'บันทึกคำถามแล้ว', unitEx: 'เมตร ปี บาท…',

  yourGuess: 'คำทายของคุณ', lockGuess: 'ล็อกคำทาย', guessLocked: 'ล็อกคำทายแล้ว: {n}', wholeOnly: 'จำนวนเต็มเท่านั้น', guessHint: 'ใกล้ที่สุดโดยไม่เกินคำตอบชนะ ล็อกแล้วเปลี่ยนไม่ได้', flipSign: 'สลับบวกลบ',
  lockedCount: 'ล็อกแล้ว {n} จาก {total} คน', waitingFor: 'รอ {names}', locked: 'ล็อกแล้ว', thinking: 'กำลังคิด', setterWaits: 'เพื่อน ๆ กำลังทาย คำตอบคือ {n}', watchNote: 'คุณกำลังดูอยู่ จะได้เล่นในเกมถัดไป',
  endGuess: 'จบช่วงทายเลย', endGuessAsk: 'จบช่วงทายเลยไหม? คำทายที่พิมพ์ไว้แต่ยังไม่ล็อกจะถูกนับและติดป้ายว่าล็อกอัตโนมัติ ใครยังไม่พิมพ์จะไม่มีคำทายในรอบนี้', reopen: 'ให้ {name} แก้คำทาย', hostTools: 'เครื่องมือหัวห้อง',
  revealTitle: 'เปิดคำทาย', openBetting: 'เริ่มลงหมาก', bettingSoon: 'อีกสักครู่จะเริ่มลงหมาก', autoLocked: 'ล็อกไม่ทัน', noGuess: 'ไม่มีคำทายจาก {names}',
  allTooHigh: 'ทายสูงเกินหมด', allTooHighSub: 'ชนะเมื่อคำตอบต่ำกว่าทุกคำทาย',
  betTitle: 'ลงหมากของคุณ', betSub: 'แตะคำทายเพื่อลงหมาก เหลืออีก {n} ตัว', betNone: 'ลงครบแล้ว แตะช่องอื่นเพื่อย้ายหมาก', lockBets: 'ล็อกหมาก', lockNoBets: 'ล็อกโดยไม่ลงหมาก', betsLocked: 'ล็อกหมากของคุณแล้ว', addMarker: 'ลงหมากที่ {slot}', takeMarker: 'หยิบคืน', ownSlot: 'คำทายของคุณเอง', noSelfBet: 'ลงให้คำทายตัวเองไม่ได้', setterBets: 'เพื่อน ๆ กำลังลงหมาก', endBet: 'จบช่วงลงหมากเลย', endBetAsk: 'จบช่วงลงหมากเลยไหม? หมากที่ลงไว้แล้วจะถูกล็อก',
  showTitle: 'ลงหมากครบแล้ว', showSub: '{name} จะเป็นคนเฉลย', revealAnswer: 'เฉลยคำตอบ',
  theAnswer: 'คำตอบคือ', winner: 'ชนะ', voidRound: 'ไม่มีใครทาย รอบนี้จึงไม่นับ', roundScores: 'คะแนนรอบนี้', s_markers: 'หมาก', s_owner: 'คำทายชนะ', s_exact: 'ตรงเป๊ะ', s_total: 'รวม', s_round: 'รอบนี้', setterSat: 'เป็นคนตั้งโจทย์', nextRound: 'รอบถัดไป', finishGame: 'ดูผลสุดท้าย', waitNext: 'รอ {name} ไปต่อ', nobodyScored: 'รอบนี้ไม่มีใครได้คะแนน',
  leaderboard: 'ตารางคะแนน', points: '{n} คะแนน', allGuesses: 'คำทายและหมากทั้งหมด',
  finalTitle: 'ผลสุดท้าย', wins: '{names} ชนะ!', winTie: '{names} ชนะร่วมกัน!', noWinner: 'เกมจบก่อนจะได้เล่นครบหนึ่งรอบ', rematch: 'เล่นอีกครั้ง', waitRematch: 'รอ {name} เริ่มเกมใหม่', perRound: 'คะแนนแต่ละรอบ', summary: 'สรุปเกม', f_winning: 'คำทายที่ชนะ', f_exact: 'ทายตรงเป๊ะ', f_bets: 'หมากที่ชนะ',

  libTitle: 'คำถามของฉัน', libSub: 'เก็บไว้บนเซิร์ฟเวอร์นี้และผูกกับเบราว์เซอร์นี้ ส่งออกไฟล์เก็บไว้เพื่อสำรองหรือย้ายเครื่อง', libEmpty: 'ยังไม่มีคำถาม เพิ่มเองหรือนำเข้าจากไฟล์ได้', libNone: 'ไม่พบคำถามที่ค้นหา', add: 'เพิ่มคำถาม', edit: 'แก้ไข', duplicate: 'ทำสำเนา', del: 'ลบ', delAsk: 'ลบคำถามนี้? ลบแล้วกู้คืนไม่ได้', search: 'ค้นหา', importFile: 'นำเข้า CSV หรือ JSON', exportCsv: 'ส่งออก CSV', exportJson: 'ส่งออก JSON', imported: 'นำเข้า {n} ข้อ ข้าม {bad} ข้อ', importBad: 'อ่านไฟล์ไม่ได้ ใช้ CSV ที่มีคอลัมน์ question และ answer หรือไฟล์ JSON', use: 'ใช้ข้อนี้', showAnswer: 'ดูคำตอบ', hideAnswer: 'ซ่อนคำตอบ', deleted: 'ลบคำถามแล้ว',

  e_NAME_INVALID: 'ใส่ชื่อยาว 1–20 ตัวอักษร', e_NAME_TAKEN: 'มีคนในห้องใช้ชื่อนี้แล้ว', e_ROOM_FULL: 'ห้องนี้เต็มแล้ว', e_ROOM_NOT_FOUND: 'ไม่พบห้องที่ใช้รหัสนี้ ตรวจสอบแล้วลองใหม่', e_SESSION_INVALID: 'ที่นั่งของคุณในห้องนี้หมดอายุแล้ว เข้าร่วมใหม่ได้เลย', e_TOO_FAST: 'ลองถี่เกินไป รอสักครู่', e_SERVER_FULL: 'เซิร์ฟเวอร์เต็มอยู่ ลองใหม่ภายหลัง', e_NEED_PLAYERS: 'ต้องมีผู้เล่นออนไลน์อย่างน้อย 3 คน', e_QUESTION_TEXT: 'เขียนคำถามก่อน', e_QUESTION_ANSWER: 'คำตอบต้องเป็นตัวเลข', e_GUESS_INVALID: 'ใส่ตัวเลข', e_GUESS_INTEGER: 'ใส่จำนวนเต็ม', e_BET_SELF: 'เกมนี้ลงหมากให้คำทายตัวเองไม่ได้', e_OFFLINE: 'ยังไม่ได้เชื่อมต่อ ลองใหม่อีกครั้ง', e_OTHER: 'ทำรายการไม่สำเร็จ ลองใหม่อีกครั้ง', e_LIMIT: 'รายการคำถามเต็มแล้ว (500 ข้อ)',
};

const DICT = { en, th };
let lang: Lang = ((): Lang => {
  const saved = localStorage.getItem('taorai.lang');
  if (saved === 'th' || saved === 'en') return saved;
  return navigator.language.toLowerCase().startsWith('th') ? 'th' : 'en';
})();
const listeners = new Set<() => void>();
document.documentElement.lang = lang;

export function setLang(next: Lang): void {
  lang = next;
  localStorage.setItem('taorai.lang', next);
  document.documentElement.lang = next;
  for (const f of listeners) f();
}

export type T = (key: Key, vars?: Record<string, string | number>) => string;

export function translate(key: Key, vars?: Record<string, string | number>): string {
  return DICT[lang][key].replace(/\{(\w+)\}/g, (m, k: string) => String(vars?.[k] ?? m));
}
export const errorText = (code: string): string => translate((`e_${code}` in en ? `e_${code}` : 'e_OTHER') as Key);

export function useLang(): { lang: Lang; t: T } {
  const current = useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => lang);
  return { lang: current, t: translate };
}
