// ID внешней аналитики. Measurement ID публичный (виден в коде страницы), поэтому хранится в репозитории;
// переменные окружения в Vercel, если заданы, имеют приоритет.
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "G-T5ZYWSXFJV";
export const YM_ID = process.env.NEXT_PUBLIC_YM_ID || "";
