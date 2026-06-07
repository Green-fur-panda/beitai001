// 15 basic info fields
export const BASIC_INFO_FIELDS = [
  { key: "name", label: "姓名", placeholder: "对方叫什么名字？" },
  { key: "age", label: "年龄", placeholder: "对方多大？" },
  { key: "zodiac", label: "星座", placeholder: "什么星座？" },
  { key: "mbti", label: "MBTI", placeholder: "MBTI 人格类型？" },
  { key: "tv_shows", label: "喜欢的电视剧", placeholder: "最近在追什么剧？" },
  { key: "variety_shows", label: "喜欢的综艺", placeholder: "常看什么综艺？" },
  { key: "movies", label: "喜欢的电影", placeholder: "喜欢什么类型的电影？" },
  { key: "music", label: "喜欢听谁的歌", placeholder: "歌单里都是谁的歌？" },
  { key: "hobbies", label: "闲暇时喜欢做什么", placeholder: "周末/下班后做什么？" },
  { key: "hometown", label: "哪里人", placeholder: "老家是哪里的？" },
  { key: "major", label: "专业", placeholder: "大学学的什么专业？" },
  { key: "school", label: "毕业学校", placeholder: "哪个学校毕业的？" },
  { key: "job", label: "职业", placeholder: "做什么工作？" },
  { key: "relationship_status", label: "感情状态", placeholder: "单身/恋爱中/其他？" },
  { key: "pet_preference", label: "宠物偏好", placeholder: "喜欢猫还是狗？养宠物吗？" },
] as const;

// 20 common topics
export const COMMON_TOPICS = [
  { key: "recent_busy", label: "最近在忙什么", placeholder: "工作/生活近况..." },
  { key: "weekend_plans", label: "周末一般做什么", placeholder: "周末怎么安排..." },
  { key: "food_preference", label: "喜欢什么类型的食物", placeholder: "口味偏好/喜欢什么菜..." },
  { key: "pets", label: "有没有养宠物", placeholder: "养了什么宠物..." },
  { key: "travel", label: "喜欢旅行吗，去过哪些地方", placeholder: "去过哪里/想去哪里..." },
  { key: "recent_watched", label: "最近看了什么好看的", placeholder: "电影/剧/综艺推荐..." },
  { key: "interests", label: "有什么兴趣爱好", placeholder: "运动/手工/游戏等..." },
  { key: "sports", label: "喜欢什么运动", placeholder: "健身/跑步/球类等..." },
  { key: "work_pressure", label: "工作压力大吗", placeholder: "加班/压力情况..." },
  { key: "family", label: "和家人关系怎么样", placeholder: "家庭氛围/是否独居..." },
  { key: "dream_destination", label: "最想去的旅行目的地", placeholder: "想去哪个城市/国家..." },
  { key: "cat_or_dog", label: "喜欢猫还是狗", placeholder: "猫派/狗派/都喜欢..." },
  { key: "sleep_habit", label: "早起型还是夜猫子", placeholder: "作息习惯..." },
  { key: "favorite_season", label: "喜欢什么季节", placeholder: "春夏秋冬/为什么..." },
  { key: "books", label: "有没有特别喜欢的书", placeholder: "书名/类型推荐..." },
  { key: "music_taste", label: "喜欢什么类型的音乐", placeholder: "流派/歌手/歌单..." },
  { key: "future_plans", label: "对未来有什么规划", placeholder: "职业/生活目标..." },
  { key: "cooking", label: "会不会做饭", placeholder: "厨艺水平/拿手菜..." },
  { key: "social_activities", label: "喜欢什么社交活动", placeholder: "聚会/桌游/户外..." },
  { key: "recent_happy", label: "最近有什么开心的事", placeholder: "值得开心的小事..." },
] as const;
export const EMOTIONAL_STATES = [
  { value: "enthusiastic", label: "热情", emoji: "🔥", score: 3 },
  { value: "happy", label: "开心", emoji: "😊", score: 1 },
  { value: "neutral", label: "平淡", emoji: "😐", score: 0 },
  { value: "cold", label: "冷淡", emoji: "❄️", score: -1 },
  { value: "annoyed", label: "烦躁", emoji: "😤", score: -3 },
  { value: "ambiguous", label: "暧昧", emoji: "💕", score: 2 },
] as const;

// Scoring rules
export const SCORING = {
  basic_info_per_field: 2,       // 每项基础信息 2分 (15项 = 30分)
  topics_section_total: 20,      // 常用话题总分 20分
  note_per_item: 5,              // 每条趣事 5分 (3条 = 15分)
  note_max: 15,
  daily_base_per_7days: 20,      // 每日记录每7天 20分
  daily_bonus_per_7days: 10,     // 超过7天后每7天加10分
  did_ask_back: 3,              // 反问 +3
  did_find_topic: 2,            // 找话题 +2
  used_emoji: 1,                // 表情包 +1
  shared_photo: 3,              // 分享照片 +3
  sent_voice: 2,                // 语音 +2
} as const;

// Score tiers
export const SCORE_TIERS = [
  { min: 80, label: '增进暧昧', color: 'rose-copper' },
  { min: 60, label: '可以邀约', color: 'success' },
  { min: 40, label: '建立联系', color: 'primary' },
  { min: 20, label: '加深印象', color: 'amber' },
  { min: 0,  label: '初步了解', color: 'muted' },
] as const;

// Daily interaction fields
export const DAILY_INTERACTION_FIELDS = [
  { key: "did_ask_back", label: "对方有反问你的信息", icon: "💬", score: SCORING.did_ask_back },
  { key: "did_find_topic", label: "对方主动寻找话题", icon: "🎯", score: SCORING.did_find_topic },
  { key: "used_emoji", label: "对方使用可爱表情包", icon: "😘", score: SCORING.used_emoji },
  { key: "shared_photo", label: "对方主动分享照片", icon: "📷", score: SCORING.shared_photo },
  { key: "sent_voice", label: "对方主动发语音信息", icon: "🎤", score: SCORING.sent_voice },
] as const;
