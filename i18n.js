// Patyatya: interface language (English by default, Russian on request).
// The code keeps the English text. RU maps English -> Russian.
// Exact phrases are translated automatically by h(); phrases with numbers or names use t('... {x} ...', { x }).
// Changing the language saves the choice and reloads the page.

const LANG = ['ru', 'he'].includes(localStorage.getItem('lang')) ? localStorage.getItem('lang') : 'en';
const LOCALE = { ru: 'ru-RU', he: 'he-IL' }[LANG] || 'en-GB';
// Hebrew is written right to left: the browser mirrors the layout (CSS uses logical sides: inline-start/end)
document.documentElement.dir = LANG === 'he' ? 'rtl' : 'ltr';

const RU = {
  // ---- common ----
  'Sign in': 'Войти', 'Sign up': 'Регистрация', 'Sign out': 'Выйти', 'Loading...': 'Загрузка...',
  'Something went wrong: ': 'Что-то пошло не так: ', 'Hi, ': 'Привет, ', 'My quills': 'Мои тубрики',
  'Save': 'Сохранить', 'unknown': 'неизвестно',

  // ---- static page (index.html) ----
  'Click the button to enter the literary club': 'Нажмите на кнопку, чтобы войти в литературный клуб',
  'ratings · publications · reviews': 'рейтинги · публикации · отзывы',
  'A small literary club. Write, read, rate.': 'Небольшой литературный клуб. Пишите, читайте, оценивайте.',
  'Read it': 'Читать', 'Welcome to Patyatya': 'Добро пожаловать в Patyatya',
  'Ratings': 'Рейтинги', 'Contests': 'Конкурсы', 'Reviews wanted': 'Ждут отзывов', 'FAQ & About': 'Вопросы и ответы',
  '+ Publish a work': '+ Опубликовать работу', 'Latest comments': 'Свежие комментарии',
  '🏆 Contest of the month': '🏆 Конкурс месяца', 'Take part →': 'Участвовать →',
  'New authors': 'Новые авторы', 'Most read': 'Самые читаемые', 'New collections': 'Новые сборники',
  '© 2026 Patyatya · a small literary club ·': '© 2026 Patyatya · небольшой литературный клуб ·',
  'How ratings work': 'Как устроен рейтинг',

  // ---- genres and topics ----
  'Poetry': 'Поэзия', 'Prose': 'Проза', 'Essay': 'Эссе', 'Humor': 'Юмор', 'Other': 'Другое',
  'Love': 'Любовь', 'Nature': 'Природа', 'City': 'Город', 'Life': 'Жизнь', 'Philosophy': 'Философия',
  'Faith': 'Вера', 'War': 'Война', 'Fantasy': 'Фантастика', 'Childhood': 'Детство',

  // ---- contest themes (from the database) ----
  'City lyrics': 'Городская лирика',
  'Poems and prose about the city: streets, trams, windows, crowds and loneliness.': 'Стихи и проза о городе: улицы, трамваи, окна, толпа и одиночество.',
  'Winter tales': 'Зимние истории',
  'Snow, cold, warm kitchens, long nights and small winter miracles.': 'Снег, холод, тёплые кухни, долгие ночи и маленькие зимние чудеса.',
  'Love lyrics': 'Любовная лирика',
  'Love in all its forms: first, lost, quiet, impossible, everyday.': 'Любовь во всех видах: первая, потерянная, тихая, невозможная, будничная.',
  'Spring awakening': 'Весеннее пробуждение',
  'Thaw, first green, new beginnings, hope after a long winter.': 'Оттепель, первая зелень, новые начала, надежда после долгой зимы.',
  "Memories, games, grandparents, the world seen through a child's eyes.": 'Воспоминания, игры, бабушки и дедушки, мир глазами ребёнка.',
  'Landscape lyrics': 'Пейзажная лирика',
  'Nature and landscapes: fields, forests, rivers, sky and the seasons.': 'Природа и пейзажи: поля, леса, реки, небо и времена года.',
  'Dreams and night': 'Сны и ночь',
  'Night, dreams, insomnia, stars and what we see with closed eyes.': 'Ночь, сны, бессонница, звёзды и то, что мы видим с закрытыми глазами.',
  'The sea': 'Море',
  'Sea, shore, ships, waves, distance and waiting.': 'Море, берег, корабли, волны, даль и ожидание.',
  'Roads and journeys': 'Дороги и странствия',
  'Trains, roads, departures, arrivals and the people we meet on the way.': 'Поезда, дороги, отъезды, приезды и люди, которых встречаешь в пути.',
  'Memory': 'Память',
  'What we remember and what we forget: people, places, old photographs.': 'Что мы помним и что забываем: люди, места, старые фотографии.',
  'Autumn': 'Осень',
  'Leaves, rain, harvest, farewell and the quiet beauty of decline.': 'Листья, дождь, урожай, прощание и тихая красота увядания.',
  'Time and eternity': 'Время и вечность',
  'Clocks, ages, the moment and the eternal, what stays and what passes.': 'Часы, века, миг и вечное, что остаётся и что проходит.',

  // ---- authors page ----
  'Search authors by name': 'Поиск автора по имени', 'Fame': 'Известность', 'Readers’ sympathy': 'Симпатии читателей',
  'Name': 'Имя', 'Date joined': 'Дата регистрации', 'Authors': 'Авторы', 'Publications': 'Публикации',
  'Fresh publications': 'Свежие публикации', 'All publications →': 'Все публикации →',
  'Readers’ sympathies': 'Симпатии читателей', 'How ratings work →': 'Как устроен рейтинг →', 'Sort:': 'Сортировка:',
  '📣 Announcements': '📣 Анонсы', ' · announce yours for 30 🪶': ' · анонсируйте свою за 30 🪶',
  'Nothing yet': 'Пока ничего', 'No ratings yet': 'Оценок пока нет', 'No authors found.': 'Авторы не найдены.',
  '{list} in the list': 'В списке: {list}', 'born {y}': '{y} г. р.', 'fame points': 'очков известности',

  // ---- publications ----
  'Search by title': 'Поиск по названию', 'All topics': 'Все темы', 'About {topic}': '{Topic}',
  'Newest': 'Новые', 'Top rated': 'Лучшие по оценкам', 'Most discussed': 'Самые обсуждаемые', 'All genres': 'Все жанры',
  'No publications here yet.': 'Здесь пока нет публикаций.', 'Publish the first one': 'Опубликуйте первую',
  '🏆 Contest entry': '🏆 На конкурсе', '✍ Asks for reviews': '✍ Просит отзывов', 'Not rated yet': 'Ещё без оценок',
  '{n} 🪶 for a review': '{n} 🪶 за отзыв', '{left} left': 'осталось: {left}',

  // ---- one work ----
  'This work does not exist (maybe it was deleted).': 'Такой работы нет (возможно, её удалили).',
  'Readers: ': 'Читатели: ', ' to rate this work': ', чтобы оценить работу',
  'You cannot rate your own work': 'Свою работу оценить нельзя', '{i} of 5': '{i} из 5',
  'Thank you!': 'Спасибо!', 'Your rating: ': 'Ваша оценка: ',
  '✍ Stop asking for reviews': '✍ Больше не просить отзывов', '✍ Ask for reviews': '✍ Попросить отзывов',
  'Paid reviewers: ': 'Получили награду: ', 'Reward: {n} 🪶 per review': 'Вознаграждение: {n} 🪶 за отзыв',
  ' · {q} 🪶 frozen, {left} left ': ' · заморожено {q} 🪶, осталось: {left} ',
  '{n} 🪶 returned to you': '{n} 🪶 вернулись к вам', 'Cancel and get the rest back': 'Отменить и вернуть остаток',
  'Add a reward for reviews: ': 'Добавить вознаграждение за отзывы: ', ' 🪶 for each of ': ' 🪶 за каждый из ', ' reviews = ': ' отзывов = ',
  'Offer': 'Предложить',
  'The quills are frozen now. Each reader gets the reward once, for a review of 40+ characters. You can cancel any time and get the rest back.':
    'Тубрики замораживаются сразу. Каждый читатель получает награду один раз, за отзыв от 40 символов. Отменить можно в любой момент, остаток вернётся.',
  ' · You already got your reward here. Thank you!': ' · Вы уже получили здесь награду. Спасибо!',
  ' · Write a review of 40+ characters below and get it automatically.': ' · Напишите ниже отзыв от 40 символов, и награда придёт автоматически.',
  '📣 Announce on the main page (30 🪶)': '📣 Анонс на главной (30 🪶)', '📣 Announced until {d}': '📣 В анонсе до {d}',
  'Spend 30 quills to show this work on the main page for 24 hours?': 'Потратить 30 тубриков, чтобы 24 часа показывать эту работу на главной?',
  '✎ Edit': '✎ Редактировать', '🗑 Delete': '🗑 Удалить',
  'Delete this work forever? Its comments and ratings will be deleted too.': 'Удалить работу навсегда? Её комментарии и оценки тоже удалятся.',
  'No comments yet. Be the first!': 'Комментариев пока нет. Будьте первым!', 'reply': 'ответить', 'delete': 'удалить',
  'Delete this comment? The replies to it will be deleted too.': 'Удалить комментарий? Ответы на него тоже удалятся.',
  'Reply to {name}...': 'Ответ для {name}...', 'Write a comment...': 'Напишите комментарий...',
  'Send reply': 'Ответить', 'Send comment': 'Отправить', ' to leave a comment.': ', чтобы оставить комментарий.',
  '← All publications': '← Все публикации', '🏆 Contest entry, {m}': '🏆 На конкурсе, {m}',
  '✍ The author asks for reviews': '✍ Автор просит отзывов', 'Comments': 'Комментарии',

  // ---- author page ----
  'Author not found.': 'Автор не найден.', 'Winner': 'Победитель',
  '🏆 Review champion, {m}': '🏆 Чемпион рецензий, {m}', '🏆 Contest winner, {m}': '🏆 Победитель конкурса, {m}',
  '{c} that week': 'за ту неделю: {c}', '💬 Commentator of the week, {w}': '💬 Комментатор недели, {w}',
  'A few kind words (optional)': 'Пара добрых слов (необязательно)', '🎁 Give ': '🎁 Подарить ', ' 🪶 to {name}': ' 🪶 автору {name}',
  'Give at least 1 quill': 'Подарите хотя бы 1 тубрик', 'Give {n} quills to {name}?': 'Подарить {n} 🪶 автору {name}?',
  '{n} 🪶 sent. {name} will see your gift in the wallet.': '{n} 🪶 отправлено. {name} увидит подарок в кошельке.',
  'Give': 'Подарить', '🎁 Give quills': '🎁 Подарить тубрики',
  'No collections yet. Gather your works into a small book.': 'Сборников пока нет. Соберите свои работы в маленькую книжку.',
  'No collections yet.': 'Сборников пока нет.', 'member since {d}': 'на сайте с {d}',
  'in rating': 'в рейтинге', 'sympathy': 'симпатия', 'works': 'работ',
  'Edit my profile': 'Редактировать профиль', '+ New work': '+ Новая работа', '+ New collection': '+ Новый сборник',
  'Tell readers about yourself: click “Edit my profile”.': 'Расскажите читателям о себе: нажмите «Редактировать профиль».',
  'Collections': 'Сборники', 'Works': 'Работы', 'No works yet.': 'Работ пока нет.',

  // ---- write / edit ----
  'Publish a work': 'Опубликовать работу', 'Sign in to publish your poems and stories.': 'Войдите, чтобы публиковать стихи и рассказы.',
  'You can edit only your own works.': 'Редактировать можно только свои работы.', '(no topic)': '(без темы)',
  '🏆 You already entered the contest “{t}” this month.': '🏆 В этом месяце вы уже участвуете в конкурсе «{t}».',
  '🏆 Submit to the contest of the month: “{t}”': '🏆 Отправить на конкурс месяца: «{t}»',
  ' One entry per author per month.': ' Одна работа от автора в месяц.',
  'Reward for the review (optional): ': 'Вознаграждение за отзыв (по желанию): ',
  'The first reader who writes a review of 40+ characters gets these quills. Until then they are frozen; you can cancel on the work page.': 'Тубрики получит первый читатель, который напишет отзыв длиннее 40 символов. До этого они заморожены; отменить можно на странице работы.', '· change it on the work page.': '· изменить можно на странице работы.',
  'The work is saved, but the review quills were not offered: {e}': 'Работа сохранена, но тубрики за отзывы не назначены: {e}',
  'Save changes': 'Сохранить изменения', 'Publish': 'Опубликовать', 'Edit work': 'Редактирование работы',
  'Title': 'Название', 'Genre': 'Жанр', 'Topic: what is it about?': 'Тема: о чём это?', 'Text': 'Текст',
  '✍ Ask for reviews: show this work in “Reviews wanted” so readers comment on it':
    '✍ Попросить отзывов: показать работу в разделе «Ждут отзывов», чтобы читатели её прокомментировали',

  // ---- contests ----
  'This month': 'Этот месяц', 'Contest': 'Конкурс',
  'Contest of the month · {m} · {left} left': 'Конкурс месяца · {m} · осталось: {left}',
  'Contest · {m} · finished': 'Конкурс · {m} · завершён',
  'Take part: publish your entry': 'Участвовать: опубликовать работу', '🏆 Leaderboard': '🏆 Таблица участников',
  'Readers vote with stars. Score = average stars with two extra “3-star” votes, so a single 5 does not win at once.':
    'Читатели голосуют звёздами. Балл = средняя оценка с двумя дополнительными голосами «3 звезды», чтобы одна пятёрка не решала всё сразу.',
  'no votes yet': 'голосов пока нет', 'No entries yet. Be the first!': 'Работ пока нет. Будьте первым!',
  'Nobody took part this month.': 'В этом месяце никто не участвовал.', '✍ Review champion': '✍ Чемпион рецензий',
  'Who wrote the most reviews this month (comments of 40+ characters on works of other authors).':
    'Кто написал больше всего отзывов за месяц (комментарии от 40 символов на чужие работы).',
  'No reviews yet.': 'Отзывов пока нет.', 'Past contests': 'Прошлые конкурсы', 'no winner': 'без победителя',
  '💬 Commentator of the week · 200 🪶': '💬 Комментатор недели · 200 🪶',
  'Every week (Monday to Sunday, Moscow time) the member with the most comments of 40+ characters on other authors’ works gets 200 quills automatically. Replies count too. This week: {w}, {left} left.':
    'Каждую неделю (с понедельника по воскресенье, по Москве) участник с наибольшим числом комментариев от 40 символов на чужие работы автоматически получает 200 тубриков. Ответы тоже считаются. Эта неделя: {w}, осталось: {left}.',
  ' · leads now': ' · сейчас лидирует', 'No comments this week yet. Be the first!': 'На этой неделе комментариев пока нет. Будьте первым!',
  'Past winners: ': 'Прошлые победители: ',

  // ---- wallet ----
  'Earn quills': 'Как заработать', 'Spend quills': 'На что потратить',
  '+10 · publish a work (up to 5 a day)': '+10 · опубликовать работу (до 5 в день)',
  '+5 · write a review: 40+ characters on another author’s work (up to 10 a day)': '+5 · написать отзыв от 40 символов на чужую работу (до 10 в день)',
  '+100 · win a contest of the month': '+100 · победить в конкурсе месяца',
  '+200 · be the commentator of the week (see “Contests”)': '+200 · стать комментатором недели (см. «Конкурсы»)',
  '+a gift · other members can give you quills': '+подарок · другие участники могут дарить вам тубрики',
  '+the reward · review a work marked (see “Reviews wanted”)': '+награда · отзыв на работу с пометкой (см. «Ждут отзывов»)',
  '30 · announce your work on the main page for 24 hours': '30 · анонс вашей работы на главной на 24 часа',
  'any price · pay readers for reviews of your work (open the work, “Pay for reviews”)': 'любая цена · заплатить читателям за отзывы (откройте работу, «Заплатить за отзывы»)',
  'any amount · give quills to another member (open their page, “Give quills”)': 'любая сумма · подарить тубрики другому участнику (откройте его страницу, «Подарить тубрики»)',
  'Open your work and click “Announce on the main page”.': 'Откройте свою работу и нажмите «Анонс на главной».',
  '🪶 Quills': '🪶 Тубрики', 'Sign in to collect quills.': 'Войдите, чтобы собирать тубрики.',
  'Published a work': 'Опубликована работа', 'Deleted a work': 'Удалена работа', 'Wrote a review': 'Написан отзыв',
  'Deleted a review': 'Удалён отзыв', 'Announced a work': 'Анонс работы', 'Gift from the administration': 'Подарок от администрации',
  'Offered quills for reviews (frozen)': 'Награда за отзывы (заморожено)', 'Unused review quills came back': 'Вернулись неиспользованные тубрики за отзывы',
  'Reward for a requested review': 'Награда за заказанный отзыв', 'Deleted a paid review': 'Удалён оплаченный отзыв',
  '🎁 Gift to {name}': '🎁 Подарок для {name}', '🎁 Gift from {name}': '🎁 Подарок от {name}', 'a former member': 'бывшего участника',
  'Review champion, {m}': 'Чемпион рецензий, {m}', 'Contest winner, {m}': 'Победитель конкурса, {m}',
  '💬 Commentator of the week, {w} ({c})': '💬 Комментатор недели, {w} ({c})',
  'The site’s own currency. You cannot buy it: only earn it by writing and reading.': 'Своя валюта сайта. Её нельзя купить, только заработать: писать и читать.',
  '📣 My announcements now': '📣 Мои анонсы сейчас', 'until {d}': 'до {d}', 'work': 'работа', 'History': 'История',
  'Nothing yet. Publish a work or write a review to get your first quills.': 'Пока пусто. Опубликуйте работу или напишите отзыв, чтобы получить первые тубрики.',

  // ---- reviews wanted ----
  '✍ Reviews wanted': '✍ Ждут отзывов',
  'These authors ask readers for honest reviews. Works marked pay quills for a review of 40+ characters, and the best pay comes first. Then the works with the fewest comments. To ask for reviews yourself, open your work: click “Ask for reviews” for free, or offer quills under “Pay for reviews”.':
    'Эти авторы просят читателей о честных отзывах. Работы с пометкой платят тубрики за отзыв от 40 символов, и самые щедрые стоят выше. Дальше идут работы с наименьшим числом комментариев. Чтобы попросить отзывов самому, откройте свою работу: нажмите «Попросить отзывов» бесплатно или предложите тубрики в «Заплатить за отзывы».',
  'Nobody asks for reviews right now.': 'Сейчас никто не просит отзывов.',

  // ---- collections ----
  'Collection not found.': 'Сборник не найден.', 'Collection': 'Сборник',
  'Delete this collection? The works themselves stay.': 'Удалить сборник? Сами работы останутся.',
  'Contents': 'Содержание', 'This collection is empty.': 'Этот сборник пуст.', 'New collection': 'Новый сборник',
  'Sign in to make collections of your works.': 'Войдите, чтобы собирать сборники своих работ.',
  'You can edit only your own collections.': 'Редактировать можно только свои сборники.',
  'Publish some works first, then gather them into a collection.': 'Сначала опубликуйте несколько работ, потом соберите их в сборник.',
  'Save collection': 'Сохранить сборник', 'Create collection': 'Создать сборник', 'Edit collection': 'Редактирование сборника',
  'Title of the collection': 'Название сборника', 'A few words about it (optional)': 'Пара слов о нём (необязательно)',
  'Choose works. The order you click them in is the order in the book.': 'Выберите работы. В каком порядке вы их отметите, в таком они и будут в книжке.',

  // ---- profile and sign in ----
  'My profile': 'Мой профиль', 'Sign in to edit your profile.': 'Войдите, чтобы редактировать профиль.',
  'https://... (a link to a picture)': 'https://... (ссылка на картинку)', 'Name (shown to readers)': 'Имя (его видят читатели)',
  'Year of birth (optional)': 'Год рождения (необязательно)', 'City (optional)': 'Город (необязательно)', 'About me': 'О себе',
  'Avatar: a link to a picture (optional; empty = a letter)': 'Аватар: ссылка на картинку (необязательно; если пусто, будет буква)',
  'Your name (shown on your works)': 'Ваше имя (оно будет на ваших работах)', 'Email': 'Почта',
  'Password (at least 6 characters)': 'Пароль (не меньше 6 символов)', 'Create account': 'Создать аккаунт',
  'Almost done! Check your email and click the link to confirm.': 'Почти готово! Проверьте почту и нажмите на ссылку для подтверждения.',

  // ---- sidebars and banner ----
  'Nobody asks right now': 'Сейчас никто не просит', 'No collections yet': 'Сборников пока нет',
  'joined {d}': 'с нами с {d}', 'Nobody yet': 'Пока никого', 'on ': 'к ', 'a work': 'работе',
  'No comments yet': 'Комментариев пока нет', '📣 Announcement': '📣 Анонс', 'Publication': 'Публикация',

  // ---- FAQ ----
  'Patyatya is a small literary club. Anyone can read. Members publish poems and stories, rate each other and leave comments.':
    'Patyatya — небольшой литературный клуб. Читать может любой. Участники публикуют стихи и рассказы, оценивают друг друга и оставляют комментарии.',
  'How do I join?': 'Как присоединиться?',
  'Click “Sign up”, enter your name, email and a password, then click the link in the email we send you.':
    'Нажмите «Регистрация», введите имя, почту и пароль, потом перейдите по ссылке из письма, которое мы пришлём.',
  'What are fame points?': 'Что такое очки известности?',
  'Fame = all stars your works received + 1 point for every comment on your works + 3 points for every published work. The authors list is sorted by fame.':
    'Известность = все звёзды, которые получили ваши работы, + 1 очко за каждый комментарий к ним + 3 очка за каждую опубликованную работу. Список авторов отсортирован по известности.',
  'What is sympathy?': 'Что такое симпатия?',
  'Sympathy is the average star score (1 to 5) of all ratings of your works.': 'Симпатия — это средняя оценка (от 1 до 5) по всем оценкам ваших работ.',
  'Can I rate my own work?': 'Можно ли оценить свою работу?',
  'No. You can rate only works of other authors, one rating per work. You can change your rating later.':
    'Нет. Оценивать можно только чужие работы, одна оценка на работу. Потом её можно изменить.',
  'What are contests?': 'Что за конкурсы?',
  'Every month there is a new theme (see “Contests”). When you publish a work, tick “Submit to the contest of the month”. One entry per author per month. Readers vote with stars. The winner is found automatically when the month ends (Moscow time) and gets a 🏆 badge on the author page.':
    'Каждый месяц новая тема (см. «Конкурсы»). Публикуя работу, отметьте «Отправить на конкурс месяца». Одна работа от автора в месяц. Читатели голосуют звёздами. Победитель определяется автоматически в конце месяца (по Москве) и получает значок 🏆 на странице автора.',
  'What is the review champion?': 'Кто такой чемпион рецензий?',
  'A second monthly contest: whoever writes the most reviews wins. Only comments of 40+ characters on works of other authors count.':
    'Второй ежемесячный конкурс: побеждает тот, кто написал больше всего отзывов. Считаются только комментарии от 40 символов на чужие работы.',
  'What are topics?': 'Что такое темы?',
  'A topic says what a work is about: love, nature, the city and so on. You can find all works on one topic in “Publications”.':
    'Тема говорит, о чём работа: о любви, о природе, о городе и так далее. Все работы на одну тему можно найти в «Публикациях».',
  'How do I get reviews?': 'Как получить отзывы?',
  'Open your work and click “Ask for reviews” (or tick the box when you publish). Your work appears in “Reviews wanted”, where readers look for works to comment on.':
    'Откройте свою работу и нажмите «Попросить отзывов» (или отметьте галочку при публикации). Работа появится в разделе «Ждут отзывов», где читатели ищут, что прокомментировать.',
  'What is a collection?': 'Что такое сборник?',
  'A small book made of your works. On your author page click “+ New collection”, give it a title and choose works in the order you like.':
    'Маленькая книжка из ваших работ. На своей странице нажмите «+ Новый сборник», дайте ему название и выберите работы в нужном порядке.',
  'What are quills 🪶?': 'Что такое тубрики 🪶?',
  'The site’s own currency. You get +10 for a publication (up to 5 a day), +5 for a review of 40+ characters on another author’s work (up to 10 a day) and +100 for a contest win. If you delete your work or your review, its quills are taken back. Spend 30 quills to show your work in “Announcements” on the main page and in the header banner for 24 hours.':
    'Своя валюта сайта. +10 за публикацию (до 5 в день), +5 за отзыв от 40 символов на чужую работу (до 10 в день) и +100 за победу в конкурсе. Если удалить работу или отзыв, тубрики за них списываются. За 30 тубриков ваша работа 24 часа показывается в «Анонсах» на главной и в баннере наверху.',
  'What is the commentator of the week?': 'Кто такой комментатор недели?',
  'Every week, from Monday to Sunday (Moscow time), we count the comments of 40+ characters on works of other authors. Replies count too. The member with the most comments gets 200 quills automatically when the week ends. If two members have the same number, the one who started earlier that week wins. See the current race on the “Contests” page.':
    'Каждую неделю, с понедельника по воскресенье (по Москве), считаются комментарии от 40 символов на чужие работы. Ответы тоже считаются. Тот, у кого их больше всех, в конце недели автоматически получает 200 тубриков. При равенстве побеждает тот, кто начал на этой неделе раньше. Текущая гонка — на странице «Конкурсы».',
  'Can I give quills to someone?': 'Можно ли подарить тубрики?',
  'Yes. Open the member’s page and click “Give quills”. Choose the amount and add a few kind words if you like. The quills move at once, and the gift cannot be taken back. Only you and the receiver see the gift in your wallets.':
    'Да. Откройте страницу участника и нажмите «Подарить тубрики». Укажите сумму и, если хотите, пару добрых слов. Тубрики переходят сразу, вернуть подарок нельзя. Подарок видите в кошельках только вы и получатель.',
  'Can I pay for reviews?': 'Можно ли заплатить за отзывы?',
  'Yes. Open your work and fill in “Pay for reviews”: how many quills for one review and how many reviews you want. The whole sum is frozen at once. Every reader who writes a review of 40+ characters gets the reward automatically, once per work. When the reviews are used up, the offer closes. You can cancel any time and get the unused quills back. If a reviewer deletes a paid review, the reward goes back to you.':
    'Да. Откройте свою работу и заполните «Заплатить за отзывы»: сколько тубриков за один отзыв и сколько отзывов вы хотите. Вся сумма сразу замораживается. Каждый читатель, написавший отзыв от 40 символов, автоматически получает награду, один раз на работу. Когда отзывы кончатся, предложение закроется. Отменить можно в любой момент, неиспользованные тубрики вернутся. Если рецензент удалит оплаченный отзыв, награда вернётся к вам.',
  'Can I delete things?': 'Можно ли что-то удалить?',
  'Yes. You can edit or delete your works, and delete your comments. Authors can also delete comments under their own works.':
    'Да. Свои работы можно редактировать и удалять, свои комментарии — удалять. Авторы также могут удалять комментарии под своими работами.',

  // ---- messages from the server ----
  'Invalid login credentials': 'Неверная почта или пароль', 'Email not confirmed': 'Почта ещё не подтверждена',
  'User already registered': 'Такой пользователь уже зарегистрирован', 'Not enough quills': 'Не хватает тубриков',
  'Not enough quills: an announcement costs 30': 'Не хватает тубриков: анонс стоит 30', 'This work is already announced': 'Эта работа уже в анонсе',
  'You cannot give quills to yourself': 'Нельзя дарить тубрики самому себе', 'Give at least 1 quill.': 'Подарите хотя бы 1 тубрик.',
  'Please sign in first': 'Сначала войдите', 'No such member': 'Такого участника нет',
  'Reward per review must be from 1 to 1000 quills': 'Награда за отзыв: от 1 до 1000 тубриков',
  'Number of reviews must be from 1 to 50': 'Число отзывов: от 1 до 50',
  'You can reply only to a comment on the same work': 'Ответить можно только на комментарий к той же работе',

  // ---- bouts-rimés ----
  'Bouts-rimés': 'Буриме', '🎭 Bouts-rimés': '🎭 Буриме', 'Very funny': 'Очень смешно', 'Nice': 'Хорошо', 'So-so': 'Так себе', 'Weak': 'Слабо',
  'Sign in to vote': 'Войдите, чтобы голосовать', 'You cannot rate your own bouts-rimés': 'Своё буриме оценить нельзя',
  'Line {n}': 'Строка {n}',
  'Write the beginning of each line (up to 50 characters). The rhyme at the end is fixed.': 'Напишите начало каждой строки (до 50 символов). Рифма в конце строки задана.',
  'You have not finished: fill in all four lines.': 'Вы не закончили: заполните все четыре строки.',
  'Forbidden characters: links, < >, quotes, @ # $ [ ] & ^': 'Недопустимые символы: ссылки, < >, кавычки, @ # $ [ ] & ^',
  'To publish your version, please sign in or sign up. Your lines are saved and will wait for you here.':
    'Чтобы опубликовать вашу версию, войдите или зарегистрируйтесь. Строки сохранены и дождутся вас здесь.',
  '✍ Write a poem': '✍ Написать стих', '🎲 Other rhymes': '🎲 Другие рифмы', 'No rhymes yet.': 'Рифм пока нет.',
  'Open the publishing form in a new tab, with this quatrain': 'Открыть форму публикации в новой вкладке, с этим четверостишием',
  'Your version is added! +5 🪶': 'Ваша версия добавлена! +5 🪶', 'Add': 'Добавить',
  'Swap the rhymes: 1st ↔ 3rd, 2nd ↔ 4th': 'Поменять рифмы: 1-я ↔ 3-я, 2-я ↔ 4-я', '⇅ Swap': '⇅ Обратить', 'Close': 'Закрыть',
  'Two pairs of rhymes, one word each (up to 12 letters). Example: палка, жалко · лодка, селедка.':
    'Две пары рифм, по одному слову (до 12 букв). Пример: палка, жалко · лодка, селедка.',
  'First pair': 'Первая пара', 'Second pair': 'Вторая пара',
  'You have not finished: fill in all four rhymes.': 'Вы не закончили: заполните все четыре рифмы.',
  'A rhyme is one word, letters only.': 'Рифма — одно слово, только буквы.',
  'New rhymes are saved. Thank you! +3 🪶': 'Новые рифмы сохранены. Спасибо! +3 🪶', 'Save rhymes': 'Сохранить рифмы',
  '✍ Add your version': '✍ Добавить свою версию', 'Sign in to add new rhymes': 'Войдите, чтобы добавить рифмы',
  'New rhymes are for authors: publish at least one work first.': 'Новые рифмы могут добавлять авторы: сначала опубликуйте хотя бы одну работу.',
  '➕ New rhymes': '➕ Новые рифмы', '🎲 Choose rhymes': '🎲 Выбрать рифмы', 'End game': 'Завершить игру',
  'Tab or ← takes the pale word, or click a hint below.': 'Tab или ← вставляет бледное слово; можно и нажать на подсказку внизу.',
  'Words per line: ': 'Слов в строке: ', 'Hints look at: ': 'Подсказки смотрят на: ',
  '1 previous word': '1 предыдущее слово', '2 previous words': '2 предыдущих слова',
  'Under each line: ● you wrote, x still to write, ◆ the rhyme word. Tab or ← takes the pale word, or click a hint below.':
    'Под каждой строкой: ● вы написали, x ещё написать, ◆ слово-рифма. Tab или ← вставляет бледное слово; можно и нажать на подсказку внизу.',
  'Bouts-rimés: {w}': 'Буриме: {w}', '📖 Publish': '📖 Опубликовать', 'Publish this quatrain as a work on your page': 'Опубликовать это четверостишие как работу на вашей странице',
  'Sign in to publish.': 'Войдите, чтобы опубликовать.', 'Write a title.': 'Напишите название.',
  '{n} left': 'осталось {n}', '{n} too many': 'лишних: {n}', 'Syllables per line: ': 'Слогов в строке: ',
  'Under each line: ● you wrote, x still to write, ◆ the rhyme word. Try to make every line end with ✓. Tab or → takes the pale word, or click a hint below.':
    'Под каждой строкой: ● вы написали, x ещё написать, ◆ слово-рифма. Постарайтесь, чтобы у каждой строки был ✓. Tab или → вставляет бледное слово; можно и нажать на подсказку внизу.',
  'anonymous': 'аноним','rating {n}': 'рейтинг {n}', 'How is it?': 'Как вам?', 'See the whole feed →': 'Просмотреть ленту →',
  'A game: everyone writes a funny quatrain on the same four rhymes. Rate with smileys: 😂 +3, 🙂 +2, 😐 0, 🙁 −1. Play on the main page.':
    'Игра: каждый пишет смешное четверостишие на одни и те же четыре рифмы. Оценки смайликами: 😂 +3, 🙂 +2, 😐 0, 🙁 −1. Играть можно на главной странице.',
  '🪶 Quills for the game': '🪶 Тубрики за игру',
  '+5 · your bouts-rimés (up to 3 a day)': '+5 · ваше буриме (до 3 в день)',
  '+3 · a new set of rhymes (up to 3 a day)': '+3 · новый набор рифм (до 3 в день)',
  '+100 · bouts-rimés of the week: the best rating among those written that week (Monday to Sunday, Moscow time)':
    '+100 · буриме недели: лучший рейтинг среди написанных за неделю (с понедельника по воскресенье, по Москве)',
  'This week leads: {name}, rating {n}.': 'На этой неделе лидирует: {name}, рейтинг {n}.',
  'This week nobody leads yet.': 'На этой неделе лидера пока нет.',
  'Delete your bouts-rimés?': 'Удалить ваше буриме?', 'No bouts-rimés yet.': 'Буриме пока нет.',
  'Wrote a bouts-rimés': 'Написано буриме', 'Deleted a bouts-rimés': 'Удалено буриме', 'Added new rhymes': 'Добавлены рифмы',
  '+5 / +3 / +100 · play bouts-rimés (see “Bouts-rimés”)': '+5 / +3 / +100 · играть в буриме (см. «Буриме»)',
  '🎭 Bouts-rimés of the week, {w}': '🎭 Буриме недели, {w}',
  'What is bouts-rimés?': 'Что такое буриме?',
  'A game with fixed rhymes. The main page shows the newest quatrain. Rate it with a smiley, then add your own version on the same rhymes, take random rhymes, or (for authors) add a new set of rhymes. Your version becomes the new one on the main page. All versions are in the feed, best rating first. Quills: +5 for a bouts-rimés, +3 for new rhymes, +100 for the best bouts-rimés of the week.':
    'Игра на заданные рифмы. На главной странице — самое новое четверостишие. Оцените его смайликом, а потом добавьте свою версию на те же рифмы, возьмите случайные рифмы или (для авторов) добавьте новый набор рифм. Ваша версия становится новой на главной. Все версии — в ленте, лучшие сверху. Тубрики: +5 за буриме, +3 за новые рифмы, +100 за лучшее буриме недели.',

  // ---- replies and email ----
  '✉ Email me about comments on my work, replies and gifts': '✉ Присылать письма о комментариях к моим работам, ответах и подарках',
  'Answered a member': 'Ответ участнику', 'Deleted an answer': 'Удалён ответ',
  '+3 · answer another member: a reply of 20+ characters, also under your own work (up to 10 a day)':
    '+3 · ответить другому участнику: ответ от 20 символов, в том числе под своей работой (до 10 в день)',
  'Do I get quills for answering?': 'Дают ли тубрики за ответы?',
  'Yes. A reply of 20+ characters to another member gives +3 quills (up to 10 a day), also when you, the author, answer a reader under your own work. A long reply (40+ characters) on another author’s work counts as a review and gives +5 instead.':
    'Да. Ответ от 20 символов другому участнику приносит +3 тубрика (до 10 в день), в том числе когда вы, автор, отвечаете читателю под своей работой. Длинный ответ (от 40 символов) под чужой работой считается отзывом и приносит +5.',
  'Will I know when someone answers me?': 'Узнаю ли я, что мне ответили?',
  'Yes. When someone comments on your work, replies to your comment or gives you quills, we send you an email (in English, Russian and Hebrew) within a minute. You can switch it off in “My profile”.':
    'Да. Когда кто-то комментирует вашу работу, отвечает на ваш комментарий или дарит вам тубрики, в течение минуты мы присылаем письмо (на английском, русском и иврите). Отключить можно в «Моём профиле».',

  // ---- language menu, night mode ----
  'Language': 'Язык', 'Night mode': 'Ночной режим', 'Day mode': 'Дневной режим',
};

// Server messages with numbers inside
const RU_PATTERNS = [
  [/^Not enough quills: you need (\d+)$/, 'Не хватает тубриков: нужно $1'],
];

// Russian plural forms: [1, 2-4, 5+]
const RU_PLURAL = {
  author: ['автор', 'автора', 'авторов'], work: ['работа', 'работы', 'работ'], rating: ['оценка', 'оценки', 'оценок'],
  'paid review': ['платный отзыв', 'платных отзыва', 'платных отзывов'], review: ['отзыв', 'отзыва', 'отзывов'],
  read: ['прочтение', 'прочтения', 'прочтений'], vote: ['голос', 'голоса', 'голосов'], day: ['день', 'дня', 'дней'],
  hour: ['час', 'часа', 'часов'], comment: ['комментарий', 'комментария', 'комментариев'],
};

// "about love" for topic chips
const RU_ABOUT = {
  love: 'о любви', nature: 'о природе', city: 'о городе', life: 'о жизни', philosophy: 'о философии',
  faith: 'о вере', war: 'о войне', fantasy: 'фантастика', childhood: 'о детстве', humor: 'юмор',
};

// The dictionary of the chosen language (HE comes from i18n_he.js, loaded before this file)
const DICT = LANG === 'ru' ? RU : LANG === 'he' && typeof HE !== 'undefined' ? HE : null;
const PATTERNS = LANG === 'ru' ? RU_PATTERNS : LANG === 'he' && typeof HE_PATTERNS !== 'undefined' ? HE_PATTERNS : [];

function t(s, vars) {
  let r = DICT && Object.prototype.hasOwnProperty.call(DICT, s) ? DICT[s] : s;
  if (DICT && r === s) for (const [re, rep] of PATTERNS) if (re.test(s)) { r = s.replace(re, rep); break; }
  if (vars) r = r.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return r;
}

function plural(n, word) {
  if (LANG === 'ru' && RU_PLURAL[word]) {
    const f = RU_PLURAL[word];
    const a = Math.abs(n) % 100, b = a % 10;
    return n + ' ' + (a > 10 && a < 20 ? f[2] : b === 1 ? f[0] : b >= 2 && b <= 4 ? f[1] : f[2]);
  }
  if (LANG === 'he' && typeof HE_PLURAL !== 'undefined' && HE_PLURAL[word]) {
    return n + ' ' + HE_PLURAL[word][n === 1 ? 0 : 1];
  }
  return n + ' ' + word + (n === 1 ? '' : 's');
}

// "about love" (chips) / "About love" (topic filter)
function aboutTopic(key, englishName, capital) {
  const about = LANG === 'ru' ? RU_ABOUT : LANG === 'he' && typeof HE_ABOUT !== 'undefined' ? HE_ABOUT : null;
  if (about) {
    const s = about[key] || englishName;
    return capital ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }
  return (capital ? 'About ' : 'about ') + englishName.toLowerCase();
}

// Translate the fixed text of index.html (everything except the parts app.js draws)
function translateStatic() {
  document.documentElement.lang = LANG;
  if (!DICT) return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    if (n.parentElement && n.parentElement.closest('#view, script')) continue;
    const s = n.nodeValue.trim();
    if (s && DICT[s]) n.nodeValue = n.nodeValue.replace(s, DICT[s]);
  }
  document.querySelectorAll('[title]').forEach((el) => { if (DICT[el.title]) el.title = DICT[el.title]; });
}

// The language button: a globe with "EN"/"RU"; a small menu opens under it
function drawLangMenu() {
  const box = document.getElementById('lang');
  if (!box) return;
  const GLOBE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'lang-btn';
  btn.title = t('Language');
  btn.innerHTML = GLOBE + '<span>' + LANG.toUpperCase() + '</span>';
  const menu = document.createElement('div');
  menu.className = 'lang-menu';
  menu.hidden = true;
  for (const [code, label] of [['en', 'English'], ['ru', 'Русский'], ['he', 'עברית']]) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = code === LANG ? 'on' : '';
    item.textContent = (code === LANG ? '✓ ' : '') + label;
    item.onclick = () => {
      if (code !== LANG) { localStorage.setItem('lang', code); location.reload(); }
      menu.hidden = true;
    };
    menu.append(item);
  }
  btn.onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; };
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) menu.hidden = true; });
  box.replaceChildren(btn, menu);
}

translateStatic();
drawLangMenu();
