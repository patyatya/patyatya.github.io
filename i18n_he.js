// Hebrew interface (loaded before i18n.js). Keys are the English UI strings, same as RU in i18n.js.
const HE = {
  // ---- common ----
  'Sign in': 'כניסה', 'Sign up': 'הרשמה', 'Sign out': 'יציאה', 'Loading...': 'טוען...',
  'Something went wrong: ': 'משהו השתבש: ', 'Hi, ': 'שלום, ', 'My quills': 'הנוצות שלי',
  'Save': 'שמירה', 'unknown': 'לא ידוע',

  // ---- static page (index.html) ----
  'Click the button to enter the literary club': 'לחצו על הכפתור כדי להיכנס למועדון הספרותי',
  'ratings · publications · reviews': 'דירוגים · פרסומים · ביקורות',
  'A small literary club. Write, read, rate.': 'מועדון ספרותי קטן. כתבו, קראו, דרגו.',
  'Read it': 'לקריאה', 'Welcome to Patyatya': 'ברוכים הבאים ל-Patyatya',
  'Ratings': 'דירוגים', 'Contests': 'תחרויות', 'Reviews wanted': 'מחכים לביקורות', 'FAQ & About': 'שאלות ותשובות',
  '+ Publish a work': '+ פרסום יצירה', 'Latest comments': 'תגובות אחרונות',
  '🏆 Contest of the month': '🏆 תחרות החודש', 'Take part →': 'להשתתפות →',
  'New authors': 'כותבים חדשים', 'Most read': 'הנקראים ביותר', 'New collections': 'קבצים חדשים',
  '© 2026 Patyatya · a small literary club ·': '© 2026 Patyatya · מועדון ספרותי קטן ·',
  'How ratings work': 'איך עובד הדירוג',

  // ---- genres and topics ----
  'Poetry': 'שירה', 'Prose': 'פרוזה', 'Essay': 'מסה', 'Humor': 'הומור', 'Other': 'אחר',
  'Love': 'אהבה', 'Nature': 'טבע', 'City': 'עיר', 'Life': 'חיים', 'Philosophy': 'פילוסופיה',
  'Faith': 'אמונה', 'War': 'מלחמה', 'Fantasy': 'פנטזיה', 'Childhood': 'ילדות',

  // ---- contest themes (from the database) ----
  'City lyrics': 'שירת העיר',
  'Poems and prose about the city: streets, trams, windows, crowds and loneliness.': 'שירה ופרוזה על העיר: רחובות, חשמליות, חלונות, המון אדם ובדידות.',
  'Winter tales': 'סיפורי חורף',
  'Snow, cold, warm kitchens, long nights and small winter miracles.': 'שלג, קור, מטבחים חמימים, לילות ארוכים וניסים קטנים של חורף.',
  'Love lyrics': 'שירי אהבה',
  'Love in all its forms: first, lost, quiet, impossible, everyday.': 'אהבה על כל צורותיה: ראשונה, אבודה, שקטה, בלתי אפשרית, יומיומית.',
  'Spring awakening': 'התעוררות האביב',
  'Thaw, first green, new beginnings, hope after a long winter.': 'הפשרה, ירוק ראשון, התחלות חדשות, תקווה אחרי חורף ארוך.',
  "Memories, games, grandparents, the world seen through a child's eyes.": 'זיכרונות, משחקים, סבים וסבתות, העולם דרך עיניו של ילד.',
  'Landscape lyrics': 'שירת נוף',
  'Nature and landscapes: fields, forests, rivers, sky and the seasons.': 'טבע ונופים: שדות, יערות, נהרות, שמיים ועונות השנה.',
  'Dreams and night': 'חלומות ולילה',
  'Night, dreams, insomnia, stars and what we see with closed eyes.': 'לילה, חלומות, נדודי שינה, כוכבים ומה שאנחנו רואים בעיניים עצומות.',
  'The sea': 'הים',
  'Sea, shore, ships, waves, distance and waiting.': 'ים, חוף, ספינות, גלים, מרחק והמתנה.',
  'Roads and journeys': 'דרכים ומסעות',
  'Trains, roads, departures, arrivals and the people we meet on the way.': 'רכבות, דרכים, יציאות, הגעות והאנשים שפוגשים בדרך.',
  'Memory': 'זיכרון',
  'What we remember and what we forget: people, places, old photographs.': 'מה שאנחנו זוכרים ומה שאנחנו שוכחים: אנשים, מקומות, תצלומים ישנים.',
  'Autumn': 'סתיו',
  'Leaves, rain, harvest, farewell and the quiet beauty of decline.': 'עלים, גשם, קציר, פרידה והיופי השקט של הקמילה.',
  'Time and eternity': 'זמן ונצח',
  'Clocks, ages, the moment and the eternal, what stays and what passes.': 'שעונים, דורות, הרגע והנצחי, מה שנשאר ומה שחולף.',

  // ---- authors page ----
  'Search authors by name': 'חיפוש כותבים לפי שם', 'Fame': 'מוניטין', 'Readers’ sympathy': 'אהדת הקוראים',
  'Name': 'שם', 'Date joined': 'תאריך הצטרפות', 'Authors': 'כותבים', 'Publications': 'פרסומים',
  'Fresh publications': 'פרסומים חדשים', 'All publications →': 'כל הפרסומים →',
  'Readers’ sympathies': 'אהדת הקוראים', 'How ratings work →': 'איך עובד הדירוג →', 'Sort:': 'מיון:',
  '📣 Announcements': '📣 קידומים', ' · announce yours for 30 🪶': ' · קדמו את שלכם תמורת 30 🪶',
  'Nothing yet': 'עדיין אין כלום', 'No ratings yet': 'עדיין אין דירוגים', 'No authors found.': 'לא נמצאו כותבים.',
  '{list} in the list': 'ברשימה: {list}', 'born {y}': 'שנת לידה {y}', 'fame points': 'נקודות מוניטין',

  // ---- publications ----
  'Search by title': 'חיפוש לפי כותרת', 'All topics': 'כל הנושאים', 'About {topic}': 'על {topic}',
  'Newest': 'החדשים ביותר', 'Top rated': 'המדורגים ביותר', 'Most discussed': 'המדוברים ביותר', 'All genres': 'כל הסוגות',
  'No publications here yet.': 'עדיין אין כאן פרסומים.', 'Publish the first one': 'פרסמו את הראשון',
  '🏆 Contest entry': '🏆 בתחרות', '✍ Asks for reviews': '✍ מבקש ביקורות', 'Not rated yet': 'עדיין ללא דירוג',
  '{n} 🪶 for a review': '{n} 🪶 לביקורת', '{left} left': 'נותרו: {left}',

  // ---- one work ----
  'This work does not exist (maybe it was deleted).': 'היצירה הזאת לא קיימת (אולי היא נמחקה).',
  'Readers: ': 'קוראים: ', ' to rate this work': ' כדי לדרג את היצירה',
  'You cannot rate your own work': 'אי אפשר לדרג יצירה שלכם', '{i} of 5': '{i} מתוך 5',
  'Thank you!': 'תודה!', 'Your rating: ': 'הדירוג שלכם: ',
  '✍ Stop asking for reviews': '✍ להפסיק לבקש ביקורות', '✍ Ask for reviews': '✍ לבקש ביקורות',
  'Paid reviewers: ': 'קיבלו תגמול: ', 'Reward: {n} 🪶 per review': 'תגמול: {n} 🪶 לביקורת',
  ' · {q} 🪶 frozen, {left} left ': ' · {q} 🪶 מוקפאות, נותרו: {left} ',
  '{n} 🪶 returned to you': '{n} 🪶 חזרו אליכם', 'Cancel and get the rest back': 'ביטול והחזרת היתרה',
  'Add a reward for reviews: ': 'הוספת תגמול על ביקורות: ', ' 🪶 for each of ': ' 🪶 לכל אחת מתוך ', ' reviews = ': ' ביקורות = ',
  'Offer': 'להציע',
  'The quills are frozen now. Each reader gets the reward once, for a review of 40+ characters. You can cancel any time and get the rest back.':
    'הנוצות מוקפאות מיד. כל קורא מקבל את התגמול פעם אחת, על ביקורת של 40 תווים ומעלה. אפשר לבטל בכל רגע ולקבל בחזרה את היתרה.',
  ' · You already got your reward here. Thank you!': ' · כבר קיבלתם כאן תגמול. תודה!',
  ' · Write a review of 40+ characters below and get it automatically.': ' · כתבו למטה ביקורת של 40 תווים ומעלה, והתגמול יגיע אוטומטית.',
  '📣 Announce on the main page (30 🪶)': '📣 קידום בעמוד הראשי (30 🪶)', '📣 Announced until {d}': '📣 בקידום עד {d}',
  'Spend 30 quills to show this work on the main page for 24 hours?': 'להוציא 30 נוצות כדי להציג את היצירה בעמוד הראשי למשך 24 שעות?',
  '✎ Edit': '✎ עריכה', '🗑 Delete': '🗑 מחיקה',
  'Delete this work forever? Its comments and ratings will be deleted too.': 'למחוק את היצירה לצמיתות? גם התגובות והדירוגים שלה יימחקו.',
  'No comments yet. Be the first!': 'עדיין אין תגובות. היו הראשונים!', 'reply': 'השבה', 'delete': 'מחיקה',
  'Delete this comment? The replies to it will be deleted too.': 'למחוק את התגובה? גם התשובות אליה יימחקו.',
  'Reply to {name}...': 'תשובה ל-{name}...', 'Write a comment...': 'כתבו תגובה...',
  'Send reply': 'שליחת תשובה', 'Send comment': 'שליחה', ' to leave a comment.': ' כדי להשאיר תגובה.',
  '← All publications': '← כל הפרסומים', '🏆 Contest entry, {m}': '🏆 בתחרות, {m}',
  '✍ The author asks for reviews': '✍ הכותב מבקש ביקורות', 'Comments': 'תגובות',

  // ---- author page ----
  'Author not found.': 'הכותב לא נמצא.', 'Winner': 'זוכה',
  '🏆 Review champion, {m}': '🏆 אלוף הביקורות, {m}', '🏆 Contest winner, {m}': '🏆 זוכה התחרות, {m}',
  '{c} that week': '{c} באותו שבוע', '💬 Commentator of the week, {w}': '💬 המגיב של השבוע, {w}',
  'A few kind words (optional)': 'כמה מילים טובות (לא חובה)', '🎁 Give ': '🎁 להעניק ', ' 🪶 to {name}': ' 🪶 ל-{name}',
  'Give at least 1 quill': 'יש להעניק לפחות נוצה אחת', 'Give {n} quills to {name}?': 'להעניק {n} 🪶 ל-{name}?',
  '{n} 🪶 sent. {name} will see your gift in the wallet.': '{n} 🪶 נשלחו. {name} יראו את המתנה בארנק.',
  'Give': 'להעניק', '🎁 Give quills': '🎁 להעניק נוצות',
  'No collections yet. Gather your works into a small book.': 'עדיין אין קבצים. אספו את היצירות שלכם לספר קטן.',
  'No collections yet.': 'עדיין אין קבצים.', 'member since {d}': 'באתר מאז {d}',
  'in rating': 'בדירוג', 'sympathy': 'אהדה', 'works': 'יצירות',
  'Edit my profile': 'עריכת הפרופיל', '+ New work': '+ יצירה חדשה', '+ New collection': '+ קובץ חדש',
  'Tell readers about yourself: click “Edit my profile”.': 'ספרו לקוראים על עצמכם: לחצו על “עריכת הפרופיל”.',
  'Collections': 'קבצים', 'Works': 'יצירות', 'No works yet.': 'עדיין אין יצירות.',

  // ---- write / edit ----
  'Publish a work': 'פרסום יצירה', 'Sign in to publish your poems and stories.': 'היכנסו כדי לפרסם את השירים והסיפורים שלכם.',
  'You can edit only your own works.': 'אפשר לערוך רק יצירות שלכם.', '(no topic)': '(ללא נושא)',
  '🏆 You already entered the contest “{t}” this month.': '🏆 החודש כבר השתתפתם בתחרות “{t}”.',
  '🏆 Submit to the contest of the month: “{t}”': '🏆 הגשה לתחרות החודש: “{t}”',
  ' One entry per author per month.': ' יצירה אחת לכל כותב בחודש.',
  'Reward for the review (optional): ': 'תגמול על ביקורת (לא חובה): ',
  'The first reader who writes a review of 40+ characters gets these quills. Until then they are frozen; you can cancel on the work page.': 'הנוצות יינתנו לקורא הראשון שיכתוב ביקורת של יותר מ-40 תווים. עד אז הן מוקפאות; אפשר לבטל בעמוד היצירה.', '· change it on the work page.': '· אפשר לשנות בעמוד היצירה.',
  'The work is saved, but the review quills were not offered: {e}': 'היצירה נשמרה, אבל הנוצות לביקורות לא הוצעו: {e}',
  'Save changes': 'שמירת השינויים', 'Publish': 'פרסום', 'Edit work': 'עריכת יצירה',
  'Title': 'כותרת', 'Genre': 'סוגה', 'Topic: what is it about?': 'נושא: על מה זה?', 'Text': 'טקסט',
  '✍ Ask for reviews: show this work in “Reviews wanted” so readers comment on it':
    '✍ לבקש ביקורות: להציג את היצירה במדור “מחכים לביקורות” כדי שקוראים יגיבו עליה',

  // ---- contests ----
  'This month': 'החודש', 'Contest': 'תחרות',
  'Contest of the month · {m} · {left} left': 'תחרות החודש · {m} · נותרו: {left}',
  'Contest · {m} · finished': 'תחרות · {m} · הסתיימה',
  'Take part: publish your entry': 'להשתתפות: פרסמו את היצירה שלכם', '🏆 Leaderboard': '🏆 טבלת המשתתפים',
  'Readers vote with stars. Score = average stars with two extra “3-star” votes, so a single 5 does not win at once.':
    'הקוראים מצביעים בכוכבים. הציון = ממוצע הכוכבים עם שני קולות נוספים של “3 כוכבים”, כדי שציון 5 בודד לא יכריע מיד.',
  'no votes yet': 'עדיין אין קולות', 'No entries yet. Be the first!': 'עדיין אין יצירות. היו הראשונים!',
  'Nobody took part this month.': 'החודש אף אחד לא השתתף.', '✍ Review champion': '✍ אלוף הביקורות',
  'Who wrote the most reviews this month (comments of 40+ characters on works of other authors).':
    'מי כתב הכי הרבה ביקורות החודש (תגובות של 40 תווים ומעלה על יצירות של כותבים אחרים).',
  'No reviews yet.': 'עדיין אין ביקורות.', 'Past contests': 'תחרויות קודמות', 'no winner': 'ללא זוכה',
  '💬 Commentator of the week · 200 🪶': '💬 המגיב של השבוע · 200 🪶',
  'Every week (Monday to Sunday, Moscow time) the member with the most comments of 40+ characters on other authors’ works gets 200 quills automatically. Replies count too. This week: {w}, {left} left.':
    'בכל שבוע (משני עד ראשון, לפי שעון מוסקבה) החבר עם הכי הרבה תגובות של 40 תווים ומעלה על יצירות של כותבים אחרים מקבל אוטומטית 200 נוצות. גם תשובות נספרות. השבוע: {w}, נותרו: {left}.',
  ' · leads now': ' · מוביל כרגע', 'No comments this week yet. Be the first!': 'השבוע עדיין אין תגובות. היו הראשונים!',
  'Past winners: ': 'זוכים קודמים: ',

  // ---- wallet ----
  'Earn quills': 'איך מרוויחים', 'Spend quills': 'על מה מוציאים',
  '+10 · publish a work (up to 5 a day)': '+10 · פרסום יצירה (עד 5 ביום)',
  '+5 · write a review: 40+ characters on another author’s work (up to 10 a day)': '+5 · כתיבת ביקורת: 40 תווים ומעלה על יצירה של כותב אחר (עד 10 ביום)',
  '+100 · win a contest of the month': '+100 · זכייה בתחרות החודש',
  '+200 · be the commentator of the week (see “Contests”)': '+200 · להיות המגיב של השבוע (ראו “תחרויות”)',
  '+a gift · other members can give you quills': '+מתנה · חברים אחרים יכולים להעניק לכם נוצות',
  '+the reward · review a work marked (see “Reviews wanted”)': '+התגמול · ביקורת על יצירה המסומנת ב-(ראו “מחכים לביקורות”)',
  '30 · announce your work on the main page for 24 hours': '30 · קידום היצירה שלכם בעמוד הראשי למשך 24 שעות',
  'any price · pay readers for reviews of your work (open the work, “Pay for reviews”)': 'כל מחיר · תשלום לקוראים על ביקורות ליצירה שלכם (פתחו את היצירה, “תשלום על ביקורות”)',
  'any amount · give quills to another member (open their page, “Give quills”)': 'כל סכום · להעניק נוצות לחבר אחר (פתחו את העמוד שלו, “להעניק נוצות”)',
  'Open your work and click “Announce on the main page”.': 'פתחו את היצירה שלכם ולחצו על “קידום בעמוד הראשי”.',
  '🪶 Quills': '🪶 נוצות', 'Sign in to collect quills.': 'היכנסו כדי לאסוף נוצות.',
  'Published a work': 'פורסמה יצירה', 'Deleted a work': 'נמחקה יצירה', 'Wrote a review': 'נכתבה ביקורת',
  'Deleted a review': 'נמחקה ביקורת', 'Announced a work': 'קידום יצירה', 'Gift from the administration': 'מתנה מהנהלת האתר',
  'Offered quills for reviews (frozen)': 'תגמול על ביקורות (מוקפא)', 'Unused review quills came back': 'נוצות שלא נוצלו על ביקורות חזרו',
  'Reward for a requested review': 'תגמול על ביקורת מבוקשת', 'Deleted a paid review': 'נמחקה ביקורת בתשלום',
  '🎁 Gift to {name}': '🎁 מתנה ל-{name}', '🎁 Gift from {name}': '🎁 מתנה מ-{name}', 'a former member': 'חבר לשעבר',
  'Review champion, {m}': 'אלוף הביקורות, {m}', 'Contest winner, {m}': 'זוכה התחרות, {m}',
  '💬 Commentator of the week, {w} ({c})': '💬 המגיב של השבוע, {w} ({c})',
  'The site’s own currency. You cannot buy it: only earn it by writing and reading.': 'המטבע של האתר. אי אפשר לקנות אותו, רק להרוויח: בכתיבה ובקריאה.',
  '📣 My announcements now': '📣 הקידומים שלי כרגע', 'until {d}': 'עד {d}', 'work': 'יצירה', 'History': 'היסטוריה',
  'Nothing yet. Publish a work or write a review to get your first quills.': 'עדיין ריק. פרסמו יצירה או כתבו ביקורת כדי לקבל את הנוצות הראשונות.',

  // ---- reviews wanted ----
  '✍ Reviews wanted': '✍ מחכים לביקורות',
  'These authors ask readers for honest reviews. Works marked pay quills for a review of 40+ characters, and the best pay comes first. Then the works with the fewest comments. To ask for reviews yourself, open your work: click “Ask for reviews” for free, or offer quills under “Pay for reviews”.':
    'הכותבים האלה מבקשים מהקוראים ביקורות כנות. יצירות המסומנות ב-משלמות נוצות על ביקורת של 40 תווים ומעלה, והמשלמות הכי הרבה מופיעות ראשונות. אחריהן באות היצירות עם הכי מעט תגובות. כדי לבקש ביקורות בעצמכם, פתחו את היצירה שלכם: לחצו על “לבקש ביקורות” בחינם, או הציעו נוצות ב-“תשלום על ביקורות”.',
  'Nobody asks for reviews right now.': 'כרגע אף אחד לא מבקש ביקורות.',

  // ---- collections ----
  'Collection not found.': 'הקובץ לא נמצא.', 'Collection': 'קובץ',
  'Delete this collection? The works themselves stay.': 'למחוק את הקובץ? היצירות עצמן יישארו.',
  'Contents': 'תוכן העניינים', 'This collection is empty.': 'הקובץ הזה ריק.', 'New collection': 'קובץ חדש',
  'Sign in to make collections of your works.': 'היכנסו כדי ליצור קבצים מהיצירות שלכם.',
  'You can edit only your own collections.': 'אפשר לערוך רק קבצים שלכם.',
  'Publish some works first, then gather them into a collection.': 'קודם פרסמו כמה יצירות, ואז אספו אותן לקובץ.',
  'Save collection': 'שמירת הקובץ', 'Create collection': 'יצירת קובץ', 'Edit collection': 'עריכת קובץ',
  'Title of the collection': 'שם הקובץ', 'A few words about it (optional)': 'כמה מילים עליו (לא חובה)',
  'Choose works. The order you click them in is the order in the book.': 'בחרו יצירות. הסדר שבו תלחצו עליהן הוא הסדר שלהן בספר.',

  // ---- profile and sign in ----
  'My profile': 'הפרופיל שלי', 'Sign in to edit your profile.': 'היכנסו כדי לערוך את הפרופיל.',
  'https://... (a link to a picture)': 'https://... (קישור לתמונה)', 'Name (shown to readers)': 'שם (מוצג לקוראים)',
  'Year of birth (optional)': 'שנת לידה (לא חובה)', 'City (optional)': 'עיר (לא חובה)', 'About me': 'עליי',
  'Avatar: a link to a picture (optional; empty = a letter)': 'תמונת פרופיל: קישור לתמונה (לא חובה; אם ריק, תוצג אות)',
  'Your name (shown on your works)': 'השם שלכם (יוצג על היצירות שלכם)', 'Email': 'אימייל',
  'Password (at least 6 characters)': 'סיסמה (לפחות 6 תווים)', 'Create account': 'יצירת חשבון',
  'Almost done! Check your email and click the link to confirm.': 'כמעט סיימנו! בדקו את האימייל ולחצו על הקישור לאישור.',

  // ---- sidebars and banner ----
  'Nobody asks right now': 'כרגע אף אחד לא מבקש', 'No collections yet': 'עדיין אין קבצים',
  'joined {d}': 'איתנו מאז {d}', 'Nobody yet': 'עדיין אף אחד', 'on ': 'על ', 'a work': 'יצירה',
  'No comments yet': 'עדיין אין תגובות', '📣 Announcement': '📣 קידום', 'Publication': 'פרסום',

  // ---- FAQ ----
  'Patyatya is a small literary club. Anyone can read. Members publish poems and stories, rate each other and leave comments.':
    'Patyatya הוא מועדון ספרותי קטן. כל אחד יכול לקרוא. החברים מפרסמים שירים וסיפורים, מדרגים זה את זה ומשאירים תגובות.',
  'How do I join?': 'איך מצטרפים?',
  'Click “Sign up”, enter your name, email and a password, then click the link in the email we send you.':
    'לחצו על “הרשמה”, הזינו שם, אימייל וסיסמה, ואז לחצו על הקישור במייל שנשלח אליכם.',
  'What are fame points?': 'מה הן נקודות מוניטין?',
  'Fame = all stars your works received + 1 point for every comment on your works + 3 points for every published work. The authors list is sorted by fame.':
    'מוניטין = כל הכוכבים שהיצירות שלכם קיבלו + נקודה אחת על כל תגובה ליצירות שלכם + 3 נקודות על כל יצירה שפורסמה. רשימת הכותבים ממוינת לפי מוניטין.',
  'What is sympathy?': 'מה היא אהדה?',
  'Sympathy is the average star score (1 to 5) of all ratings of your works.': 'אהדה היא ממוצע הכוכבים (מ-1 עד 5) של כל הדירוגים של היצירות שלכם.',
  'Can I rate my own work?': 'אפשר לדרג יצירה שלי?',
  'No. You can rate only works of other authors, one rating per work. You can change your rating later.':
    'לא. אפשר לדרג רק יצירות של כותבים אחרים, דירוג אחד לכל יצירה. אפשר לשנות את הדירוג מאוחר יותר.',
  'What are contests?': 'מה הן התחרויות?',
  'Every month there is a new theme (see “Contests”). When you publish a work, tick “Submit to the contest of the month”. One entry per author per month. Readers vote with stars. The winner is found automatically when the month ends (Moscow time) and gets a 🏆 badge on the author page.':
    'בכל חודש יש נושא חדש (ראו “תחרויות”). כשאתם מפרסמים יצירה, סמנו “הגשה לתחרות החודש”. יצירה אחת לכל כותב בחודש. הקוראים מצביעים בכוכבים. הזוכה נקבע אוטומטית בסוף החודש (לפי שעון מוסקבה) ומקבל תג 🏆 בעמוד הכותב.',
  'What is the review champion?': 'מי הוא אלוף הביקורות?',
  'A second monthly contest: whoever writes the most reviews wins. Only comments of 40+ characters on works of other authors count.':
    'תחרות חודשית שנייה: מי שכותב הכי הרבה ביקורות זוכה. נספרות רק תגובות של 40 תווים ומעלה על יצירות של כותבים אחרים.',
  'What are topics?': 'מה הם נושאים?',
  'A topic says what a work is about: love, nature, the city and so on. You can find all works on one topic in “Publications”.':
    'הנושא אומר על מה היצירה: על אהבה, על טבע, על העיר וכן הלאה. את כל היצירות בנושא אחד אפשר למצוא ב-“פרסומים”.',
  'How do I get reviews?': 'איך מקבלים ביקורות?',
  'Open your work and click “Ask for reviews” (or tick the box when you publish). Your work appears in “Reviews wanted”, where readers look for works to comment on.':
    'פתחו את היצירה שלכם ולחצו על “לבקש ביקורות” (או סמנו את התיבה בזמן הפרסום). היצירה תופיע במדור “מחכים לביקורות”, שם קוראים מחפשים יצירות להגיב עליהן.',
  'What is a collection?': 'מה הוא קובץ?',
  'A small book made of your works. On your author page click “+ New collection”, give it a title and choose works in the order you like.':
    'ספר קטן מהיצירות שלכם. בעמוד הכותב שלכם לחצו על “+ קובץ חדש”, תנו לו שם ובחרו יצירות בסדר שאתם רוצים.',
  'What are quills 🪶?': 'מה הן נוצות 🪶?',
  'The site’s own currency. You get +10 for a publication (up to 5 a day), +5 for a review of 40+ characters on another author’s work (up to 10 a day) and +100 for a contest win. If you delete your work or your review, its quills are taken back. Spend 30 quills to show your work in “Announcements” on the main page and in the header banner for 24 hours.':
    'המטבע של האתר. מקבלים +10 על פרסום (עד 5 ביום), +5 על ביקורת של 40 תווים ומעלה על יצירה של כותב אחר (עד 10 ביום) ו-+100 על זכייה בתחרות. אם מוחקים יצירה או ביקורת, הנוצות שהתקבלו עליהן נלקחות בחזרה. תמורת 30 נוצות היצירה שלכם תוצג ב-“קידומים” בעמוד הראשי ובבאנר שבראש העמוד למשך 24 שעות.',
  'What is the commentator of the week?': 'מי הוא המגיב של השבוע?',
  'Every week, from Monday to Sunday (Moscow time), we count the comments of 40+ characters on works of other authors. Replies count too. The member with the most comments gets 200 quills automatically when the week ends. If two members have the same number, the one who started earlier that week wins. See the current race on the “Contests” page.':
    'בכל שבוע, משני עד ראשון (לפי שעון מוסקבה), אנחנו סופרים את התגובות של 40 תווים ומעלה על יצירות של כותבים אחרים. גם תשובות נספרות. החבר עם הכי הרבה תגובות מקבל אוטומטית 200 נוצות בסוף השבוע. אם לשני חברים יש אותו מספר, זוכה מי שהתחיל מוקדם יותר באותו שבוע. את המרוץ הנוכחי אפשר לראות בעמוד “תחרויות”.',
  'Can I give quills to someone?': 'אפשר להעניק נוצות למישהו?',
  'Yes. Open the member’s page and click “Give quills”. Choose the amount and add a few kind words if you like. The quills move at once, and the gift cannot be taken back. Only you and the receiver see the gift in your wallets.':
    'כן. פתחו את העמוד של החבר ולחצו על “להעניק נוצות”. בחרו סכום והוסיפו כמה מילים טובות אם תרצו. הנוצות עוברות מיד, ואי אפשר לקחת את המתנה בחזרה. רק אתם והמקבל רואים את המתנה בארנקים שלכם.',
  'Can I pay for reviews?': 'אפשר לשלם על ביקורות?',
  'Yes. Open your work and fill in “Pay for reviews”: how many quills for one review and how many reviews you want. The whole sum is frozen at once. Every reader who writes a review of 40+ characters gets the reward automatically, once per work. When the reviews are used up, the offer closes. You can cancel any time and get the unused quills back. If a reviewer deletes a paid review, the reward goes back to you.':
    'כן. פתחו את היצירה שלכם ומלאו את “תשלום על ביקורות”: כמה נוצות לביקורת אחת וכמה ביקורות אתם רוצים. כל הסכום מוקפא מיד. כל קורא שכותב ביקורת של 40 תווים ומעלה מקבל את התגמול אוטומטית, פעם אחת לכל יצירה. כשהביקורות נגמרות, ההצעה נסגרת. אפשר לבטל בכל רגע ולקבל בחזרה את הנוצות שלא נוצלו. אם מבקר מוחק ביקורת שקיבל עליה תשלום, התגמול חוזר אליכם.',
  'Can I delete things?': 'אפשר למחוק דברים?',
  'Yes. You can edit or delete your works, and delete your comments. Authors can also delete comments under their own works.':
    'כן. אפשר לערוך או למחוק את היצירות שלכם, ולמחוק את התגובות שלכם. כותבים יכולים גם למחוק תגובות מתחת ליצירות שלהם.',

  // ---- messages from the server ----
  'Invalid login credentials': 'אימייל או סיסמה שגויים', 'Email not confirmed': 'האימייל עדיין לא אושר',
  'User already registered': 'המשתמש כבר רשום', 'Not enough quills': 'אין מספיק נוצות',
  'Not enough quills: an announcement costs 30': 'אין מספיק נוצות: קידום עולה 30', 'This work is already announced': 'היצירה הזאת כבר בקידום',
  'You cannot give quills to yourself': 'אי אפשר להעניק נוצות לעצמכם', 'Give at least 1 quill.': 'יש להעניק לפחות נוצה אחת.',
  'Please sign in first': 'קודם היכנסו', 'No such member': 'אין חבר כזה',
  'Reward per review must be from 1 to 1000 quills': 'התגמול לביקורת: מ-1 עד 1000 נוצות',
  'Number of reviews must be from 1 to 50': 'מספר הביקורות: מ-1 עד 50',
  'You can reply only to a comment on the same work': 'אפשר להשיב רק לתגובה על אותה יצירה',

  // ---- bouts-rimes ----
  'Bouts-rimés': 'בורימה', '🎭 Bouts-rimés': '🎭 בורימה', 'Very funny': 'מצחיק מאוד', 'Nice': 'נחמד', 'So-so': 'ככה ככה', 'Weak': 'חלש',
  'Sign in to vote': 'היכנסו כדי להצביע', 'You cannot rate your own bouts-rimés': 'אי אפשר לדרג בורימה שלכם',
  'Line {n}': 'שורה {n}',
  'Write the beginning of each line (up to 50 characters). The rhyme at the end is fixed.': 'כתבו את תחילת כל שורה (עד 50 תווים). החרוז בסוף השורה קבוע.',
  'You have not finished: fill in all four lines.': 'עוד לא סיימתם: מלאו את כל ארבע השורות.',
  'Forbidden characters: links, < >, quotes, @ # $ [ ] & ^': 'תווים אסורים: קישורים, < >, מירכאות, @ # $ [ ] & ^',
  'To publish your version, please sign in or sign up. Your lines are saved and will wait for you here.':
    'כדי לפרסם את הגרסה שלכם, היכנסו או הירשמו. השורות שלכם נשמרו ויחכו לכם כאן.',
  '✍ Write a poem': '✍ לכתוב שיר', '🎲 Other rhymes': '🎲 חרוזים אחרים', 'No rhymes yet.': 'עדיין אין חרוזים.',
  'Open the publishing form in a new tab, with this quatrain': 'פתיחת טופס הפרסום בכרטיסייה חדשה, עם הבית הזה',
  'Your version is added! +5 🪶': 'הגרסה שלכם נוספה! +5 🪶', 'Add': 'הוספה',
  'Swap the rhymes: 1st ↔ 3rd, 2nd ↔ 4th': 'החלפת חרוזים: 1 ↔ 3, 2 ↔ 4', '⇅ Swap': '⇅ החלפה', 'Close': 'סגירה',
  'Two pairs of rhymes, one word each (up to 12 letters). Example: палка, жалко · лодка, селедка.':
    'שני זוגות חרוזים, מילה אחת בכל אחד (עד 12 אותיות). דוגמה: חלון, בלון · שולחן, מלחן.',
  'First pair': 'זוג ראשון', 'Second pair': 'זוג שני',
  'You have not finished: fill in all four rhymes.': 'עוד לא סיימתם: מלאו את כל ארבעת החרוזים.',
  'A rhyme is one word, letters only.': 'חרוז הוא מילה אחת, אותיות בלבד.',
  'New rhymes are saved. Thank you! +3 🪶': 'החרוזים החדשים נשמרו. תודה! +3 🪶', 'Save rhymes': 'שמירת חרוזים',
  '✍ Add your version': '✍ הוסיפו גרסה משלכם', 'Sign in to add new rhymes': 'היכנסו כדי להוסיף חרוזים חדשים',
  'New rhymes are for authors: publish at least one work first.': 'חרוזים חדשים יכולים להוסיף רק כותבים: קודם פרסמו לפחות יצירה אחת.',
  '➕ New rhymes': '➕ חרוזים חדשים', '🎲 Choose rhymes': '🎲 בחירת חרוזים', 'End game': 'סיום המשחק',
  'Words per line: ': 'מילים בשורה: ', 'Hints look at: ': 'ההצעות מתחשבות ב: ',
  '1 previous word': 'מילה אחת קודמת', '2 previous words': 'שתי מילים קודמות',
  'Under each line: ● you wrote, x still to write, ◆ the rhyme word. Tab or ← takes the pale word, or click a hint below.':
    'מתחת לכל שורה: ● מה שכתבתם, x מה שנשאר לכתוב, ◆ מילת החריזה. Tab או ← מוסיפים את המילה החיוורת, או לחצו על הצעה למטה.',
  'Bouts-rimés: {w}': 'בורימה: {w}', '📖 Publish': '📖 פרסום', 'Publish this quatrain as a work on your page': 'לפרסם את הבית הזה כיצירה בעמוד שלכם',
  'Sign in to publish.': 'היכנסו כדי לפרסם.', 'Write a title.': 'כתבו כותרת.',
  '{n} left': 'עוד {n}', '{n} too many': '{n} יותר מדי', 'Syllables per line: ': 'הברות בשורה: ',
  'Under each line: ● you wrote, x still to write, ◆ the rhyme word. Try to make every line end with ✓. Tab or → takes the pale word, or click a hint below.':
    'מתחת לכל שורה: ● מה שכתבתם, x מה שעוד נשאר לכתוב, ◆ מילת החרוז. נסו שכל שורה תסתיים ב-✓. Tab או → מכניסים את המילה החיוורת, או לחצו על רמז למטה.',
  'Tab or ← takes the pale word, or click a hint below.': 'Tab או ← מכניסים את המילה החיוורת, או לחצו על רמז למטה.',
  'anonymous': 'אנונימי', 'rating {n}': 'דירוג {n}', 'How is it?': 'איך זה?', 'See the whole feed →': 'לכל הפיד →',
  'A game: everyone writes a funny quatrain on the same four rhymes. Rate with smileys: 😂 +3, 🙂 +2, 😐 0, 🙁 −1. Play on the main page.':
    'משחק: כל אחד כותב מרובע מצחיק על אותם ארבעה חרוזים. מדרגים בסמיילים: 😂 +3, 🙂 +2, 😐 0, 🙁 −1. משחקים בעמוד הראשי.',
  '🪶 Quills for the game': '🪶 נוצות על המשחק',
  '+5 · your bouts-rimés (up to 3 a day)': '+5 · בורימה שלכם (עד 3 ביום)',
  '+3 · a new set of rhymes (up to 3 a day)': '+3 · סט חרוזים חדש (עד 3 ביום)',
  '+100 · bouts-rimés of the week: the best rating among those written that week (Monday to Sunday, Moscow time)':
    '+100 · בורימה של השבוע: הדירוג הטוב ביותר מבין אלה שנכתבו באותו שבוע (משני עד ראשון, לפי שעון מוסקבה)',
  'This week leads: {name}, rating {n}.': 'השבוע מוביל/ה: {name}, דירוג {n}.',
  'This week nobody leads yet.': 'השבוע עדיין אין מוביל.',
  'Delete your bouts-rimés?': 'למחוק את הבורימה שלכם?', 'No bouts-rimés yet.': 'עדיין אין בורימה.',
  'Wrote a bouts-rimés': 'נכתבה בורימה', 'Deleted a bouts-rimés': 'נמחקה בורימה', 'Added new rhymes': 'נוספו חרוזים חדשים',
  '+5 / +3 / +100 · play bouts-rimés (see “Bouts-rimés”)': '+5 / +3 / +100 · לשחק בבורימה (ראו “בורימה”)',
  '🎭 Bouts-rimés of the week, {w}': '🎭 בורימה של השבוע, {w}',
  'What is bouts-rimés?': 'מה זה בורימה?',
  'A game with fixed rhymes. The main page shows the newest quatrain. Rate it with a smiley, then add your own version on the same rhymes, take random rhymes, or (for authors) add a new set of rhymes. Your version becomes the new one on the main page. All versions are in the feed, best rating first. Quills: +5 for a bouts-rimés, +3 for new rhymes, +100 for the best bouts-rimés of the week.':
    'משחק עם חרוזים קבועים. בעמוד הראשי מוצג המרובע החדש ביותר. דרגו אותו בסמיילי, ואז הוסיפו גרסה משלכם על אותם חרוזים, קחו חרוזים אקראיים, או (לכותבים) הוסיפו סט חרוזים חדש. הגרסה שלכם הופכת לחדשה בעמוד הראשי. כל הגרסאות נמצאות בפיד, המדורגות ביותר קודם. נוצות: +5 על בורימה, +3 על חרוזים חדשים, +100 על הבורימה הטובה ביותר של השבוע.',

  // ---- replies and email ----
  '✉ Email me about comments on my work, replies and gifts': '✉ לשלוח לי מייל על תגובות ליצירות שלי, תשובות ומתנות',
  'Answered a member': 'תשובה לחבר', 'Deleted an answer': 'נמחקה תשובה',
  '+3 · answer another member: a reply of 20+ characters, also under your own work (up to 10 a day)':
    '+3 · תשובה לחבר אחר: תשובה של 20 תווים ומעלה, גם מתחת ליצירה שלכם (עד 10 ביום)',
  'Do I get quills for answering?': 'מקבלים נוצות על תשובות?',
  'Yes. A reply of 20+ characters to another member gives +3 quills (up to 10 a day), also when you, the author, answer a reader under your own work. A long reply (40+ characters) on another author’s work counts as a review and gives +5 instead.':
    'כן. תשובה של 20 תווים ומעלה לחבר אחר נותנת +3 נוצות (עד 10 ביום), גם כשאתם, הכותבים, עונים לקורא מתחת ליצירה שלכם. תשובה ארוכה (40 תווים ומעלה) על יצירה של כותב אחר נחשבת לביקורת ונותנת +5 במקום זה.',
  'Will I know when someone answers me?': 'אדע כשמישהו יענה לי?',
  'Yes. When someone comments on your work, replies to your comment or gives you quills, we send you an email (in English, Russian and Hebrew) within a minute. You can switch it off in “My profile”.':
    'כן. כשמישהו מגיב על היצירה שלכם, עונה לתגובה שלכם או שולח לכם נוצות במתנה, אנחנו שולחים לכם מייל (באנגלית, ברוסית ובעברית) תוך דקה. אפשר לכבות את זה ב-“הפרופיל שלי”.',

  // ---- language menu, night mode ----
  'Language': 'שפה', 'Night mode': 'מצב לילה', 'Day mode': 'מצב יום',
};

// Server messages with numbers inside
const HE_PATTERNS = [
  [/^Not enough quills: you need (\d+)$/, 'אין מספיק נוצות: צריך $1'],
];

// Hebrew plural forms: [one, many]
const HE_PLURAL = {
  author: ['כותב', 'כותבים'], work: ['יצירה', 'יצירות'], rating: ['דירוג', 'דירוגים'],
  'paid review': ['ביקורת בתשלום', 'ביקורות בתשלום'], review: ['ביקורת', 'ביקורות'],
  read: ['קריאה', 'קריאות'], vote: ['קול', 'קולות'], day: ['יום', 'ימים'],
  hour: ['שעה', 'שעות'], comment: ['תגובה', 'תגובות'],
};

// "about love" for topic chips
const HE_ABOUT = {
  love: 'על אהבה', nature: 'על טבע', city: 'על העיר', life: 'על החיים', philosophy: 'על פילוסופיה',
  faith: 'על אמונה', war: 'על מלחמה', fantasy: 'פנטזיה', childhood: 'על ילדות', humor: 'הומור',
};
