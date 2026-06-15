export type Species = 'dog' | 'cat';
export type Gender = 'male' | 'female';
export type IngredientCategory = 'protein' | 'carb' | 'vegetable' | 'fruit' | 'supplement';
export type RecipeStatus = 'approved' | 'pending' | 'rejected';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type NotificationType = 'system' | 'reminder' | 'warning';

export interface Pet {
  id: string;
  name: string;
  species: Species;
  breed: string;
  gender: Gender;
  birthday: string;
  weight: number;
  avatar: string;
  activityLevel: 'low' | 'moderate' | 'high';
  allergies: string[];
  createdAt: string;
}

export interface Nutrition {
  protein: number;
  fat: number;
  carbs: number;
  calories: number;
  fiber: number;
}

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  nutrition: Nutrition;
  toxicTo: Species[];
  unit: string;
  image: string;
  description: string;
  tags: string[];
}

export interface RecipeIngredient {
  ingredientId: string;
  amount: number;
}

export interface Recipe {
  id: string;
  name: string;
  author: string;
  status: RecipeStatus;
  suitableFor: Species[];
  mealType: MealType;
  ingredients: RecipeIngredient[];
  steps: string[];
  nutritionInfo: Nutrition;
  coverImage: string;
  description: string;
  difficulty: Difficulty;
  cookTime: number;
  servings: number;
  tags: string[];
  createdAt: string;
}

export interface FeedingRecord {
  id: string;
  petId: string;
  recipeId: string | null;
  ingredients: RecipeIngredient[] | null;
  mealType: MealType;
  amount: number;
  feedingTime: string;
  note: string | null;
  createdAt: string;
  completed: boolean;
  actualTime?: string;
  actualAmount?: number;
  petMood?: string;
  digestion?: string;
  notes?: string;
}

export interface Notification {
  id: string;
  title: string;
  content: string;
  type: NotificationType;
  petId: string | null;
  read: boolean;
  createdAt: string;
}

const counters: Record<string, number> = {
  pet: 0,
  ing: 0,
  rec: 0,
  feed: 0,
  notif: 0,
};

function generateId(prefix: string): string {
  counters[prefix]++;
  return `${prefix}_${String(counters[prefix]).padStart(4, '0')}`;
}

type CollectionName = 'pets' | 'ingredients' | 'recipes' | 'feedingRecords' | 'notifications';

class MemoryDatabase {
  private pets: Map<string, Pet> = new Map();
  private ingredients: Map<string, Ingredient> = new Map();
  private recipes: Map<string, Recipe> = new Map();
  private feedingRecords: Map<string, FeedingRecord> = new Map();
  private notifications: Map<string, Notification> = new Map();

  private getMap<T>(collection: CollectionName): Map<string, T> {
    switch (collection) {
      case 'pets':
        return this.pets as Map<string, T>;
      case 'ingredients':
        return this.ingredients as Map<string, T>;
      case 'recipes':
        return this.recipes as Map<string, T>;
      case 'feedingRecords':
        return this.feedingRecords as Map<string, T>;
      case 'notifications':
        return this.notifications as Map<string, T>;
    }
  }

  insert<T extends { id?: string }>(collection: CollectionName, data: T & { id?: string }): T {
    const map = this.getMap<T>(collection);
    const prefixMap: Record<CollectionName, string> = {
      pets: 'pet',
      ingredients: 'ing',
      recipes: 'rec',
      feedingRecords: 'feed',
      notifications: 'notif',
    };
    const id = data.id || generateId(prefixMap[collection]);
    const record = { ...data, id } as T;
    map.set(id, record);
    return record;
  }

  findById<T>(collection: CollectionName, id: string): T | undefined {
    const map = this.getMap<T>(collection);
    return map.get(id);
  }

  find<T>(collection: CollectionName, predicate?: (item: T) => boolean): T[] {
    const map = this.getMap<T>(collection);
    const items = Array.from(map.values());
    return predicate ? items.filter(predicate) : items;
  }

  findOne<T>(collection: CollectionName, predicate: (item: T) => boolean): T | undefined {
    const map = this.getMap<T>(collection);
    return Array.from(map.values()).find(predicate);
  }

  update<T extends { id: string }>(collection: CollectionName, id: string, data: Partial<T>): T | undefined {
    const map = this.getMap<T>(collection);
    const existing = map.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...data, id } as T;
    map.set(id, updated);
    return updated;
  }

  remove(collection: CollectionName, id: string): boolean {
    const map = this.getMap(collection);
    return map.delete(id);
  }

  count(collection: CollectionName): number {
    return this.getMap(collection).size;
  }

  clear(collection: CollectionName): void {
    this.getMap(collection).clear();
  }

  getPetById(petId: string): Pet | undefined {
    return this.findById<Pet>('pets', petId);
  }

  getIngredientById(ingredientId: string): Ingredient | undefined {
    return this.findById<Ingredient>('ingredients', ingredientId);
  }

  getRecipeById(recipeId: string): Recipe | undefined {
    return this.findById<Recipe>('recipes', recipeId);
  }

  getApprovedRecipesBySpecies(species: Species): Recipe[] {
    return this.find<Recipe>('recipes', r => r.status === 'approved' && r.suitableFor.includes(species));
  }

  getAllPets(): Pet[] {
    return this.find<Pet>('pets');
  }

  getAllIngredients(): Ingredient[] {
    return this.find<Ingredient>('ingredients');
  }

  getAllRecipes(): Recipe[] {
    return this.find<Recipe>('recipes');
  }

  getFeedingRecordsByPetId(petId: string): FeedingRecord[] {
    return this.find<FeedingRecord>('feedingRecords', r => r.petId === petId);
  }

  getUnreadNotifications(): Notification[] {
    return this.find<Notification>('notifications', n => !n.read);
  }
}

export const db = new MemoryDatabase();

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

function formatDate(d: Date): string {
  return d.toISOString();
}

function initPets() {
  const pets: Pet[] = [
    {
      id: generateId('pet'),
      name: '豆豆',
      species: 'dog',
      breed: '金毛寻回犬',
      gender: 'male',
      birthday: formatDate(new Date('2021-03-15')),
      weight: 28.5,
      avatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=golden%20retriever%20dog%20portrait%20friendly%20happy&image_size=square',
      activityLevel: 'high',
      allergies: ['鸡肉'],
      createdAt: formatDate(daysAgo(180)),
    },
    {
      id: generateId('pet'),
      name: '咪咪',
      species: 'cat',
      breed: '英国短毛猫',
      gender: 'female',
      birthday: formatDate(new Date('2022-08-20')),
      weight: 4.2,
      avatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=british%20shorthair%20cat%20grey%20cute%20portrait&image_size=square',
      activityLevel: 'moderate',
      allergies: [],
      createdAt: formatDate(daysAgo(120)),
    },
    {
      id: generateId('pet'),
      name: '旺财',
      species: 'dog',
      breed: '柴犬',
      gender: 'male',
      birthday: formatDate(new Date('2023-01-10')),
      weight: 10.8,
      avatar: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=shiba%20inu%20dog%20cute%20smiling%20portrait&image_size=square',
      activityLevel: 'moderate',
      allergies: [],
      createdAt: formatDate(daysAgo(90)),
    },
  ];
  pets.forEach(p => db.insert('pets', p));
  return pets;
}

function n(p: Partial<Nutrition> & { calories: number; protein: number; fat: number; carbs: number }): Nutrition {
  return {
    calories: p.calories,
    protein: p.protein,
    fat: p.fat,
    carbs: p.carbs,
    fiber: p.fiber ?? 0,
  };
}

function initIngredients() {
  const ingredients: Ingredient[] = [
    {
      id: generateId('ing'),
      name: '鸡胸肉',
      category: 'protein',
      nutrition: n({ calories: 165, protein: 31, fat: 3.6, carbs: 0, fiber: 0 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '优质瘦肉蛋白来源，低脂肪高蛋白质',
      tags: ['低脂', '高蛋白'],
    },
    {
      id: generateId('ing'),
      name: '三文鱼',
      category: 'protein',
      nutrition: n({ calories: 208, protein: 20, fat: 13, carbs: 0, fiber: 0 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '富含Omega-3脂肪酸，对皮毛健康有益',
      tags: ['Omega-3', '美毛'],
    },
    {
      id: generateId('ing'),
      name: '牛肉',
      category: 'protein',
      nutrition: n({ calories: 250, protein: 26, fat: 15, carbs: 0, fiber: 0 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '红肉蛋白，富含铁和锌',
      tags: ['高铁', '补锌'],
    },
    {
      id: generateId('ing'),
      name: '鸭肉',
      category: 'protein',
      nutrition: n({ calories: 240, protein: 25, fat: 15, carbs: 0, fiber: 0 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '温和蛋白，适合敏感肠胃',
      tags: ['低敏'],
    },
    {
      id: generateId('ing'),
      name: '鸡肝',
      category: 'protein',
      nutrition: n({ calories: 167, protein: 25, fat: 5, carbs: 1.7, fiber: 0 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '富含维生素A和铁，不宜过量',
      tags: ['维生素A', '补血'],
    },
    {
      id: generateId('ing'),
      name: '鸡蛋',
      category: 'protein',
      nutrition: n({ calories: 155, protein: 13, fat: 11, carbs: 1.1, fiber: 0 }),
      toxicTo: [],
      unit: '个',
      image: '',
      description: '完全蛋白，营养丰富',
      tags: ['完全蛋白'],
    },
    {
      id: generateId('ing'),
      name: '糙米',
      category: 'carb',
      nutrition: n({ calories: 360, protein: 7.5, fat: 2.7, carbs: 77, fiber: 3.5 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '全谷物碳水化合物，提供持久能量',
      tags: ['全谷物', '高纤维'],
    },
    {
      id: generateId('ing'),
      name: '燕麦',
      category: 'carb',
      nutrition: n({ calories: 389, protein: 16.9, fat: 6.9, carbs: 66, fiber: 10.6 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '富含β-葡聚糖，有助肠道健康',
      tags: ['高纤维', '肠道健康'],
    },
    {
      id: generateId('ing'),
      name: '红薯',
      category: 'carb',
      nutrition: n({ calories: 90, protein: 2, fat: 0.1, carbs: 21, fiber: 3 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '富含β-胡萝卜素和膳食纤维',
      tags: ['β-胡萝卜素', '低GI'],
    },
    {
      id: generateId('ing'),
      name: '南瓜',
      category: 'carb',
      nutrition: n({ calories: 26, protein: 1, fat: 0.1, carbs: 6.5, fiber: 0.5 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '低脂高纤维，有助消化系统',
      tags: ['助消化', '低热量'],
    },
    {
      id: generateId('ing'),
      name: '西兰花',
      category: 'vegetable',
      nutrition: n({ calories: 34, protein: 2.8, fat: 0.4, carbs: 7, fiber: 2.6 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '十字花科蔬菜，抗氧化',
      tags: ['抗氧化', '维生素C'],
    },
    {
      id: generateId('ing'),
      name: '胡萝卜',
      category: 'vegetable',
      nutrition: n({ calories: 41, protein: 0.9, fat: 0.2, carbs: 10, fiber: 2.8 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '富含β-胡萝卜素，保护视力',
      tags: ['护眼', 'β-胡萝卜素'],
    },
    {
      id: generateId('ing'),
      name: '菠菜',
      category: 'vegetable',
      nutrition: n({ calories: 23, protein: 2.9, fat: 0.4, carbs: 3.6, fiber: 2.2 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '富含铁和叶酸',
      tags: ['补铁', '叶酸'],
    },
    {
      id: generateId('ing'),
      name: '豌豆',
      category: 'vegetable',
      nutrition: n({ calories: 81, protein: 5.4, fat: 0.4, carbs: 14.5, fiber: 5.7 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '植物蛋白和纤维来源',
      tags: ['植物蛋白'],
    },
    {
      id: generateId('ing'),
      name: '蓝莓',
      category: 'fruit',
      nutrition: n({ calories: 57, protein: 0.7, fat: 0.3, carbs: 14, fiber: 2.4 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '超级水果，强抗氧化',
      tags: ['抗氧化', '抗衰老'],
    },
    {
      id: generateId('ing'),
      name: '苹果',
      category: 'fruit',
      nutrition: n({ calories: 52, protein: 0.3, fat: 0.2, carbs: 14, fiber: 2.4 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '富含果胶和维生素C（去核）',
      tags: ['果胶', '维生素C'],
    },
    {
      id: generateId('ing'),
      name: '香蕉',
      category: 'fruit',
      nutrition: n({ calories: 89, protein: 1.1, fat: 0.3, carbs: 23, fiber: 2.6 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '富含钾元素，补充能量',
      tags: ['补钾', '能量'],
    },
    {
      id: generateId('ing'),
      name: '葡萄',
      category: 'fruit',
      nutrition: n({ calories: 69, protein: 0.7, fat: 0.2, carbs: 18, fiber: 0.9 }),
      toxicTo: ['dog'],
      unit: 'g',
      image: '',
      description: '⚠️ 对狗有毒，可导致急性肾衰竭',
      tags: ['有毒-狗'],
    },
    {
      id: generateId('ing'),
      name: '巧克力',
      category: 'fruit',
      nutrition: n({ calories: 546, protein: 4.9, fat: 31, carbs: 61, fiber: 7 }),
      toxicTo: ['dog', 'cat'],
      unit: 'g',
      image: '',
      description: '⚠️ 含可可碱，对猫狗均有毒，切勿喂食',
      tags: ['有毒-狗', '有毒-猫'],
    },
    {
      id: generateId('ing'),
      name: '牛油果',
      category: 'fruit',
      nutrition: n({ calories: 160, protein: 2, fat: 15, carbs: 9, fiber: 6.7 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '健康脂肪来源，去皮去核食用',
      tags: ['健康脂肪'],
    },
    {
      id: generateId('ing'),
      name: '鱼油',
      category: 'supplement',
      nutrition: n({ calories: 900, protein: 0, fat: 100, carbs: 0, fiber: 0 }),
      toxicTo: [],
      unit: 'ml',
      image: '',
      description: 'Omega-3脂肪酸补充剂，美毛护肤',
      tags: ['Omega-3', '美毛', '护肤'],
    },
    {
      id: generateId('ing'),
      name: '钙粉',
      category: 'supplement',
      nutrition: n({ calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '钙质补充，维持骨骼健康',
      tags: ['补钙', '骨骼'],
    },
    {
      id: generateId('ing'),
      name: '益生菌',
      category: 'supplement',
      nutrition: n({ calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '调节肠道菌群，促进消化吸收',
      tags: ['肠道健康', '消化'],
    },
    {
      id: generateId('ing'),
      name: '卵磷脂',
      category: 'supplement',
      nutrition: n({ calories: 500, protein: 0, fat: 50, carbs: 25, fiber: 0 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '美毛护肤，保护肝脏',
      tags: ['美毛', '护肝'],
    },
    {
      id: generateId('ing'),
      name: '花生酱',
      category: 'protein',
      nutrition: n({ calories: 588, protein: 25, fat: 50, carbs: 20, fiber: 6 }),
      toxicTo: [],
      unit: 'g',
      image: '',
      description: '优质蛋白和健康脂肪，注意选择无糖无木糖醇品种',
      tags: ['蛋白', '健康脂肪'],
    },
  ];
  ingredients.forEach(i => db.insert('ingredients', i));
  return ingredients;
}

function initRecipes(ingredients: Ingredient[]) {
  const ingMap = new Map(ingredients.map(i => [i.name, i.id]));

  function sumNutrition(items: { name: string; amount: number }[]): Nutrition {
    const total: Nutrition = { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 };
    items.forEach(item => {
      const ing = ingredients.find(i => i.id === ingMap.get(item.name));
      if (!ing) return;
      const factor = item.amount / 100;
      total.calories += ing.nutrition.calories * factor;
      total.protein += ing.nutrition.protein * factor;
      total.fat += ing.nutrition.fat * factor;
      total.carbs += ing.nutrition.carbs * factor;
      total.fiber += ing.nutrition.fiber * factor;
    });
    return {
      calories: Math.round(total.calories),
      protein: Math.round(total.protein * 10) / 10,
      fat: Math.round(total.fat * 10) / 10,
      carbs: Math.round(total.carbs * 10) / 10,
      fiber: Math.round(total.fiber * 10) / 10,
    };
  }

  const recipeDefs: Array<{
    name: string;
    suitableFor: Species[];
    mealType: MealType;
    difficulty: Difficulty;
    cookTime: number;
    servings: number;
    coverImage: string;
    description: string;
    tags: string[];
    items: { name: string; amount: number }[];
    steps: string[];
  }> = [
    {
      name: '鸡肉糙米营养餐',
      suitableFor: ['dog'],
      mealType: 'breakfast',
      difficulty: 'easy',
      cookTime: 30,
      servings: 2,
      coverImage: 'chicken-rice',
      description: '经典鸡肉配糙米，高蛋白易消化，适合日常喂养',
      tags: ['日常', '易消化', '低脂'],
      items: [
        { name: '鸡胸肉', amount: 150 },
        { name: '糙米', amount: 100 },
        { name: '胡萝卜', amount: 50 },
        { name: '西兰花', amount: 30 },
        { name: '鱼油', amount: 2 },
      ],
      steps: [
        '糙米提前浸泡30分钟，加水煮熟备用',
        '鸡胸肉切块，冷水下锅焯水去血沫',
        '胡萝卜切丝，西兰花切小朵',
        '将所有食材混合拌匀，滴入鱼油即可',
      ],
    },
    {
      name: '三文鱼南瓜饭',
      suitableFor: ['dog', 'cat'],
      mealType: 'breakfast',
      difficulty: 'easy',
      cookTime: 25,
      servings: 2,
      coverImage: 'salmon-pumpkin',
      description: '三文鱼搭配南瓜，美毛护肤，温和易消化',
      tags: ['美毛', '低敏', 'Omega-3'],
      items: [
        { name: '三文鱼', amount: 120 },
        { name: '南瓜', amount: 80 },
        { name: '燕麦', amount: 50 },
        { name: '鸡蛋', amount: 1 },
      ],
      steps: [
        '燕麦加水煮至粘稠',
        '三文鱼蒸熟，仔细去除鱼刺后捣碎',
        '南瓜去皮切块蒸熟，压成泥',
        '鸡蛋煮熟取蛋黄，与所有食材混合均匀',
      ],
    },
    {
      name: '牛肉红薯能量餐',
      suitableFor: ['dog'],
      mealType: 'dinner',
      difficulty: 'medium',
      cookTime: 45,
      servings: 3,
      coverImage: 'beef-sweetpotato',
      description: '牛肉高蛋白配红薯，适合活动量大的狗狗',
      tags: ['高蛋白', '能量', '运动犬'],
      items: [
        { name: '牛肉', amount: 200 },
        { name: '红薯', amount: 150 },
        { name: '豌豆', amount: 40 },
        { name: '菠菜', amount: 30 },
        { name: '钙粉', amount: 1 },
      ],
      steps: [
        '牛肉切小块，冷水下锅煮熟去血沫',
        '红薯去皮切块蒸熟',
        '豌豆和菠菜焯水煮熟',
        '所有食材混合，撒入钙粉拌匀',
      ],
    },
    {
      name: '鸭肉燕麦养胃餐',
      suitableFor: ['dog', 'cat'],
      mealType: 'dinner',
      difficulty: 'easy',
      cookTime: 35,
      servings: 2,
      coverImage: 'duck-oatmeal',
      description: '鸭肉温和低敏，配燕麦养胃，适合敏感肠胃',
      tags: ['低敏', '养胃', '敏感肠胃'],
      items: [
        { name: '鸭肉', amount: 130 },
        { name: '燕麦', amount: 60 },
        { name: '南瓜', amount: 50 },
        { name: '益生菌', amount: 1 },
      ],
      steps: [
        '燕麦加水煮成粥',
        '鸭胸肉去皮切块，煮熟后撕成丝',
        '南瓜蒸熟压成泥',
        '所有食材混合，稍凉后撒入益生菌拌匀',
      ],
    },
    {
      name: '鸡肝蔬菜补血餐',
      suitableFor: ['dog', 'cat'],
      mealType: 'lunch',
      difficulty: 'easy',
      cookTime: 20,
      servings: 2,
      coverImage: 'liver-veggie',
      description: '鸡肝富含铁质，搭配蔬菜，补血明目',
      tags: ['补血', '明目', '维生素A'],
      items: [
        { name: '鸡肝', amount: 60 },
        { name: '糙米', amount: 80 },
        { name: '胡萝卜', amount: 40 },
        { name: '菠菜', amount: 30 },
      ],
      steps: [
        '糙米煮熟备用',
        '鸡肝反复浸泡去血水后煮熟切小块',
        '胡萝卜和菠菜焯水处理',
        '所有食材充分混合均匀',
      ],
    },
    {
      name: '鸡肉鸡蛋高蛋白餐',
      suitableFor: ['cat'],
      mealType: 'breakfast',
      difficulty: 'easy',
      cookTime: 20,
      servings: 2,
      coverImage: 'chicken-egg-cat',
      description: '猫系高蛋白配方，鸡胸肉配鸡蛋',
      tags: ['猫专用', '高蛋白', '低脂'],
      items: [
        { name: '鸡胸肉', amount: 100 },
        { name: '鸡蛋', amount: 1 },
        { name: '南瓜', amount: 30 },
        { name: '卵磷脂', amount: 2 },
      ],
      steps: [
        '鸡胸肉蒸熟撕成细丝',
        '鸡蛋整个煮熟',
        '南瓜蒸熟压成泥',
        '所有食材混合，加入卵磷脂拌匀',
      ],
    },
    {
      name: '三文鱼猫用美毛餐',
      suitableFor: ['cat'],
      mealType: 'dinner',
      difficulty: 'easy',
      cookTime: 25,
      servings: 2,
      coverImage: 'salmon-cat',
      description: '猫系美毛配方，三文鱼配卵磷脂',
      tags: ['猫专用', '美毛', 'Omega-3'],
      items: [
        { name: '三文鱼', amount: 100 },
        { name: '鸡肝', amount: 30 },
        { name: '糙米', amount: 40 },
        { name: '卵磷脂', amount: 3 },
        { name: '鱼油', amount: 1 },
      ],
      steps: [
        '三文鱼和鸡肝蒸熟，仔细去刺',
        '糙米煮至软烂',
        '所有食材混合捣碎，适合猫食用',
        '加入鱼油和卵磷脂拌匀',
      ],
    },
    {
      name: '蓝莓鸡肉活力餐',
      suitableFor: ['dog'],
      mealType: 'lunch',
      difficulty: 'medium',
      cookTime: 30,
      servings: 2,
      coverImage: 'blueberry-chicken',
      description: '添加蓝莓抗氧化，适合老年犬增强活力',
      tags: ['抗氧化', '老年犬', '抗衰老'],
      items: [
        { name: '鸡胸肉', amount: 120 },
        { name: '红薯', amount: 100 },
        { name: '蓝莓', amount: 20 },
        { name: '豌豆', amount: 30 },
        { name: '鱼油', amount: 2 },
      ],
      steps: [
        '鸡胸肉煮熟切小块',
        '红薯和豌豆蒸熟',
        '蓝莓洗净备用',
        '所有食材混合均匀，加入鱼油',
      ],
    },
    {
      name: '牛油果鸡肉护肤餐',
      suitableFor: ['dog', 'cat'],
      mealType: 'lunch',
      difficulty: 'easy',
      cookTime: 25,
      servings: 2,
      coverImage: 'avocado-chicken',
      description: '牛油果健康脂肪，护肤美毛',
      tags: ['护肤', '美毛', '健康脂肪'],
      items: [
        { name: '鸡胸肉', amount: 110 },
        { name: '牛油果', amount: 30 },
        { name: '糙米', amount: 70 },
        { name: '胡萝卜', amount: 30 },
      ],
      steps: [
        '鸡胸肉煮熟撕成丝',
        '牛油果去皮去核取果肉',
        '糙米和胡萝卜煮熟',
        '所有食材混合拌匀',
      ],
    },
    {
      name: '香蕉燕麦能量球',
      suitableFor: ['dog'],
      mealType: 'snack',
      difficulty: 'easy',
      cookTime: 15,
      servings: 6,
      coverImage: 'banana-oat-treats',
      description: '小零食配方，训练奖励用',
      tags: ['零食', '训练奖励', '便携'],
      items: [
        { name: '香蕉', amount: 100 },
        { name: '燕麦', amount: 80 },
        { name: '鸡蛋', amount: 1 },
        { name: '花生酱', amount: 15 },
      ],
      steps: [
        '香蕉压成泥，加入鸡蛋拌匀',
        '加入燕麦粉揉成团',
        '搓成小球，烤箱180度烤15分钟',
        '晾凉后即可喂食',
      ],
    },
    {
      name: '牛肉蔬菜全价餐',
      suitableFor: ['dog'],
      mealType: 'dinner',
      difficulty: 'hard',
      cookTime: 60,
      servings: 4,
      coverImage: 'beef-veggie-full',
      description: '全价营养配方，营养均衡全面',
      tags: ['全价', '营养均衡', '高蛋白'],
      items: [
        { name: '牛肉', amount: 180 },
        { name: '鸡肝', amount: 40 },
        { name: '糙米', amount: 100 },
        { name: '红薯', amount: 80 },
        { name: '胡萝卜', amount: 50 },
        { name: '西兰花', amount: 40 },
        { name: '蓝莓', amount: 15 },
        { name: '鱼油', amount: 3 },
        { name: '钙粉', amount: 2 },
      ],
      steps: [
        '牛肉和鸡肝分别煮熟处理',
        '糙米提前浸泡后煮熟',
        '红薯、胡萝卜、西兰花蒸熟切小块',
        '蓝莓洗净',
        '所有食材按比例混合均匀',
        '最后加入鱼油和钙粉拌匀',
      ],
    },
  ];

  return recipeDefs.map(def => {
    const nutrition = sumNutrition(def.items);
    const recipe: Recipe = {
      id: generateId('rec'),
      name: def.name,
      author: 'system',
      status: 'approved',
      suitableFor: def.suitableFor,
      mealType: def.mealType,
      ingredients: def.items.map(it => ({ ingredientId: ingMap.get(it.name)!, amount: it.amount })),
      steps: def.steps,
      nutritionInfo: nutrition,
      coverImage: def.coverImage,
      description: def.description,
      difficulty: def.difficulty,
      cookTime: def.cookTime,
      servings: def.servings,
      tags: def.tags,
      createdAt: formatDate(daysAgo(Math.floor(Math.random() * 100) + 30)),
    };
    db.insert('recipes', recipe);
    return recipe;
  });
}

function initFeedingRecords(pets: Pet[], recipes: Recipe[]) {
  const dogRecipes = recipes.filter(r => r.suitableFor.includes('dog')).map(r => r.id);
  const catRecipes = recipes.filter(r => r.suitableFor.includes('cat')).map(r => r.id);

  const mealHours = { breakfast: 8, lunch: 12, dinner: 18, snack: 15 };
  const feedingNotes = ['正常进食', '胃口很好', '剩饭少许', '光盘行动', null];

  for (let day = 6; day >= 1; day--) {
    for (const pet of pets) {
      const recipePool = pet.species === 'dog' ? dogRecipes : catRecipes;
      const meals: MealType[] = ['breakfast', 'dinner'];

      for (const meal of meals) {
        const date = daysAgo(day);
        date.setHours(mealHours[meal], Math.floor(Math.random() * 30), 0, 0);

        const record: FeedingRecord = {
          id: generateId('feed'),
          petId: pet.id,
          recipeId: recipePool[Math.floor(Math.random() * recipePool.length)],
          ingredients: null,
          mealType: meal,
          amount: pet.species === 'dog' ? Math.floor(150 + Math.random() * 100) : Math.floor(40 + Math.random() * 30),
          feedingTime: formatDate(date),
          note: feedingNotes[Math.floor(Math.random() * feedingNotes.length)],
          createdAt: formatDate(date),
          completed: Math.random() > 0.2,
        };
        db.insert('feedingRecords', record);
      }
    }
  }

  return db.find<FeedingRecord>('feedingRecords');
}

function initNotifications(pets: Pet[]) {
  const notifications: Notification[] = [
    {
      id: generateId('notif'),
      title: '🌿 新食谱上架',
      content: '本周新增「牛肉蔬菜全价餐」，营养均衡配方，适合全犬种。快去食谱库查看吧！',
      type: 'system',
      petId: null,
      read: false,
      createdAt: formatDate(daysAgo(2)),
    },
    {
      id: generateId('notif'),
      title: '⚠️ 食材安全提醒',
      content: '已检测到系统食材库中葡萄、巧克力对狗狗有毒，请注意不要让您的爱犬误食。详情见食材页面的安全标识。',
      type: 'warning',
      petId: pets[0].id,
      read: false,
      createdAt: formatDate(daysAgo(4)),
    },
    {
      id: generateId('notif'),
      title: '📋 定期体检提醒',
      content: `${pets[1].name}（${pets[1].breed}）距离上次体检已超过6个月，建议尽快安排年度体检，确保毛孩子健康！`,
      type: 'reminder',
      petId: pets[1].id,
      read: true,
      createdAt: formatDate(daysAgo(6)),
    },
  ];
  notifications.forEach(n => db.insert('notifications', n));
  return notifications;
}

export function initDatabase() {
  const pets = initPets();
  const ingredients = initIngredients();
  const recipes = initRecipes(ingredients);
  const feedingRecords = initFeedingRecords(pets, recipes);
  const notifications = initNotifications(pets);

  console.log(`[DB] 初始化完成:
  🐾 宠物: ${pets.length} 只
  🥗 食材: ${ingredients.length} 种
  📖 食谱: ${recipes.length} 份
  🍽️ 喂养记录: ${feedingRecords.length} 条
  🔔 通知: ${notifications.length} 条
  `);

  return { pets, ingredients, recipes, feedingRecords, notifications };
}

initDatabase();

export default db;
