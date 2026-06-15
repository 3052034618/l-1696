## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层 (React 18 + TypeScript)"
        A["页面层 Pages<br/>仪表盘/宠物/食谱/记录/报告/管理员"]
        B["组件层 Components<br/>卡片/表单/图表/表格/弹窗"]
        C["状态层 Zustand Store<br/>宠物/食谱/喂养/用户全局状态"]
        D["工具层 Utils<br/>校验函数/营养算法/日期处理"]
        E["Hooks层<br/>usePet/useRecipe/useFeeding/useReport"]
    end
    
    subgraph "后端层 (Express 4 + TypeScript)"
        F["路由层 Routes<br/>/api/pets /api/recipes /api/ingredients /api/feedings /api/admin"]
        G["中间件 Middleware<br/>权限校验/日志/错误处理"]
        H["服务层 Services<br/>营养算法/推荐引擎/报表生成/定时任务"]
        I["数据层 Memory Store<br/>内存数据存储（演示用）"]
    end
    
    subgraph "数据流"
        J["REST API (HTTP)"]
    end
    
    A --> B
    A --> C
    B --> C
    C --> E
    E --> D
    C --> J
    J --> F
    F --> G
    G --> H
    H --> I
```

## 2. 技术说明

- **前端框架**: React@18 + TypeScript@5
- **构建工具**: Vite@5
- **样式方案**: TailwindCSS@3 + CSS变量主题
- **状态管理**: Zustand@4
- **路由**: react-router-dom@6
- **图表渲染**: 原生 SVG + CSS 实现（避免额外依赖，轻量环形图/折线图）
- **图标库**: lucide-react
- **后端框架**: Express@4 + TypeScript
- **数据存储**: 内存数据结构（启动时初始化Mock数据，热更新支持）
- **定时任务**: node-cron（每日凌晨自动检查）
- **初始化工具**: vite-init（react-express-ts 模板）

## 3. 路由定义

| 前端路由 | 页面组件 | 说明 |
|----------|----------|------|
| `/` | Dashboard | 首页仪表盘 |
| `/login` | Login | 角色选择登录页（演示） |
| `/pets` | PetList | 宠物档案列表 |
| `/pets/new` | PetForm | 添加宠物 |
| `/pets/:id` | PetDetail | 宠物详情 |
| `/pets/:id/edit` | PetForm | 编辑宠物 |
| `/recipes` | RecipeCenter | 食谱中心（推荐+自定义） |
| `/recipes/new` | RecipeCustom | 自定义食谱 |
| `/feeding` | FeedingCalendar | 喂养记录日历 |
| `/feeding/new` | FeedingForm | 新增喂养记录 |
| `/report` | NutritionReport | 营养分析报告 |
| `/admin` | AdminDashboard | 管理员首页 |
| `/admin/ingredients` | IngredientAdmin | 食材库管理 |
| `/admin/reviews` | RecipeReview | 食谱审核 |

| API路由 | 方法 | 说明 |
|---------|------|------|
| `/api/pets` | GET | 获取所有宠物 |
| `/api/pets` | POST | 新增宠物（含校验） |
| `/api/pets/:id` | GET | 获取宠物详情 |
| `/api/pets/:id` | PUT | 更新宠物 |
| `/api/pets/:id` | DELETE | 删除宠物 |
| `/api/recipes/recommend/:petId` | GET | 获取宠物推荐食谱 |
| `/api/recipes` | GET | 获取食谱列表 |
| `/api/recipes` | POST | 提交自定义食谱（待审核） |
| `/api/recipes/:id/status` | PUT | 更新食谱审核状态 |
| `/api/ingredients` | GET | 获取食材库 |
| `/api/ingredients/check-compatible` | POST | 校验食材兼容性 |
| `/api/ingredients` | POST | 管理员新增食材 |
| `/api/ingredients/:id` | PUT | 管理员编辑食材 |
| `/api/ingredients/:id` | DELETE | 管理员删除食材 |
| `/api/feedings` | GET | 获取喂养记录 |
| `/api/feedings` | POST | 新增喂养记录 |
| `/api/reports/weekly/:petId` | GET | 获取周营养报告 |
| `/api/admin/stats` | GET | 管理员统计数据 |
| `/api/notifications` | GET | 获取系统通知（连续不达标提醒等） |

## 4. API 类型定义

```typescript
// 宠物
interface Pet {
  id: string;
  name: string;          // 非空校验
  species: 'dog' | 'cat' | 'other';
  breed: string;
  age: number;           // 正整数校验
  weight: number;        // 范围校验: 0.1 - 200 kg
  allergies: string[];   // 过敏史
  avatar: string;        // emoji
  createdAt: string;
}

// 食材
interface Ingredient {
  id: string;
  name: string;
  category: 'protein' | 'carb' | 'vegetable' | 'fruit' | 'supplement';
  nutrition: {
    protein: number;    // 每100g含量 g
    fat: number;
    carbs: number;
    calories: number;   // kcal
    fiber: number;
  };
  suitableFor: ('dog' | 'cat' | 'other')[];
  incompatibleIds: string[];  // 冲突食材ID列表
  allergyTags: string[];
  icon: string;
}

// 食谱
interface Recipe {
  id: string;
  name: string;
  creatorId: string;
  creatorType: 'system' | 'user';
  ingredients: { ingredientId: string; amount: number }[]; // amount: g
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  suitableSpecies: ('dog' | 'cat' | 'other')[];
  totalNutrition: Nutrition;
  status: 'pending' | 'approved' | 'rejected' | 'offline';
  reviewComment?: string;
  createdAt: string;
}

// 喂养记录
interface FeedingRecord {
  id: string;
  petId: string;
  recipeId: string;
  scheduledTime: string;
  actualTime?: string;
  plannedAmount: number;   // g
  actualAmount?: number;   // g
  petMood?: 'excellent' | 'good' | 'normal' | 'poor';
  digestion?: 'normal' | 'soft' | 'diarrhea' | 'constipation';
  notes?: string;
  completed: boolean;
}

// 营养达标标准
interface NutritionStandard {
  calories: [number, number];   // kcal/天 最小值-最大值
  protein: [number, number];    // g/天
  fat: [number, number];
  carbs: [number, number];
  fiber: [number, number];
}

// 通知
interface SystemNotification {
  id: string;
  petId?: string;
  type: 'warning' | 'info' | 'success';
  title: string;
  content: string;
  read: boolean;
  createdAt: string;
}
```

## 5. 服务层架构

```mermaid
graph TD
    A["Server 入口"] --> B["Express App 初始化"]
    B --> C["路由注册"]
    B --> D["中间件加载"]
    B --> E["定时任务启动"]
    
    C --> F["PetRouter 宠物路由"]
    C --> G["RecipeRouter 食谱路由"]
    C --> H["IngredientRouter 食材路由"]
    C --> I["FeedingRouter 喂养路由"]
    C --> J["ReportRouter 报告路由"]
    C --> K["AdminRouter 管理员路由"]
    
    F --> L["PetService 宠物服务"]
    G --> M["RecipeService 食谱服务"]
    H --> N["IngredientService 食材服务"]
    I --> O["FeedingService 喂养服务"]
    J --> P["ReportService 报告服务"]
    
    L --> Q["ValidationService 校验服务"]
    M --> R["NutritionAlgorithm 营养算法"]
    M --> S["RecommendationEngine 推荐引擎"]
    P --> R
    
    E --> T["DailyCheckJob 每日检查任务"]
    T --> R
    T --> U["NotificationService 通知服务"]
    
    L & M & N & O & P --> V["MemoryDB 内存存储"]
```

## 6. 数据模型 (ER 图)

```mermaid
erDiagram
    PET ||--o{ FEEDING_RECORD : has
    PET ||--o{ NUTRITION_STANDARD : follows
    PET ||--o{ SYSTEM_NOTIFICATION : receives
    RECIPE ||--o{ FEEDING_RECORD : used_in
    RECIPE }o--o{ INGREDIENT : contains
    INGREDIENT ||--o{ INGREDIENT : incompatible_with
    USER ||--o{ RECIPE : creates
    ADMIN ||--o{ INGREDIENT : manages
    ADMIN ||--o{ RECIPE : reviews
    
    PET {
        string id PK
        string name
        string species
        string breed
        int age
        float weight
        string[] allergies
        string avatar
        datetime created_at
    }
    
    INGREDIENT {
        string id PK
        string name
        string category
        json nutrition
        string[] suitable_for
        string[] incompatible_ids
        string[] allergy_tags
        string icon
    }
    
    RECIPE {
        string id PK
        string name
        string creator_id
        string creator_type
        json ingredients
        string meal_type
        string[] suitable_species
        json total_nutrition
        string status
        string review_comment
        datetime created_at
    }
    
    FEEDING_RECORD {
        string id PK
        string pet_id FK
        string recipe_id FK
        datetime scheduled_time
        datetime actual_time
        float planned_amount
        float actual_amount
        string pet_mood
        string digestion
        text notes
        boolean completed
    }
    
    SYSTEM_NOTIFICATION {
        string id PK
        string pet_id FK
        string type
        string title
        text content
        boolean read
        datetime created_at
    }
```

## 7. 核心算法说明

### 7.1 营养需求计算 (NutritionAlgorithm)
- **静息能量消耗 (RER)**: 70 × (体重kg)^0.75
- **每日能量需求 (DER)**: RER × 系数（幼年:3.0, 成年:1.6, 老年:1.4, 绝育:1.4）
- **蛋白质**: DER × 25% / 4 kcal/g（猫狗最低标准）
- **脂肪**: DER × 20% / 9 kcal/g
- **碳水**: DER × 45% / 4 kcal/g
- **纤维**: 体重kg × 1-2 g

### 7.2 食材兼容性校验
- 直接冲突: 食材A.incompatibleIds 包含 食材B.id 或反之
- 间接冲突: 过敏史匹配 ingredient.allergyTags
- 物种不适配: 食材.suitableFor 不包含 宠物.species

### 7.3 推荐引擎 (RecommendationEngine)
1. 根据宠物信息调用 NutritionAlgorithm 计算每日营养需求
2. 筛选符合物种 + 排除过敏食材的食谱
3. 组合三餐使总量接近需求值（±15%容差）
4. 优先搭配多样化（蛋白/碳水/蔬菜均衡）

### 7.4 周报告生成
1. 聚合最近7天喂养记录的actualAmount
2. 乘以各食谱营养密度 → 实际摄入
3. 对比标准区间 → 各营养素达标率
4. 连续3天达标率<70% → 触发通知
