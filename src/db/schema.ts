import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  label: text("label").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  category: text("category").notNull(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  priceUzs: integer("price_uzs").notNull(),
  durationMin: integer("duration_min").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
});

export const faqEntries = pgTable("faq_entries", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  keywords: text("keywords").default("").notNull(),
  source: text("source").default("admin").notNull(), // "admin" | "ai"
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  role: text("role").notNull(), // "user" | "assistant"
  content: text("content").notNull(),
  source: text("source").default("user").notNull(), // "user" | "db" | "ai"
  faqId: integer("faq_id"),
  isEdited: boolean("is_edited").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const feedbackRequests = pgTable("feedback_requests", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  carModel: text("car_model").default("").notNull(),
  serviceName: text("service_name").default("").notNull(),
  message: text("message").default("").notNull(),
  source: text("source").default("web").notNull(), // "web" | "telegram_mini_app"
  status: text("status").default("new").notNull(), // "new" | "in_progress" | "done" | "cancelled"
  telegramSent: boolean("telegram_sent").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
