import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const FAKE_USERS = [
  {
    email: "alina.k@example.com",
    username: "alina_k",
    displayName: "Алина",
    gender: "Женский",
    orientation: "Гетеро",
    birthDate: new Date("1999-03-15"),
    height: 168,
    bodyType: "Спортивное",
    hairColor: "Тёмные",
    eyeColor: "Карие",
    ethnicity: "Европейская",
    hasTattoos: true,
    hasPiercings: false,
    lookingFor: "Флирт,Секс",
    interests: "Фитнес,Музыка,Путешествия",
    bio: "Люблю спорт и путешествия. Ищу интересного человека для общения и не только 😏",
    city: "Москва",
    country: "RU",
    plan: "VIP",
  },
  {
    email: "masha.v@example.com",
    username: "masha_v",
    displayName: "Маша",
    gender: "Женский",
    orientation: "Би",
    birthDate: new Date("2001-07-22"),
    height: 162,
    bodyType: "Пышное",
    hairColor: "Светлые",
    eyeColor: "Голубые",
    ethnicity: "Европейская",
    hasTattoos: false,
    hasPiercings: true,
    lookingFor: "Общение,Флирт,Отношения",
    interests: "Кино,Мода,Танцы,Фото",
    bio: "Студентка, фотограф-любитель. Обожаю кино и моду 🎬✨",
    city: "Санкт-Петербург",
    country: "RU",
    plan: "PLUS",
  },
  {
    email: "kate.z@example.com",
    username: "kate_z",
    displayName: "Катя",
    gender: "Женский",
    orientation: "Гетеро",
    birthDate: new Date("1997-11-08"),
    height: 172,
    bodyType: "Обычное",
    hairColor: "Рыжие",
    eyeColor: "Зелёные",
    ethnicity: "Европейская",
    hasTattoos: true,
    hasPiercings: true,
    lookingFor: "Секс,Флирт",
    interests: "Искусство,Музыка,Чтение,Природа",
    bio: "Художник и дерзкая личность. Скучное — не моё 🔥",
    city: "Екатеринбург",
    country: "RU",
  },
  {
    email: "diana.m@example.com",
    username: "diana_m",
    displayName: "Диана",
    gender: "Женский",
    orientation: "Гетеро",
    birthDate: new Date("2000-05-30"),
    height: 165,
    bodyType: "Худощавое",
    hairColor: "Чёрные",
    eyeColor: "Серые",
    ethnicity: "Азиатская",
    hasTattoos: false,
    hasPiercings: false,
    lookingFor: "Отношения,Общение",
    interests: "Кулинария,Путешествия,Технологии,Игры",
    bio: "Люблю готовить и исследовать новые места. Ищу своего человека 💫",
    city: "Казань",
    country: "RU",
  },
  {
    email: "nikita.p@example.com",
    username: "nikita_p",
    displayName: "Никита",
    gender: "Мужской",
    orientation: "Гетеро",
    birthDate: new Date("1995-09-14"),
    height: 185,
    bodyType: "Спортивное",
    hairColor: "Тёмные",
    eyeColor: "Карие",
    ethnicity: "Европейская",
    hasTattoos: true,
    hasPiercings: false,
    lookingFor: "Флирт,Секс,Отношения",
    interests: "Спорт,Путешествия,Игры,Технологии",
    bio: "Тренер, люблю активный образ жизни. Не ищу ничего серьёзного 🏋️",
    city: "Москва",
    country: "RU",
  },
];

async function main() {
  console.log("Seeding fake users...");

  for (const u of FAKE_USERS) {
    const existing = await db.user.findUnique({ where: { email: u.email } });
    if (existing) {
      console.log(`Skip existing: ${u.email}`);
      continue;
    }

    const hash = await bcrypt.hash("password123", 10);
    const user = await db.user.create({
      data: { email: u.email, password: hash },
    });

    await db.profile.create({
      data: {
        userId: user.id,
        username: u.username,
        displayName: u.displayName,
        gender: u.gender,
        orientation: u.orientation,
        birthDate: u.birthDate,
        height: u.height,
        bodyType: u.bodyType,
        hairColor: u.hairColor,
        eyeColor: u.eyeColor,
        ethnicity: u.ethnicity,
        hasTattoos: u.hasTattoos,
        hasPiercings: u.hasPiercings,
        lookingFor: u.lookingFor,
        interests: u.interests,
        bio: u.bio,
        city: u.city,
        country: u.country,
        prefGender: "",
        prefBodyTypes: "",
        prefHairColors: "",
        prefAgeMin: 18,
        prefAgeMax: 50,
        avatarUrl: null,
      },
    });

    // Optional premium subscription for visual testing of badges
    const plan = (u as { plan?: string }).plan;
    if (plan && plan !== "FREE") {
      const end = new Date();
      end.setMonth(end.getMonth() + 1);
      await db.subscription.create({
        data: {
          userId: user.id,
          plan: plan as "LITE" | "PLUS" | "VIP",
          startDate: new Date(),
          endDate: end,
          isActive: true,
        },
      });
    }

    console.log(`Created: ${u.displayName} (${u.email})${plan && plan !== "FREE" ? ` [${plan}]` : ""}`);
  }

  // Admin account
  const adminEmail = "admin@vismatch.ru";
  const adminExists = await db.user.findUnique({ where: { email: adminEmail } });
  if (!adminExists) {
    const hash = await bcrypt.hash("Admin2024!", 12);
    const admin = await db.user.create({ data: { email: adminEmail, password: hash } });
    await db.profile.create({
      data: {
        userId: admin.id,
        username: "admin",
        displayName: "Admin",
        birthDate: new Date("1990-01-01"),
        gender: "Мужской",
        orientation: "Гетеро",
        height: 180,
        bodyType: "Обычное",
        hairColor: "Тёмные",
        eyeColor: "Карие",
        hasTattoos: false,
        hasPiercings: false,
        lookingFor: "",
        interests: "",
        bio: "Администратор VisMatch",
        city: "Москва",
        country: "RU",
        prefGender: "",
        prefBodyTypes: "",
        prefHairColors: "",
        prefAgeMin: 18,
        prefAgeMax: 80,
        isVerified: true,
      },
    });
    console.log("Created: Admin (admin@vismatch.ru)");
  }

  // ── Gifts catalog ────────────────────────────────────────────────────────────
  const GIFTS = [
    { slug: "bear",        name: "Мишка",          emoji: "🧸",  price: 15,   sortOrder: 1,  imageUrl: "/gifts/bear.webp" },
    { slug: "movie-ticket",name: "Билет в кино",   emoji: "🎬",  price: 30,   sortOrder: 2,  imageUrl: "/gifts/movie-ticket.webp" },
    { slug: "wine",        name: "Коктейль",        emoji: "🍹",  price: 50,   sortOrder: 3,  imageUrl: "/gifts/wine.webp" },
    { slug: "music-heart", name: "Мелодия сердца", emoji: "🎵",  price: 80,   sortOrder: 4,  imageUrl: "/gifts/music-heart.webp" },
    { slug: "bouquet",     name: "Букет роз",       emoji: "💐",  price: 120,  sortOrder: 5,  imageUrl: "/gifts/bouquet.webp" },
    { slug: "balloon",     name: "Воздушный шар",  emoji: "🎈",  price: 180,  sortOrder: 6,  imageUrl: "/gifts/balloon.webp" },
    { slug: "champagne",   name: "Шампусик",        emoji: "🍾",  price: 300,  sortOrder: 7,  imageUrl: "/gifts/champagne.webp" },
    { slug: "cat",         name: "Котёнок",         emoji: "🐱",  price: 500,  sortOrder: 8,  imageUrl: "/gifts/cat.webp" },
    { slug: "money-rain",  name: "Денежный дождь", emoji: "💸",  price: 1000, sortOrder: 9,  imageUrl: "/gifts/money-rain.webp" },
    { slug: "dream-car",   name: "Машина мечты",   emoji: "🏎",  price: 2500, sortOrder: 10, imageUrl: "/gifts/dream-car.webp" },
  ];

  for (const gift of GIFTS) {
    await db.gift.upsert({
      where: { slug: gift.slug },
      update: { name: gift.name, emoji: gift.emoji, price: gift.price, sortOrder: gift.sortOrder, imageUrl: gift.imageUrl, isActive: true },
      create: { ...gift, isActive: true },
    });
  }
  console.log("Upserted 10 gifts");

  // ── Bulk profiles (50 women + 50 men) ────────────────────────────────────────
  const CITIES = ["Москва","Санкт-Петербург","Новосибирск","Екатеринбург","Казань","Нижний Новгород","Красноярск","Краснодар","Уфа","Ростов-на-Дону","Омск","Самара","Воронеж","Пермь","Сочи","Тюмень","Иркутск","Владивосток","Хабаровск","Волгоград"];
  const BODY = ["Худощавое","Обычное","Спортивное","Пышное","Полное"];
  const HAIR = ["Чёрные","Тёмные","Светлые","Рыжие","Серые"];
  const EYES = ["Карие","Голубые","Зелёные","Серые"];
  const ETHNICS = ["Европейская","Азиатская","Смешанная","Латиноамериканская"];
  const ORIENT = ["Гетеро","Гетеро","Гетеро","Гетеро","Гетеро","Би","Гей/Лесби"];
  const ALL_INTERESTS = ["Фитнес","Музыка","Путешествия","Кино","Чтение","Искусство","Природа","Игры","Технологии","Кулинария","Фото","Мода","Танцы","Спорт","Йога","Велоспорт","Бег","Рисование","Театр","Серфинг","Горы","Клубы","Вечеринки","Кофе","Медитация"];
  const LOOKING = ["Флирт","Общение","Отношения","Секс","Дружба"];
  const pick = <T,>(arr: T[], n: number, seed: number): T[] => {
    const res: T[] = [];
    let s = seed;
    const used = new Set<number>();
    while (res.length < n) { s = (s * 1103515245 + 12345) & 0x7fffffff; const i = s % arr.length; if (!used.has(i)) { used.add(i); res.push(arr[i]); } }
    return res;
  };
  const one = <T,>(arr: T[], seed: number): T => { const s = (seed * 1103515245 + 12345) & 0x7fffffff; return arr[s % arr.length]; };
  const age = (min: number, max: number, seed: number) => { const s = (seed * 6364136223846793005 + 1442695040888963407) & 0x7fffffff; return min + (s % (max - min + 1)); };

  const WOMEN: Array<{ name: string; bios: string }> = [
    { name: "Анастасия",  bios: "Люблю утренний кофе и вечерние прогулки. Ищу человека, с которым не надо притворяться" },
    { name: "Виктория",   bios: "Юрист днём, тусовщица ночью. Не скучаю никогда 💃" },
    { name: "Юлия",       bios: "Книги, коты и хорошее вино — моя формула счастья 📚" },
    { name: "Екатерина",  bios: "Люблю активный отдых и новые впечатления. Поехали куда-нибудь?" },
    { name: "Ольга",      bios: "Повар по призванию. Накормлю и влюблю 🍝" },
    { name: "Наталья",    bios: "Психолог. Умею слушать, ценю честность" },
    { name: "Елена",      bios: "Танцую 10 лет. Жизнь — это движение 🕺" },
    { name: "Ирина",      bios: "Архитектор. Люблю красивые пространства и красивых людей" },
    { name: "Полина",     bios: "Студентка мединститута. Серьёзнее, чем кажусь 😇" },
    { name: "Валерия",    bios: "Путешествую при каждой возможности. Уже 34 страны 🌍" },
    { name: "Ксения",     bios: "SMM-специалист. Умею продавать себя — в хорошем смысле 😏" },
    { name: "Алёна",      bios: "Йога, медитация и хаос по выходным. Такое сочетание" },
    { name: "Светлана",   bios: "Учительница английского. Teach me something new?" },
    { name: "Татьяна",    bios: "Ценю тишину, уют и людей, которые держат слово" },
    { name: "Надежда",    bios: "Живу в моменте. Скучные — не пишите ✌️" },
    { name: "Вера",       bios: "Кондитер. Сделаю торт твоей мечты и съем половину" },
    { name: "Нина",       bios: "Фотограф. Вижу красоту там, где другие не замечают 📷" },
    { name: "Александра", bios: "Программист. Не типичная айтишница, обещаю 🤓" },
    { name: "Кристина",   bios: "Певица в группе. Музыка — это всё, что мне нужно" },
    { name: "Соня",       bios: "Кофеман, интроверт, но с тобой могу разговориться ☕" },
    { name: "Лиза",       bios: "Финансовый аналитик. Считаю деньги, но трачу на впечатления" },
    { name: "Аня",        bios: "Ветеринар. Животные меня любят — хороший знак?" },
    { name: "Регина",     bios: "Модель. Не такая, как думаешь 💁‍♀️" },
    { name: "Камила",     bios: "Дизайнер интерьеров. Мой дом — моя крепость и эстетика" },
    { name: "Лилия",      bios: "Влюблена в море. Живу в Сочи, зову к себе 🌊" },
    { name: "Марина",     bios: "Тренер по бегу. Пробегу с тобой хоть марафон" },
    { name: "Жанна",      bios: "Журналист. Задаю неудобные вопросы — это предупреждение" },
    { name: "Ника",       bios: "Актриса театра. Каждый день — новая роль 🎭" },
    { name: "Ульяна",     bios: "Геолог. Была в местах, куда туристов не возят 🏔️" },
    { name: "Арина",      bios: "Нутрициолог. Расскажу, что ты ешь неправильно 😄" },
    { name: "Яна",        bios: "Художник-иллюстратор. Нарисую тебя, если понравишься" },
    { name: "Милана",     bios: "Риелтор. Найду дорогу к твоему сердцу, как к объекту 🏠" },
    { name: "Снежана",    bios: "Из Новосибирска. Привыкла к холоду, жду тепла от людей" },
    { name: "Кира",       bios: "Биолог. Изучаю жизнь во всех её проявлениях 🔬" },
    { name: "Злата",      bios: "Флорист. Окружаю себя красотой каждый день 🌸" },
    { name: "Рита",       bios: "Стоматолог. Да, все боятся, но потом благодарят 😁" },
    { name: "Вероника",   bios: "Маркетолог. Умею находить нужное среди тысяч вариантов" },
    { name: "Нелли",      bios: "Переводчик с 4 языков. Понимаю всё, включая между строк" },
    { name: "Полина",     bios: "Диджей по выходным. Буду вести твои вечеринки 🎧" },
    { name: "Зарина",     bios: "Хореограф. Научу двигаться так, как раньше не умел" },
    { name: "Таня",       bios: "Мама двух котов. Если они одобрят — всё серьёзно 🐈" },
    { name: "Оксана",     bios: "Бухгалтер, но по характеру — авантюристка. Сюрприз?" },
    { name: "Людмила",    bios: "Врач скорой. Привыкла решать проблемы быстро ⚡" },
    { name: "Дарина",     bios: "Копирайтер. Придумаю тебе лучшее первое сообщение 😉" },
    { name: "Инга",       bios: "Сомелье. Подберу вино под твоё настроение 🍷" },
    { name: "Алиса",      bios: "Игровой дизайнер. Придумываю миры, хочу найти своего человека" },
    { name: "Таисия",     bios: "Историк. Знаю много секретов прошлого — и некоторые настоящего 🏛️" },
    { name: "Галина",     bios: "Массажист. Умею снять напряжение — в самом прямом смысле" },
    { name: "Клавдия",    bios: "Астроном. Смотрю на звёзды и мечтаю о земном 🌠" },
    { name: "Эвелина",    bios: "Спортсменка, комсомолка, красавица. Ищу достойного 💪" },
  ];

  const MEN: Array<{ name: string; bios: string }> = [
    { name: "Александр",  bios: "Предприниматель. Люблю горы, мотоциклы и честных людей 🏔️" },
    { name: "Дмитрий",    bios: "Шеф-повар. Готовлю лучше, чем говорю на свиданиях 🍳" },
    { name: "Андрей",     bios: "Военный в отставке. Надёжный и прямолинейный" },
    { name: "Михаил",     bios: "Архитектор. Строю дома и долгосрочные планы" },
    { name: "Сергей",     bios: "DJ и продюсер. Жизнь под правильный плейлист — кайф 🎵" },
    { name: "Алексей",    bios: "Хирург. Да, работа нервная. Поэтому ценю покой дома" },
    { name: "Максим",     bios: "Стартапер. Запустил 3 проекта, два выжили 😅" },
    { name: "Иван",       bios: "Рыбак и охотник. Романтик с бородой и ружьём 🎣" },
    { name: "Артём",      bios: "Фотограф-путешественник. Покажу мир с другого угла 📸" },
    { name: "Кирилл",     bios: "Программист. Пишу код и плохие шутки. Оба качества прокачиваю" },
    { name: "Владимир",   bios: "Адвокат. Защищаю интересы клиентов и дам 🤝" },
    { name: "Павел",      bios: "Тренер по боксу. Мягкий внутри, жёсткий снаружи" },
    { name: "Роман",      bios: "Режиссёр документального кино. Снимаю жизнь такой, какая она есть" },
    { name: "Денис",      bios: "Финансист. Умею считать деньги и удивлять девушек" },
    { name: "Евгений",    bios: "Пилот гражданской авиации. Летаю над Европой, ищу посадку 😄" },
    { name: "Илья",       bios: "Учитель физики. Объясняю сложное простыми словами ⚗️" },
    { name: "Руслан",     bios: "Профессиональный спортсмен (борьба). Спокойный и сосредоточенный" },
    { name: "Тимур",      bios: "Дизайнер. Вижу красоту в деталях, которые другие не замечают" },
    { name: "Станислав",  bios: "Ресторатор. Знаю все лучшие места в городе, покажу 🍽️" },
    { name: "Виктор",     bios: "Инженер нефтяник. 15 дней работаю, 15 отдыхаю — интенсивно" },
    { name: "Антон",      bios: "Психолог. Выслушаю и не осужу. Обещание профессионала" },
    { name: "Игорь",      bios: "Капитан яхты. Предложу уплыть далеко ⛵" },
    { name: "Олег",       bios: "Учёный, занимаюсь ИИ. Нет, не создаю скайнет 😅" },
    { name: "Леонид",     bios: "Ювелир. Работаю с драгоценностями, умею ценить красоту" },
    { name: "Вадим",      bios: "Актёр сериалов. Нет, не тот, кого ты думаешь 🎬" },
    { name: "Глеб",       bios: "Скалолаз. Моя жизнь — это один большой подъём 🧗" },
    { name: "Даниил",     bios: "Программист игр. Создаю миры, ищу игрока второго 🎮" },
    { name: "Матвей",     bios: "Ландшафтный дизайнер. Превращаю заросли в рай 🌳" },
    { name: "Степан",     bios: "Фермер. Да, настоящий. Есть коровы, огород и трактор" },
    { name: "Захар",      bios: "Барбер. Слушаю всё — и стригу хорошо 💈" },
    { name: "Юрий",       bios: "Историк и путешественник. Исколесил всю Россию 🗺️" },
    { name: "Григорий",   bios: "Нотариус. Скучная работа, весёлая жизнь 📋" },
    { name: "Владислав",  bios: "Мотоциклист. Ищу девушку, которая не попросит ехать тише 🏍️" },
    { name: "Аркадий",    bios: "Сомелье. Расскажу про вино так, что захочешь ещё 🍷" },
    { name: "Пётр",       bios: "Врач-реаниматолог. Привык работать в критических ситуациях" },
    { name: "Фёдор",      bios: "Писатель. Публиковался три раза. Четвёртая книга — про тебя?" },
    { name: "Константин", bios: "CEO небольшой компании. Работаю много, отдыхаю ярко" },
    { name: "Борис",      bios: "Астрофизик. Изучаю чёрные дыры и никак не найду выхода из них 🌌" },
    { name: "Вячеслав",   bios: "Геолог. Нашёл залежи нефти, не нашёл свою половину" },
    { name: "Лев",        bios: "Художник. Рисую маслом, думаю акварельно 🎨" },
    { name: "Семён",      bios: "Таксист-философ. Выслушаю твои проблемы и предложу решение 🚖" },
    { name: "Егор",       bios: "Строитель. Руки из правильного места, голова тоже 🏗️" },
    { name: "Георгий",    bios: "Хоккеист на полставки. Жёсткий на льду, мягкий дома 🏒" },
    { name: "Анатолий",   bios: "Радиоведущий. Голос — моё оружие 🎙️" },
    { name: "Валентин",   bios: "Кинокритик. Знаю все хорошие фильмы и рестораны" },
    { name: "Тихон",      bios: "Монах в прошлом, ищу грешницу в настоящем 😈" },
    { name: "Яков",       bios: "Ветеринар. Животные и дети меня любят — это что-то значит" },
    { name: "Геннадий",   bios: "Риелтор. Продам тебе не только квартиру, но и мечту 🏠" },
    { name: "Валерий",    bios: "Бегун-ультрамарафонец. 100 км — это разминка ⚡" },
    { name: "Николай",    bios: "Повар на яхте. Кормлю богатых людей, сам не богатый, но весёлый" },
  ];

  const hash100 = await bcrypt.hash("password123", 10);

  let created = 0;
  for (let i = 0; i < WOMEN.length; i++) {
    const w = WOMEN[i];
    const slug = w.name.toLowerCase().replace(/[^a-zа-яё]/gi, "");
    const email = `${slug}${i + 1}@bulk.vm`;
    const exists = await db.user.findUnique({ where: { email } });
    if (exists) continue;

    const s = (i + 1) * 7919;
    const birthYear = 2006 - age(18, 33, s);
    const bmonth = one([1,2,3,4,5,6,7,8,9,10,11,12], s + 1);
    const bday = one([1,5,8,12,15,17,19,22,25,28], s + 2);
    const nInterests = 2 + (s % 3);
    const interests = pick(ALL_INTERESTS, nInterests, s + 3).join(",");
    const nLooking = 1 + (s % 2);
    const lookingFor = pick(LOOKING, nLooking, s + 4).join(",");

    const user = await db.user.create({ data: { email, password: hash100 } });
    await db.profile.create({
      data: {
        userId: user.id,
        username: `${slug}_${i + 1}`,
        displayName: w.name,
        gender: "Женский",
        orientation: one(ORIENT, s + 5),
        birthDate: new Date(birthYear, bmonth - 1, bday),
        height: 155 + (s % 25),
        bodyType: one(BODY, s + 6),
        hairColor: one(HAIR, s + 7),
        eyeColor: one(EYES, s + 8),
        ethnicity: one(ETHNICS, s + 9),
        hasTattoos: (s % 3) === 0,
        hasPiercings: (s % 4) < 2,
        lookingFor,
        interests,
        bio: w.bios,
        city: one(CITIES, s + 10),
        country: "RU",
        prefGender: one(["male", "female", "any"], s + 11),
        prefBodyTypes: "",
        prefHairColors: "",
        prefAgeMin: 18,
        prefAgeMax: 45,
        avatarUrl: null,
      },
    });
    created++;
  }

  for (let i = 0; i < MEN.length; i++) {
    const m = MEN[i];
    const slug = m.name.toLowerCase().replace(/[^a-zа-яё]/gi, "");
    const email = `${slug}${i + 1}m@bulk.vm`;
    const exists = await db.user.findUnique({ where: { email } });
    if (exists) continue;

    const s = (i + 51) * 6271;
    const birthYear = 2006 - age(18, 40, s);
    const bmonth = one([1,2,3,4,5,6,7,8,9,10,11,12], s + 1);
    const bday = one([1,5,8,12,15,17,19,22,25,28], s + 2);
    const nInterests = 2 + (s % 3);
    const interests = pick(ALL_INTERESTS, nInterests, s + 3).join(",");
    const nLooking = 1 + (s % 2);
    const lookingFor = pick(LOOKING, nLooking, s + 4).join(",");

    const user = await db.user.create({ data: { email, password: hash100 } });
    await db.profile.create({
      data: {
        userId: user.id,
        username: `${slug}${i + 1}m`,
        displayName: m.name,
        gender: "Мужской",
        orientation: one(ORIENT, s + 5),
        birthDate: new Date(birthYear, bmonth - 1, bday),
        height: 170 + (s % 25),
        bodyType: one(BODY, s + 6),
        hairColor: one(HAIR, s + 7),
        eyeColor: one(EYES, s + 8),
        ethnicity: one(ETHNICS, s + 9),
        hasTattoos: (s % 4) === 0,
        hasPiercings: (s % 7) === 0,
        lookingFor,
        interests,
        bio: m.bios,
        city: one(CITIES, s + 10),
        country: "RU",
        prefGender: one(["male", "female", "any"], s + 11),
        prefBodyTypes: "",
        prefHairColors: "",
        prefAgeMin: 18,
        prefAgeMax: 50,
        avatarUrl: null,
      },
    });
    created++;
  }

  console.log(`Created ${created} bulk profiles`);

  console.log("Done!");
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect());
