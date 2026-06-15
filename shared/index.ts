export type Species = 'dog' | 'cat' | 'other';

export type IngredientCategory =
  | 'protein'
  | 'carb'
  | 'vegetable'
  | 'fruit'
  | 'supplement';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type RecipeStatus = 'pending' | 'approved' | 'rejected' | 'offline';

export type CreatorType = 'system' | 'user';

export type PetMood = 'excellent' | 'good' | 'normal' | 'poor';

export type DigestionStatus =
  | 'normal'
  | 'soft'
  | 'diarrhea'
  | 'constipation';

export type NotificationType = 'warning' | 'info' | 'success';

export type AgeGroup = 'juvenile' | 'adult' | 'senior';

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export interface CompatibilityIssue {
  type: 'direct_conflict' | 'allergy' | 'species_mismatch';
  ingredientName: string;
  conflictingWith?: string;
  message: string;
}

export interface RecommendedMeal {
  recipe: Recipe;
  portion: number;
  mealType: MealType;
}

export interface DailyRecommendation {
  petId: string;
  date: string;
  meals: {
    breakfast: RecommendedMeal;
    lunch: RecommendedMeal;
    dinner: RecommendedMeal;
  };
  totalNutrition: Nutrition;
  standard: NutritionStandard;
}

export interface Nutrition {
  protein: number;
  fat: number;
  carbs: number;
  calories: number;
  fiber: number;
}

export interface Pet {
  id: string;
  name: string;
  species: Species;
  breed: string;
  age: number;
  weight: number;
  allergies: string[];
  avatar: string;
  createdAt: string;
}

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  nutrition: Nutrition;
  suitableFor: Species[];
  incompatibleIds: string[];
  allergyTags: string[];
  icon: string;
}

export interface RecipeIngredient {
  ingredientId: string;
  amount: number;
}

export interface Recipe {
  id: string;
  name: string;
  creatorId: string;
  creatorType: CreatorType;
  ingredients: RecipeIngredient[];
  mealType: MealType;
  suitableSpecies: Species[];
  totalNutrition: Nutrition;
  status: RecipeStatus;
  reviewComment?: string;
  createdAt: string;
}

export interface FeedingRecord {
  id: string;
  petId: string;
  recipeId: string;
  scheduledTime: string;
  actualTime?: string;
  plannedAmount: number;
  actualAmount?: number;
  petMood?: PetMood;
  digestion?: DigestionStatus;
  notes?: string;
  completed: boolean;
}

export interface NutritionStandard {
  calories: [number, number];
  protein: [number, number];
  fat: [number, number];
  carbs: [number, number];
  fiber: [number, number];
}

export interface SystemNotification {
  id: string;
  petId?: string;
  type: NotificationType;
  title: string;
  content: string;
  read: boolean;
  createdAt: string;
}

export interface ValidationError {
  field: string;
  message: string;
  code?: string;
}

export interface DailyNutritionData {
  date: string;
  actual: Nutrition;
  standard: NutritionStandard;
  achievementRate: {
    calories: number;
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
  };
}

export interface WeeklyReport {
  id: string;
  petId: string;
  petName: string;
  startDate: string;
  endDate: string;
  generatedAt: string;
  dailyData: DailyNutritionData[];
  averageAchievementRate: {
    calories: number;
    protein: number;
    fat: number;
    carbs: number;
    fiber: number;
  };
  feedingRecordsCount: number;
  completedRecordsCount: number;
  completionRate: number;
  warnings: string[];
  suggestions: string[];
  overallStatus: 'excellent' | 'good' | 'normal' | 'poor';
  standard: NutritionStandard;
  weeklyTotal: Nutrition;
}

export interface AdminStats {
  totalPets: number;
  totalRecipes: number;
  totalIngredients: number;
  totalFeedingRecords: number;
  pendingRecipeCount: number;
  approvedRecipeCount: number;
  rejectedRecipeCount: number;
  offlineRecipeCount: number;
  systemRecipeCount: number;
  userRecipeCount: number;
  speciesDistribution: Record<Species, number>;
  todayFeedingCount: number;
  todayCompletedCount: number;
  todayCompletionRate: number;
  activePetsLast7Days: number;
  totalNotifications: number;
  unreadNotifications: number;
  weeklyAvgCompletionRate: number;
  ingredientCategoryDistribution: Record<IngredientCategory, number>;
}
