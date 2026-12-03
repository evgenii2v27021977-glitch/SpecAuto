/* Учебные проекты. Исходные CAD-файлы в эти примеры не входят. */
globalThis.DEMOS = [
  {
    "key": "gearbox",
    "name": "Червячный редуктор",
    "designation": "РЧ-063.00.000",
    "description": "Одноступенчатый редуктор с червячной передачей и двумя опорами выходного вала.",
    "asset": "assets/gearbox-small.webp",
    "configuration": "Основная",
    "definitions": [
      {
        "id": "train",
        "Designation": "РЧ-063.01.000",
        "Name": "Узел червячного колеса",
        "Category": "Сборочные единицы",
        "Material": "",
        "Mass": null,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": ""
      },
      {
        "id": "shaft",
        "Designation": "РЧ-063.01.002",
        "Name": "Вал колеса",
        "Category": "Детали",
        "Material": "Сталь 45",
        "Mass": 0.78,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Drawing": "РЧ-063.01.002.pdf"
      },
      {
        "id": "wheel",
        "Designation": "РЧ-063.01.001",
        "Name": "Колесо червячное",
        "Category": "Детали",
        "Material": "БрО10Ф1",
        "Mass": 1.84,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "key",
        "Designation": "DIN 6885-A 8×7×32",
        "Name": "Шпонка призматическая 8×7×32",
        "Category": "Стандартные изделия",
        "Material": "Сталь 45",
        "Mass": 0.014,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Standard": "DIN 6885-1"
      },
      {
        "id": "support",
        "Designation": "РЧ-063.02.000",
        "Name": "Опора подшипниковая",
        "Category": "Сборочные единицы",
        "Material": "",
        "Mass": null,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": ""
      },
      {
        "id": "bearing",
        "Designation": "6205-2RS",
        "Name": "Подшипник радиальный 25×52×15",
        "Category": "Прочие изделия",
        "Material": "",
        "Mass": 0.13,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Manufacturer": "Учебный каталог",
        "PartNumber": "BR-6205-2RS"
      },
      {
        "id": "plate",
        "Designation": "РЧ-063.02.001",
        "Name": "Крышка подшипника",
        "Category": "Детали",
        "Material": "",
        "Mass": 0.18,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "screw",
        "Designation": "ISO 4762 M6×20",
        "Name": "Винт М6×20",
        "Category": "Стандартные изделия",
        "Material": "Сталь 8.8",
        "Mass": 0.006,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Standard": "ISO 4762"
      },
      {
        "id": "housing",
        "Designation": "РЧ-063.00.001",
        "Name": "Корпус редуктора",
        "Category": "Детали",
        "Material": "СЧ20",
        "Mass": 5.4,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "worm",
        "Designation": "РЧ-063.00.002",
        "Name": "Червяк",
        "Category": "Детали",
        "Material": "Сталь 40Х",
        "Mass": 0.69,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "ring",
        "Designation": "DIN 472-52",
        "Name": "Кольцо стопорное 52",
        "Category": "Стандартные изделия",
        "Material": "Сталь пружинная",
        "Mass": 0.004,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Standard": "DIN 472"
      },
      {
        "id": "seal",
        "Designation": "АС-25×40×7",
        "Name": "Манжета выходного вала",
        "Category": "Прочие изделия",
        "Material": "NBR",
        "Mass": 0.014,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Manufacturer": "Учебный каталог",
        "PartNumber": "SE-254007"
      }
    ],
    "occurrences": [
      {
        "id": "o-train",
        "definitionId": "train",
        "parentId": null,
        "Quantity": 1
      },
      {
        "id": "o-shaft",
        "definitionId": "shaft",
        "parentId": "o-train",
        "Quantity": 1
      },
      {
        "id": "o-wheel",
        "definitionId": "wheel",
        "parentId": "o-train",
        "Quantity": 1
      },
      {
        "id": "o-key",
        "definitionId": "key",
        "parentId": "o-train",
        "Quantity": 1
      },
      {
        "id": "o-support",
        "definitionId": "support",
        "parentId": null,
        "Quantity": 2
      },
      {
        "id": "o-bearing",
        "definitionId": "bearing",
        "parentId": "o-support",
        "Quantity": 1
      },
      {
        "id": "o-plate",
        "definitionId": "plate",
        "parentId": "o-support",
        "Quantity": 1
      },
      {
        "id": "o-screw",
        "definitionId": "screw",
        "parentId": "o-support",
        "Quantity": 4
      },
      {
        "id": "o-ring",
        "definitionId": "ring",
        "parentId": "o-support",
        "Quantity": 1
      },
      {
        "id": "o-housing",
        "definitionId": "housing",
        "parentId": null,
        "Quantity": 1
      },
      {
        "id": "o-worm",
        "definitionId": "worm",
        "parentId": null,
        "Quantity": 1
      },
      {
        "id": "o-seal",
        "definitionId": "seal",
        "parentId": null,
        "Quantity": 2
      }
    ],
    "drawings": [
      {
        "path": "data/gearbox-drawing.pdf",
        "filename": "РЧ-063.01.002.pdf",
        "definitionId": "shaft",
        "title": "Вал колеса",
        "sheets": 1,
        "format": "A4"
      }
    ]
  },
  {
    "key": "conveyor",
    "name": "Ленточный транспортёр",
    "designation": "ТЛ-400.00.000",
    "description": "Транспортёр с тремя роликоопорами, приводным барабаном и замкнутой лентой.",
    "asset": "assets/conveyor.webp",
    "configuration": "Основная",
    "definitions": [
      {
        "id": "frame",
        "Designation": "ТЛ-400.01.000",
        "Name": "Рама транспортёра",
        "Category": "Сборочные единицы",
        "Material": "",
        "Mass": null,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": ""
      },
      {
        "id": "rail",
        "Designation": "ТЛ-400.01.001",
        "Name": "Балка продольная",
        "Category": "Детали",
        "Material": "Сталь Ст3сп",
        "Mass": 4.28,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "cross",
        "Designation": "ТЛ-400.01.002",
        "Name": "Поперечина",
        "Category": "Детали",
        "Material": "Сталь Ст3сп",
        "Mass": 0.95,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "roller",
        "Designation": "ТЛ-400.02.000",
        "Name": "Роликоопора",
        "Category": "Сборочные единицы",
        "Material": "",
        "Mass": null,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": ""
      },
      {
        "id": "axle",
        "Designation": "ТЛ-400.02.001",
        "Name": "Ось ролика",
        "Category": "Детали",
        "Material": "Сталь 45",
        "Mass": 0.86,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Drawing": "ТЛ-400.02.001.pdf"
      },
      {
        "id": "sleeve",
        "Designation": "ТЛ-400.02.002",
        "Name": "Втулка дистанционная",
        "Category": "Детали",
        "Material": "",
        "Mass": 0.028,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "bolt",
        "Designation": "ISO 4017 M8×25",
        "Name": "Болт М8×25",
        "Category": "Стандартные изделия",
        "Material": "Сталь 8.8",
        "Mass": 0.017,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Standard": "ISO 4017"
      },
      {
        "id": "washer",
        "Designation": "ISO 7089-8",
        "Name": "Шайба плоская 8",
        "Category": "Стандартные изделия",
        "Material": "Сталь",
        "Mass": 0.002,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Standard": "ISO 7089"
      },
      {
        "id": "bearing",
        "Designation": "6203-2RS",
        "Name": "Подшипник ролика",
        "Category": "Прочие изделия",
        "Material": "",
        "Mass": 0.064,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Manufacturer": "Учебный каталог",
        "PartNumber": "BR-6203-2RS"
      },
      {
        "id": "belt",
        "Designation": "ЛТ-400/2",
        "Name": "Лента бесконечная 400 мм",
        "Category": "Прочие изделия",
        "Material": "ПВХ",
        "Mass": 3.5,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Manufacturer": "Учебный каталог",
        "PartNumber": "BL-400-2400"
      },
      {
        "id": "drum",
        "Designation": "ТЛ-400.00.003",
        "Name": "Барабан приводной",
        "Category": "Детали",
        "Material": "Сталь 20",
        "Mass": 3.3,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      }
    ],
    "occurrences": [
      {
        "id": "o-frame",
        "definitionId": "frame",
        "parentId": null,
        "Quantity": 1
      },
      {
        "id": "o-rail",
        "definitionId": "rail",
        "parentId": "o-frame",
        "Quantity": 2
      },
      {
        "id": "o-cross",
        "definitionId": "cross",
        "parentId": "o-frame",
        "Quantity": 3
      },
      {
        "id": "o-roller",
        "definitionId": "roller",
        "parentId": null,
        "Quantity": 3
      },
      {
        "id": "o-axle",
        "definitionId": "axle",
        "parentId": "o-roller",
        "Quantity": 1
      },
      {
        "id": "o-sleeve",
        "definitionId": "sleeve",
        "parentId": "o-roller",
        "Quantity": 2
      },
      {
        "id": "o-bolt",
        "definitionId": "bolt",
        "parentId": "o-roller",
        "Quantity": 4
      },
      {
        "id": "o-washer",
        "definitionId": "washer",
        "parentId": "o-roller",
        "Quantity": 4
      },
      {
        "id": "o-bearing",
        "definitionId": "bearing",
        "parentId": "o-roller",
        "Quantity": 2
      },
      {
        "id": "o-belt",
        "definitionId": "belt",
        "parentId": null,
        "Quantity": 1
      },
      {
        "id": "o-drum",
        "definitionId": "drum",
        "parentId": null,
        "Quantity": 1
      }
    ],
    "drawings": [
      {
        "path": "data/conveyor-drawing.pdf",
        "filename": "ТЛ-400.02.001.pdf",
        "definitionId": "axle",
        "title": "Ось ролика",
        "sheets": 1,
        "format": "A4"
      }
    ]
  },
  {
    "key": "jack",
    "name": "Винтовой домкрат",
    "designation": "ДВ-020.00.000",
    "description": "Винтовая пара, опорный узел и рукоятка с двумя наконечниками.",
    "asset": "assets/jack.webp",
    "configuration": "Основная",
    "definitions": [
      {
        "id": "drive",
        "Designation": "ДВ-020.01.000",
        "Name": "Винтовая пара",
        "Category": "Сборочные единицы",
        "Material": "",
        "Mass": null,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": ""
      },
      {
        "id": "spindle",
        "Designation": "ДВ-020.01.001",
        "Name": "Винт грузовой",
        "Category": "Детали",
        "Material": "Сталь 40Х",
        "Mass": 0.72,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "nut",
        "Designation": "ДВ-020.01.002",
        "Name": "Гайка грузовая",
        "Category": "Детали",
        "Material": "БрАЖ9-4",
        "Mass": 0.155,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "base",
        "Designation": "ДВ-020.00.001",
        "Name": "Основание домкрата",
        "Category": "Детали",
        "Material": "Сталь 20",
        "Mass": 1.84,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "handle",
        "Designation": "ДВ-020.02.000",
        "Name": "Рукоятка",
        "Category": "Сборочные единицы",
        "Material": "",
        "Mass": null,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": ""
      },
      {
        "id": "bar",
        "Designation": "ДВ-020.02.001",
        "Name": "Стержень рукоятки",
        "Category": "Детали",
        "Material": "Сталь 20",
        "Mass": 0.148,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Drawing": "ДВ-020.02.001.pdf"
      },
      {
        "id": "grip",
        "Designation": "ДВ-020.02.002",
        "Name": "Наконечник рукоятки",
        "Category": "Детали",
        "Material": "",
        "Mass": 0.027,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "bearing",
        "Designation": "51104",
        "Name": "Подшипник упорный",
        "Category": "Прочие изделия",
        "Material": "",
        "Mass": 0.029,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Manufacturer": "Учебный каталог",
        "PartNumber": "TH-51104"
      },
      {
        "id": "pad",
        "Designation": "ДВ-020.00.003",
        "Name": "Опора поворотная",
        "Category": "Детали",
        "Material": "Сталь 45",
        "Mass": 0.16,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "bolt",
        "Designation": "ISO 4017 M8×20",
        "Name": "Болт М8×20",
        "Category": "Стандартные изделия",
        "Material": "Сталь 8.8",
        "Mass": 0.015,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Standard": "ISO 4017"
      },
      {
        "id": "washer",
        "Designation": "ISO 7089-8",
        "Name": "Шайба плоская 8",
        "Category": "Стандартные изделия",
        "Material": "Сталь",
        "Mass": 0.002,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Standard": "ISO 7089"
      }
    ],
    "occurrences": [
      {
        "id": "o-drive",
        "definitionId": "drive",
        "parentId": null,
        "Quantity": 1
      },
      {
        "id": "o-spindle",
        "definitionId": "spindle",
        "parentId": "o-drive",
        "Quantity": 1
      },
      {
        "id": "o-nut",
        "definitionId": "nut",
        "parentId": "o-drive",
        "Quantity": 1
      },
      {
        "id": "o-base",
        "definitionId": "base",
        "parentId": null,
        "Quantity": 1
      },
      {
        "id": "o-handle",
        "definitionId": "handle",
        "parentId": null,
        "Quantity": 1
      },
      {
        "id": "o-bar",
        "definitionId": "bar",
        "parentId": "o-handle",
        "Quantity": 1
      },
      {
        "id": "o-grip",
        "definitionId": "grip",
        "parentId": "o-handle",
        "Quantity": 2
      },
      {
        "id": "o-bearing",
        "definitionId": "bearing",
        "parentId": null,
        "Quantity": 1
      },
      {
        "id": "o-pad",
        "definitionId": "pad",
        "parentId": null,
        "Quantity": 1
      },
      {
        "id": "o-bolt",
        "definitionId": "bolt",
        "parentId": null,
        "Quantity": 4
      },
      {
        "id": "o-washer",
        "definitionId": "washer",
        "parentId": null,
        "Quantity": 4
      }
    ],
    "drawings": [
      {
        "path": "data/jack-drawing.pdf",
        "filename": "ДВ-020.02.001.pdf",
        "definitionId": "bar",
        "title": "Стержень рукоятки",
        "sheets": 1,
        "format": "A4"
      }
    ]
  },
  {
    "key": "gripper",
    "name": "Механический захват",
    "designation": "ЗМ-050.00.000",
    "description": "Параллельный захват с двумя подвижными губками и сменными накладками.",
    "asset": "assets/gripper.webp",
    "configuration": "Основная",
    "definitions": [
      {
        "id": "slider",
        "Designation": "ЗМ-050.01.000",
        "Name": "Узел подвижной губки",
        "Category": "Сборочные единицы",
        "Material": "",
        "Mass": null,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": ""
      },
      {
        "id": "jaw",
        "Designation": "ЗМ-050.01.001",
        "Name": "Губка подвижная",
        "Category": "Детали",
        "Material": "Сталь 40Х",
        "Mass": 0.28,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "pad",
        "Designation": "ЗМ-050.01.002",
        "Name": "Накладка губки",
        "Category": "Детали",
        "Material": "Полиамид ПА6",
        "Mass": 0.025,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Drawing": "ЗМ-050.01.002.pdf"
      },
      {
        "id": "screw",
        "Designation": "ISO 4762 M5×12",
        "Name": "Винт М5×12",
        "Category": "Стандартные изделия",
        "Material": "Сталь 8.8",
        "Mass": 0.004,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Standard": "ISO 4762"
      },
      {
        "id": "body",
        "Designation": "ЗМ-050.00.001",
        "Name": "Корпус захвата",
        "Category": "Детали",
        "Material": "Д16Т",
        "Mass": 0.62,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "guide",
        "Designation": "ЗМ-050.00.002",
        "Name": "Направляющая",
        "Category": "Детали",
        "Material": "Сталь 45",
        "Mass": 0.084,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "link",
        "Designation": "ЗМ-050.00.003",
        "Name": "Тяга приводная",
        "Category": "Детали",
        "Material": "",
        "Mass": 0.047,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "DrawingRequired": false
      },
      {
        "id": "pin",
        "Designation": "ISO 8734 4×16",
        "Name": "Штифт цилиндрический 4×16",
        "Category": "Стандартные изделия",
        "Material": "Сталь",
        "Mass": 0.002,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Standard": "ISO 8734"
      },
      {
        "id": "spring",
        "Designation": "ПР-14×28",
        "Name": "Пружина возвратная",
        "Category": "Прочие изделия",
        "Material": "Сталь пружинная",
        "Mass": 0.009,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Manufacturer": "Учебный каталог",
        "PartNumber": "SP-1428"
      },
      {
        "id": "bush",
        "Designation": "BU-0810",
        "Name": "Втулка скольжения 8×10",
        "Category": "Прочие изделия",
        "Material": "Бронза",
        "Mass": 0.007,
        "Unit": "шт.",
        "Configuration": "Основная",
        "Revision": "A",
        "FilePath": "",
        "Manufacturer": "Учебный каталог",
        "PartNumber": "BU-0810"
      }
    ],
    "occurrences": [
      {
        "id": "o-slider",
        "definitionId": "slider",
        "parentId": null,
        "Quantity": 2
      },
      {
        "id": "o-jaw",
        "definitionId": "jaw",
        "parentId": "o-slider",
        "Quantity": 1
      },
      {
        "id": "o-pad",
        "definitionId": "pad",
        "parentId": "o-slider",
        "Quantity": 1
      },
      {
        "id": "o-screw",
        "definitionId": "screw",
        "parentId": "o-slider",
        "Quantity": 2
      },
      {
        "id": "o-bush",
        "definitionId": "bush",
        "parentId": "o-slider",
        "Quantity": 2
      },
      {
        "id": "o-body",
        "definitionId": "body",
        "parentId": null,
        "Quantity": 1
      },
      {
        "id": "o-guide",
        "definitionId": "guide",
        "parentId": null,
        "Quantity": 2
      },
      {
        "id": "o-link",
        "definitionId": "link",
        "parentId": null,
        "Quantity": 2
      },
      {
        "id": "o-pin",
        "definitionId": "pin",
        "parentId": null,
        "Quantity": 2
      },
      {
        "id": "o-spring",
        "definitionId": "spring",
        "parentId": null,
        "Quantity": 2
      }
    ],
    "drawings": [
      {
        "path": "data/gripper-drawing.pdf",
        "filename": "ЗМ-050.01.002.pdf",
        "definitionId": "pad",
        "title": "Накладка губки",
        "sheets": 1,
        "format": "A4"
      }
    ]
  }
];
