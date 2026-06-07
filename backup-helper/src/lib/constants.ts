// English version constants for Roster Tracker

export const MAX_TARGETS = 50;

// 15 basic info fields
export const BASIC_INFO_FIELDS: { key: string; label: string; icon: string }[] = [
  { key: 'name', label: 'Name', icon: '👤' },
  { key: 'age', label: 'Age', icon: '🎂' },
  { key: 'zodiac', label: 'Zodiac Sign', icon: '⭐' },
  { key: 'mbti', label: 'MBTI', icon: '🧠' },
  { key: 'tv_shows', label: 'TV Shows', icon: '📺' },
  { key: 'variety_shows', label: 'Reality Shows', icon: '🎬' },
  { key: 'movies', label: 'Movies', icon: '🎥' },
  { key: 'music', label: 'Music / Favorite Artist', icon: '🎵' },
  { key: 'hobbies', label: 'Hobbies & Free Time', icon: '🎨' },
  { key: 'hometown', label: 'Hometown', icon: '🏠' },
  { key: 'major', label: 'Major / Field', icon: '📚' },
  { key: 'school', label: 'School / University', icon: '🎓' },
  { key: 'job', label: 'Occupation', icon: '💼' },
  { key: 'relationship_status', label: 'Relationship Status', icon: '💬' },
  { key: 'pets', label: 'Pet Preference', icon: '🐾' },
];

// 20 common conversation topics
export const TOPIC_FIELDS: { key: string; label: string; icon: string }[] = [
  { key: 'what_busy_with', label: "What they've been up to", icon: '📋' },
  { key: 'weekend_plans', label: 'Weekend Plans', icon: '🗓️' },
  { key: 'food_preferences', label: 'Food Preferences', icon: '🍜' },
  { key: 'travel_experience', label: 'Travel Experience', icon: '✈️' },
  { key: 'sports_fitness', label: 'Sports & Fitness', icon: '🏃' },
  { key: 'pet_stories', label: 'Pet Stories', icon: '🐕' },
  { key: 'childhood_memories', label: 'Childhood Memories', icon: '🧸' },
  { key: 'recent_mood', label: 'Recent Mood', icon: '😊' },
  { key: 'dream_destination', label: 'Dream Destination', icon: '🏝️' },
  { key: 'favorite_season', label: 'Favorite Season', icon: '🌸' },
  { key: 'cooking_skills', label: 'Cooking Skills', icon: '👨‍🍳' },
  { key: 'social_style', label: 'Social Style (introvert/extrovert)', icon: '🤝' },
  { key: 'night_owl_vs_early', label: 'Night Owl or Early Bird', icon: '🦉' },
  { key: 'book_recommendations', label: 'Book Recommendations', icon: '📖' },
  { key: 'coffee_or_tea', label: 'Coffee or Tea', icon: '☕' },
  { key: 'ideal_weekend', label: 'Ideal Weekend', icon: '🛋️' },
  { key: 'hidden_talents', label: 'Hidden Talents', icon: '🎯' },
  { key: 'pet_peeves', label: 'Pet Peeves', icon: '😤' },
  { key: 'values', label: 'What They Value Most', icon: '💎' },
  { key: 'dating_style', label: 'Dating Style', icon: '💑' },
];

// Emotional state options with score modifiers
export const EMOTIONAL_STATES: { value: string; label: string; score: number; color: string }[] = [
  { value: 'annoyed', label: 'Annoyed', score: -3, color: '#ef4444' },
  { value: 'cold', label: 'Cold / Distant', score: -1, color: '#9ca3af' },
  { value: 'neutral', label: 'Neutral', score: 0, color: '#6b7280' },
  { value: 'happy', label: 'Happy', score: 1, color: '#4ecdc4' },
  { value: 'enthusiastic', label: 'Enthusiastic', score: 3, color: '#f5a623' },
  { value: 'flirty', label: 'Flirty', score: 2, color: '#e8927c' },
];

// Interaction signal scores
export const INTERACTION_SCORES = {
  did_ask_back: 3,
  did_find_topic: 2,
  used_emoji: 1,
  shared_photo: 3,
  sent_voice: 2,
} as const;

// Score tiers
export const SCORE_TIERS = [
  { min: 0, max: 19, label: 'Just Met', color: '#6b7280', bg: 'rgba(107,114,128,0.15)' },
  { min: 20, max: 39, label: 'Getting There', color: '#f5a623', bg: 'rgba(245,166,35,0.15)' },
  { min: 40, max: 59, label: 'Building Connection', color: '#f5c623', bg: 'rgba(245,198,35,0.15)' },
  { min: 60, max: 79, label: 'Ask Them Out', color: '#4ecdc4', bg: 'rgba(78,205,196,0.15)' },
  { min: 80, max: Infinity, label: 'Getting Flirty', color: '#e8927c', bg: 'rgba(232,146,124,0.15)' },
] as const;

// Quotes for homepage
export const QUOTES = [
  { text: "Don't put all your eggs in one basket — especially if that basket isn't calling you back.", author: '' },
  { text: "The right person won't make you guess.", author: '' },
  { text: "Playing it safe in love is the riskiest move of all.", author: '' },
  { text: "If they wanted to, they would. So keep your options open.", author: '' },
  { text: "One person ignoring you is a tragedy. Twenty people competing for you? That's a roster.", author: '' },
  { text: "Love isn't about chasing one person — it's about finding the one who chases you back.", author: '' },
];

// App config
export const APP_NAME = 'Roster Tracker';
export const APP_TAGLINE = 'Your Dating Intelligence Dashboard';
