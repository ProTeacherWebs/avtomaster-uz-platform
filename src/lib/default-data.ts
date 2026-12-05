export interface SiteContentMap {
  brand_name: string;
  hero_title: string;
  hero_subtitle: string;
  phone: string;
  address: string;
  work_hours: string;
  telegram_handle: string;
  about_text: string;
}

export interface ServiceItem {
  id: number;
  category: string;
  name: string;
  description: string;
  priceUzs: number;
  durationMin: number;
  isActive: boolean;
  sortOrder: number;
}

export interface ChatMessageItem {
  id: number;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  source: "user" | "db" | "ai";
  faqId?: number | null;
  isEdited: boolean;
  createdAt: string;
}

export const DEFAULT_SITE_CONTENT: SiteContentMap = {
  brand_name: "AvtoMaster UZ",
  hero_title: "Ремонт и плановое ТО автомобилей в Ташкенте с понятной сметой до начала работ",
  hero_subtitle:
    "Обслуживаем Chevrolet, Kia, Hyundai, BYD и Toyota. Фиксируем стоимость в сумах до подъёма на пост и выдаём гарантийный лист на выполненные работы.",
  phone: "+998 98 750 00 05",
  address: "г. Ташкент, Мирзо-Улугбекский район, ул. Буюк Ипак Йули, 142Б",
  work_hours: "Пн–Сб: 08:30 – 20:00, Вс: 09:30 – 17:00",
  telegram_handle: "@avtomaster_uz_bot",
  about_text:
    "Шесть оборудованных постов, стенд 3D развал-схождения, дилерские сканеры для электроники и склад оригинальных расходников на месте.",
};

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 1,
    category: "ТО и масла",
    name: "Замена моторного масла и фильтра",
    description: "Слив отработанного масла, замена масляного фильтра, проверка уровней технических жидкостей.",
    priceUzs: 180000,
    durationMin: 35,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 2,
    category: "ТО и масла",
    name: "Частичная замена масла АКПП",
    description: "Обновление трансмиссионной жидкости с контролем уровня по температуре коробки.",
    priceUzs: 420000,
    durationMin: 60,
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 3,
    category: "ТО и масла",
    name: "Замена воздушного и салонного фильтров",
    description: "Очистка корпуса воздушного фильтра и установка новых фильтрующих элементов.",
    priceUzs: 90000,
    durationMin: 20,
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 4,
    category: "Диагностика",
    name: "Компьютерная диагностика ЭБУ",
    description: "Чтение и расшифровка ошибок двигателя, АКПП, ABS и климат-контроля с распечаткой отчёта.",
    priceUzs: 150000,
    durationMin: 30,
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 5,
    category: "Диагностика",
    name: "Комплексная проверка перед покупкой",
    description: "Осмотр ходовой на подъёмнике, компьютерная диагностика, замер ЛКП кузова и тест-драйв.",
    priceUzs: 450000,
    durationMin: 90,
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 6,
    category: "Ходовая",
    name: "3D развал-схождение (обе оси)",
    description: "Регулировка углов установки колёс на калиброванном 3D стенде с проверкой давления шин.",
    priceUzs: 220000,
    durationMin: 45,
    isActive: true,
    sortOrder: 6,
  },
  {
    id: 7,
    category: "Ходовая",
    name: "Замена амортизаторов (пара)",
    description: "Демонтаж изношенных стоек, установка новых амортизаторов и проверка опорных подшипников.",
    priceUzs: 380000,
    durationMin: 90,
    isActive: true,
    sortOrder: 7,
  },
  {
    id: 8,
    category: "Тормоза",
    name: "Замена тормозных колодок (одна ось)",
    description: "Замена колодок, чистка и смазка направляющих суппортов, проверка толщины дисков.",
    priceUzs: 160000,
    durationMin: 40,
    isActive: true,
    sortOrder: 8,
  },
  {
    id: 9,
    category: "Тормоза",
    name: "Проточка тормозных дисков (пара)",
    description: "Устранение биения руля при торможении без снятия дисков со ступицы.",
    priceUzs: 320000,
    durationMin: 70,
    isActive: true,
    sortOrder: 9,
  },
  {
    id: 10,
    category: "Двигатель",
    name: "Замена комплекта ремня ГРМ",
    description: "Замена ремня, роликов и проверка водяного насоса с выставлением меток по специнструменту.",
    priceUzs: 850000,
    durationMin: 180,
    isActive: true,
    sortOrder: 10,
  },
  {
    id: 11,
    category: "Двигатель",
    name: "Чистка дроссельной заслонки и адаптация",
    description: "Промывка узла от нагара, замена прокладки и программная адаптация холостого хода.",
    priceUzs: 240000,
    durationMin: 50,
    isActive: true,
    sortOrder: 11,
  },
];

export const DEFAULT_FAQ_ENTRIES = [
  {
    question: "Сколько стоит замена масла в двигателе?",
    answer:
      "Работа по замене моторного масла и фильтра стоит 180 000 сум и занимает около 35 минут. Масло и фильтр можно привезти свои или подобрать у нас на складе.",
    keywords: "замена масла, масло, двигатель, фильтр, стоимость масла",
    source: "admin" as const,
  },
  {
    question: "Какой у вас график работы и где вы находитесь?",
    answer:
      "Мы находимся в Ташкенте, Мирзо-Улугбекский район, ул. Буюк Ипак Йули, 142Б. Работаем Пн–Сб с 08:30 до 20:00, в воскресенье с 09:30 до 17:00. Телефон: +998 98 750 00 05.",
    keywords: "адрес, график, время работы, где находитесь, контакты, телефон",
    source: "admin" as const,
  },
  {
    question: "Сколько стоит компьютерная диагностика автомобиля?",
    answer:
      "Компьютерная диагностика всех электронных блоков (двигатель, АКПП, ABS, климат) стоит 150 000 сум. По итогам выдаём расшифровку кодов ошибок и рекомендации мастера.",
    keywords: "диагностика, ошибки, сканер, чек, check engine",
    source: "admin" as const,
  },
  {
    question: "Делаете ли вы 3D развал-схождение?",
    answer:
      "Да, 3D развал-схождение обеих осей стоит 220 000 сум, занимает 45 минут. Перед регулировкой мастер бесплатно проверяет люфты в ходовой части.",
    keywords: "развал, схождение, 3d, колеса, тянет руль",
    source: "admin" as const,
  },
  {
    question: "Даёте ли вы гарантию на ремонт?",
    answer:
      "Да, на все выполненные работы выдаём заказ-наряд с гарантией 6 месяцев или 10 000 км пробега.",
    keywords: "гарантия, заказ-наряд, качество",
    source: "admin" as const,
  },
];
