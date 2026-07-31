import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import {
  boolean,
  timestamp,
  pgTable,
  text,
  primaryKey,
  integer,
  real,
  index,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "next-auth/adapters";

// ==========================================
// 1. GLOBAL ENUMS & TYPES
// ==========================================
export type UserRole = "CUSTOMER" | "DESIGNER" | "ADMIN" | "WORKSPACE_OWNER" | "WORKSPACE_EDITOR" | "WORKSPACE_VIEWER";
export type CategoryDomain = "WEB" | "MARKETING";
export type GenerationStatus = "PENDING" | "COMPLETED" | "FAILED";
export type OrderStatus = "SUBMITTED" | "ASSIGNED" | "IN_REVISION" | "DELIVERED" | "CANCELLED";
export type AssignmentStatus = "CLAIMED" | "WORKING" | "DELIVERED";
export type RevisionStatus = "OPEN" | "RESOLVED";
export type TransactionType = "PURCHASE" | "BONUS" | "AI_GEN" | "AI_REGEN" | "DESIGNER_ORDER" | "REFUND";
export type ProviderHealthStatus = "HEALTHY" | "DEGRADED" | "DOWN";
export type JobStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

// ==========================================
// 2. CORE USERS & AUTHENTICATION (NEXTAUTH / BETTER AUTH BASE)
// ==========================================
export const users = pgTable("user", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  password: text("password"),
  role: text("role").$type<UserRole>().notNull().default("CUSTOMER"),
  creditBalance: integer("creditBalance").notNull().default(10),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const usersRelations = relations(users, ({ many }) => ({
  workspacesOwned: many(workspaces),
  workspaceMemberships: many(workspaceMembers),
  projects: many(projects),
  aiGenerations: many(aiGenerations),
  orders: many(orders),
  designerAssignments: many(designerAssignments),
  revisions: many(revisions),
  comments: many(comments),
  creditTransactions: many(creditTransactions),
  subscriptions: many(subscriptions),
  auditLogs: many(auditLogs),
}));

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => ({
    compoundKey: primaryKey({
      name: "account_pkey",
      columns: [account.provider, account.providerAccountId],
    }),
  })
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (verificationToken) => ({
    compositePk: primaryKey({
      name: "verification_token_pkey",
      columns: [verificationToken.identifier, verificationToken.token],
    }),
  })
);

export const authenticators = pgTable(
  "authenticator",
  {
    credentialID: text("credential_id").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    providerAccountId: text("provider_account_id").notNull(),
    credentialPublicKey: text("credential_public_key").notNull(),
    counter: integer("counter").notNull(),
    credentialDeviceType: text("credential_device_type").notNull(),
    credentialBackedUp: boolean("credential_backed_up").notNull(),
    transports: text("transports"),
  },
  (authenticator) => ({
    compositePK: primaryKey({
      name: "authenticator_pkey",
      columns: [authenticator.userId, authenticator.credentialID],
    }),
  })
);

// ==========================================
// 3. MULTI-TENANT WORKSPACES & RBAC ARCHITECTURE
// ==========================================
export const workspaces = pgTable("workspace", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logoUrl: text("logoUrl"),
  ownerUserId: text("ownerUserId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const workspacesRelations = relations(workspaces, ({ one, many }) => ({
  owner: one(users, {
    fields: [workspaces.ownerUserId],
    references: [users.id],
  }),
  members: many(workspaceMembers),
  roles: many(roles),
  apiKeys: many(apiKeys),
  projects: many(projects),
  brandProfiles: many(brandProfiles),
  designTokens: many(designTokens),
  designConstraintRules: many(designConstraintRules),
  assetLibrary: many(assetLibrary),
  subscriptions: many(workspaceSubscriptions),
  auditLogs: many(auditLogs),
}));

export const workspaceMembers = pgTable("workspace_member", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  workspaceId: text("workspaceId")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  roleId: text("roleId")
    .notNull()
    .references(() => roles.id, { onDelete: "cascade" }),
  joinedAt: timestamp("joinedAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
}, (table) => ({
  workspaceUserIdx: index("wm_workspace_user_idx").on(table.workspaceId, table.userId),
}));

export const workspaceMembersRelations = relations(workspaceMembers, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [workspaceMembers.workspaceId],
    references: [workspaces.id],
  }),
  user: one(users, {
    fields: [workspaceMembers.userId],
    references: [users.id],
  }),
  role: one(roles, {
    fields: [workspaceMembers.roleId],
    references: [roles.id],
  }),
}));

export const roles = pgTable("role", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  workspaceId: text("workspaceId").references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  isSystemDefault: boolean("isSystemDefault").notNull().default(false),
});

export const rolesRelations = relations(roles, ({ many }) => ({
  rolePermissions: many(rolePermissions),
  members: many(workspaceMembers),
}));

export const permissions = pgTable("permission", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  code: text("code").notNull().unique(), // e.g. VIEW_PROJECT, EDIT_PROJECT, GENERATE_DESIGNS, MANAGE_BILLING
  description: text("description"),
});

export const permissionsRelations = relations(permissions, ({ many }) => ({
  rolePermissions: many(rolePermissions),
}));

export const rolePermissions = pgTable("role_permission", {
  roleId: text("role_id")
    .notNull()
    .references(() => roles.id, { onDelete: "cascade" }),
  permissionId: text("permission_id")
    .notNull()
    .references(() => permissions.id, { onDelete: "cascade" }),
}, (table) => ({
  pk: primaryKey({ name: "role_permission_pkey", columns: [table.roleId, table.permissionId] }),
}));

export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
  role: one(roles, {
    fields: [rolePermissions.roleId],
    references: [roles.id],
  }),
  permission: one(permissions, {
    fields: [rolePermissions.permissionId],
    references: [permissions.id],
  }),
}));

export const apiKeys = pgTable("api_key", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  workspaceId: text("workspaceId")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  providerSlug: text("providerSlug").notNull(), // openai, anthropic, gemini, replicate
  encryptedKey: text("encryptedKey").notNull(),
  keyAlias: text("keyAlias").notNull(),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const apiKeysRelations = relations(apiKeys, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [apiKeys.workspaceId],
    references: [workspaces.id],
  }),
}));

// ==========================================
// 4. AI GATEWAY, ROUTING & CAPABILITY REGISTRY
// ==========================================
export const aiProviders = pgTable("ai_provider", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  apiEndpoint: text("apiEndpoint"),
  apiKeyEnvVariable: text("apiKeyEnvVariable").notNull(),
  isActive: boolean("isActive").notNull().default(true),
});

export const aiProvidersRelations = relations(aiProviders, ({ many }) => ({
  models: many(aiModels),
  healthLogs: many(providerHealth),
}));

export const aiModels = pgTable("ai_model", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  providerId: text("providerId")
    .notNull()
    .references(() => aiProviders.id, { onDelete: "cascade" }),
  modelIdentifier: text("modelIdentifier").notNull().unique(), // e.g., gpt-4o, claude-3-5-sonnet-20241022
  displayName: text("displayName").notNull(),
  contextWindow: integer("contextWindow").notNull().default(128000),
  costPer1kTokens: real("costPer1kTokens").notNull().default(0.015),
  isDefault: boolean("isDefault").notNull().default(false),
});

export const aiModelsRelations = relations(aiModels, ({ one, many }) => ({
  provider: one(aiProviders, {
    fields: [aiModels.providerId],
    references: [aiProviders.id],
  }),
  capabilities: many(modelCapabilities),
  primaryRoutes: many(aiModelRoutes, { relationName: "primaryModel" }),
  fallbackRoutes: many(aiModelRoutes, { relationName: "fallbackModel" }),
}));

export const modelCapabilities = pgTable("model_capability", {
  modelId: text("model_id")
    .notNull()
    .references(() => aiModels.id, { onDelete: "cascade" }),
  capabilityCode: text("capability_code").notNull(), // SUPPORTS_VISION, SUPPORTS_JSON, SUPPORTS_STREAMING, SUPPORTS_CODE, SUPPORTS_TOOLS
}, (table) => ({
  pk: primaryKey({ name: "model_capability_pkey", columns: [table.modelId, table.capabilityCode] }),
}));

export const modelCapabilitiesRelations = relations(modelCapabilities, ({ one }) => ({
  model: one(aiModels, {
    fields: [modelCapabilities.modelId],
    references: [aiModels.id],
  }),
}));

export const aiTaskTypes = pgTable("ai_task_type", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  taskCode: text("taskCode").notNull().unique(), // INTENT_CLASSIFICATION, WIREFRAME_PLANNING, UI_GENERATION, COPYWRITING, CODE_GENERATION
  description: text("description"),
});

export const aiTaskTypesRelations = relations(aiTaskTypes, ({ many }) => ({
  routes: many(aiModelRoutes),
  jobQueueEntries: many(aiJobQueue),
}));

export const aiModelRoutes = pgTable("ai_model_route", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  taskTypeId: text("taskTypeId")
    .notNull()
    .references(() => aiTaskTypes.id, { onDelete: "cascade" }),
  primaryModelId: text("primaryModelId")
    .notNull()
    .references(() => aiModels.id),
  fallbackModelId: text("fallbackModelId")
    .references(() => aiModels.id),
  temperature: real("temperature").notNull().default(0.7),
  maxTokens: integer("maxTokens").notNull().default(4096),
  isActive: boolean("isActive").notNull().default(true),
});

export const aiModelRoutesRelations = relations(aiModelRoutes, ({ one }) => ({
  taskType: one(aiTaskTypes, {
    fields: [aiModelRoutes.taskTypeId],
    references: [aiTaskTypes.id],
  }),
  primaryModel: one(aiModels, {
    fields: [aiModelRoutes.primaryModelId],
    references: [aiModels.id],
    relationName: "primaryModel",
  }),
  fallbackModel: one(aiModels, {
    fields: [aiModelRoutes.fallbackModelId],
    references: [aiModels.id],
    relationName: "fallbackModel",
  }),
}));

export const providerHealth = pgTable("provider_health", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  providerSlug: text("providerSlug").notNull(),
  status: text("status").$type<ProviderHealthStatus>().notNull().default("HEALTHY"),
  latencyMs: integer("latencyMs").notNull().default(0),
  errorRate: real("errorRate").notNull().default(0),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

// ==========================================
// 5. DYNAMIC TAXONOMY & WIZARD ENGINE
// ==========================================
export const designCategories = pgTable("design_category", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  domain: text("domain").$type<CategoryDomain>().notNull(),
  description: text("description"),
  wizardSchema: text("wizardSchema").notNull(), // Stringified JSON schema defining custom questions
  defaultWidth: integer("defaultWidth").notNull(),
  defaultHeight: integer("defaultHeight").notNull(),
  creditCostGen: integer("creditCostGen").notNull().default(3),
  creditCostRegen: integer("creditCostRegen").notNull().default(1),
  sortOrder: integer("sortOrder").notNull().default(0),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const designCategoriesRelations = relations(designCategories, ({ many }) => ({
  promptTemplates: many(promptTemplates),
  aiGenerations: many(aiGenerations),
  projects: many(projects),
  wizardSteps: many(wizardSteps),
}));

export const wizardSteps = pgTable("wizard_step", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  categoryId: text("categoryId")
    .notNull()
    .references(() => designCategories.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  sortOrder: integer("sortOrder").notNull().default(0),
});

export const wizardStepsRelations = relations(wizardSteps, ({ one, many }) => ({
  category: one(designCategories, {
    fields: [wizardSteps.categoryId],
    references: [designCategories.id],
  }),
  questions: many(wizardQuestions),
}));

export const wizardQuestions = pgTable("wizard_question", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  stepId: text("stepId")
    .notNull()
    .references(() => wizardSteps.id, { onDelete: "cascade" }),
  variableKey: text("variableKey").notNull(),
  label: text("label").notNull(),
  questionType: text("questionType").notNull(), // text, textarea, select, multiselect, boolean
  required: boolean("required").notNull().default(true),
  placeholder: text("placeholder"),
  defaultValue: text("defaultValue"),
  conditionalLogicJson: text("conditionalLogicJson"),
  sortOrder: integer("sortOrder").notNull().default(0),
});

export const wizardQuestionsRelations = relations(wizardQuestions, ({ one, many }) => ({
  step: one(wizardSteps, {
    fields: [wizardQuestions.stepId],
    references: [wizardSteps.id],
  }),
  options: many(questionOptions),
}));

export const questionOptions = pgTable("question_option", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  questionId: text("questionId")
    .notNull()
    .references(() => wizardQuestions.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  value: text("value").notNull(),
  sortOrder: integer("sortOrder").notNull().default(0),
});

export const questionOptionsRelations = relations(questionOptions, ({ one }) => ({
  question: one(wizardQuestions, {
    fields: [questionOptions.questionId],
    references: [wizardQuestions.id],
  }),
}));

export const promptTemplates = pgTable("prompt_template", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  categoryId: text("categoryId")
    .notNull()
    .references(() => designCategories.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  systemPrompt: text("systemPrompt").notNull(),
  userPromptTemplate: text("userPromptTemplate").notNull(),
  outputSchema: text("outputSchema").notNull(),
  version: integer("version").notNull().default(1),
  isActive: boolean("isActive").notNull().default(true),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const promptTemplatesRelations = relations(promptTemplates, ({ one }) => ({
  category: one(designCategories, {
    fields: [promptTemplates.categoryId],
    references: [designCategories.id],
  }),
}));

// ==========================================
// 6. AI GENERATIONS, CONCEPT VERSIONS, COST LEDGER & QUEUE
// ==========================================
export const aiGenerations = pgTable("ai_generation", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  workspaceId: text("workspaceId")
    .references(() => workspaces.id, { onDelete: "set null" }),
  categoryId: text("categoryId")
    .notNull()
    .references(() => designCategories.id),
  promptTemplateId: text("promptTemplateId")
    .references(() => promptTemplates.id),
  wizardAnswers: text("wizardAnswers").notNull(),
  creditsConsumed: integer("creditsConsumed").notNull(),
  status: text("status").$type<GenerationStatus>().notNull().default("PENDING"),
  errorMessage: text("errorMessage"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
}, (table) => ({
  genUserIdx: index("gen_user_idx").on(table.userId),
  genWorkspaceIdx: index("gen_workspace_idx").on(table.workspaceId),
}));

export const aiGenerationsRelations = relations(aiGenerations, ({ one, many }) => ({
  user: one(users, {
    fields: [aiGenerations.userId],
    references: [users.id],
  }),
  workspace: one(workspaces, {
    fields: [aiGenerations.workspaceId],
    references: [workspaces.id],
  }),
  category: one(designCategories, {
    fields: [aiGenerations.categoryId],
    references: [designCategories.id],
  }),
  promptTemplate: one(promptTemplates, {
    fields: [aiGenerations.promptTemplateId],
    references: [promptTemplates.id],
  }),
  versions: many(generationVersions),
  projects: many(projects),
  costLedgerEntries: many(aiCostLedger),
  analyticsMetrics: many(aiAnalyticsMetrics),
  learningFeedback: many(aiLearningFeedback),
}));

export const generationVersions = pgTable("generation_version", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  aiGenerationId: text("aiGenerationId")
    .notNull()
    .references(() => aiGenerations.id, { onDelete: "cascade" }),
  versionLabel: text("versionLabel").notNull(), // "Concept A", "Concept B", "v1.1"
  json: text("json").notNull(), // Structured layout payload
  previewUrl: text("previewUrl"),
  parentVersionId: text("parentVersionId"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const generationVersionsRelations = relations(generationVersions, ({ one }) => ({
  aiGeneration: one(aiGenerations, {
    fields: [generationVersions.aiGenerationId],
    references: [aiGenerations.id],
  }),
}));

export const aiCostLedger = pgTable("ai_cost_ledger", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").references(() => users.id, { onDelete: "set null" }),
  workspaceId: text("workspaceId").references(() => workspaces.id, { onDelete: "set null" }),
  projectId: text("projectId").references(() => projects.id, { onDelete: "set null" }),
  generationId: text("generationId").references(() => aiGenerations.id, { onDelete: "set null" }),
  providerSlug: text("providerSlug").notNull(),
  modelIdentifier: text("modelIdentifier").notNull(),
  promptTokens: integer("promptTokens").notNull(),
  completionTokens: integer("completionTokens").notNull(),
  totalTokens: integer("totalTokens").notNull(),
  costUsd: real("costUsd").notNull(),
  cachedResponse: boolean("cachedResponse").notNull().default(false),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
}, (table) => ({
  ledgerWorkspaceIdx: index("ledger_workspace_idx").on(table.workspaceId),
}));

export const aiCostLedgerRelations = relations(aiCostLedger, ({ one }) => ({
  user: one(users, {
    fields: [aiCostLedger.userId],
    references: [users.id],
  }),
  workspace: one(workspaces, {
    fields: [aiCostLedger.workspaceId],
    references: [workspaces.id],
  }),
  project: one(projects, {
    fields: [aiCostLedger.projectId],
    references: [projects.id],
  }),
  generation: one(aiGenerations, {
    fields: [aiCostLedger.generationId],
    references: [aiGenerations.id],
  }),
}));

export const aiJobQueue = pgTable("ai_job_queue", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId").references(() => users.id, { onDelete: "cascade" }),
  workspaceId: text("workspaceId").references(() => workspaces.id, { onDelete: "cascade" }),
  projectId: text("projectId").references(() => projects.id, { onDelete: "set null" }),
  taskTypeId: text("taskTypeId")
    .notNull()
    .references(() => aiTaskTypes.id),
  payloadJson: text("payloadJson").notNull(),
  status: text("status").$type<JobStatus>().notNull().default("PENDING"),
  resultJson: text("resultJson"),
  errorMessage: text("errorMessage"),
  attempts: integer("attempts").notNull().default(0),
  progressJson: text("progressJson"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
  completedAt: timestamp("completedAt", { mode: "date" }),
}, (table) => ({
  jobStatusIdx: index("job_status_idx").on(table.status),
}));

export const aiJobQueueRelations = relations(aiJobQueue, ({ one }) => ({
  user: one(users, {
    fields: [aiJobQueue.userId],
    references: [users.id],
  }),
  workspace: one(workspaces, {
    fields: [aiJobQueue.workspaceId],
    references: [workspaces.id],
  }),
  project: one(projects, {
    fields: [aiJobQueue.projectId],
    references: [projects.id],
  }),
  taskType: one(aiTaskTypes, {
    fields: [aiJobQueue.taskTypeId],
    references: [aiTaskTypes.id],
  }),
}));

export const aiAnalyticsMetrics = pgTable("ai_analytics_metric", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  eventCode: text("eventCode").notNull(),
  generationId: text("generationId").references(() => aiGenerations.id, { onDelete: "set null" }),
  projectId: text("projectId").references(() => projects.id, { onDelete: "set null" }),
  latencyMs: integer("latencyMs").notNull(),
  tokensUsed: integer("tokensUsed").notNull(),
  costUsd: real("costUsd").notNull(),
  qualityScore: real("qualityScore"),
  successFlag: boolean("successFlag").notNull().default(true),
  userRating: integer("userRating"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const aiAnalyticsMetricsRelations = relations(aiAnalyticsMetrics, ({ one }) => ({
  generation: one(aiGenerations, {
    fields: [aiAnalyticsMetrics.generationId],
    references: [aiGenerations.id],
  }),
  project: one(projects, {
    fields: [aiAnalyticsMetrics.projectId],
    references: [projects.id],
  }),
}));

export const aiLearningFeedback = pgTable("ai_learning_feedback", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  generationId: text("generationId").references(() => aiGenerations.id, { onDelete: "cascade" }),
  projectId: text("projectId").references(() => projects.id, { onDelete: "cascade" }),
  promptUsed: text("promptUsed").notNull(),
  outputLayoutJson: text("outputLayoutJson").notNull(),
  designerEditsJson: text("designerEditsJson"),
  rating: integer("rating").notNull(),
  acceptanceStatus: text("acceptanceStatus").notNull(), // ACCEPTED, REJECTED, MODIFIED
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const aiLearningFeedbackRelations = relations(aiLearningFeedback, ({ one }) => ({
  generation: one(aiGenerations, {
    fields: [aiLearningFeedback.generationId],
    references: [aiGenerations.id],
  }),
  project: one(projects, {
    fields: [aiLearningFeedback.projectId],
    references: [projects.id],
  }),
}));

// ==========================================
// 7. DESIGN SYSTEM TOKENS, RULES, COMPONENTS, BRANDS & ASSETS
// ==========================================
export const designTokens = pgTable("design_token", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  workspaceId: text("workspaceId").references(() => workspaces.id, { onDelete: "cascade" }),
  tokenGroup: text("tokenGroup").notNull(), // COLOR, TYPOGRAPHY, SPACING, RADIUS, SHADOW, MOTION
  tokenKey: text("tokenKey").notNull(),
  tokenValue: text("tokenValue").notNull(),
  description: text("description"),
}, (table) => ({
  tokenWorkspaceIdx: index("token_workspace_idx").on(table.workspaceId),
}));

export const designTokensRelations = relations(designTokens, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [designTokens.workspaceId],
    references: [workspaces.id],
  }),
}));

export const designConstraintRules = pgTable("design_constraint_rule", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  workspaceId: text("workspaceId").references(() => workspaces.id, { onDelete: "cascade" }),
  ruleType: text("ruleType").notNull(), // CONTRAST_MIN, FONT_MAX_COUNT, COLOR_MAX_COUNT
  ruleValueJson: text("ruleValueJson").notNull(),
  isActive: boolean("isActive").notNull().default(true),
});

export const designConstraintRulesRelations = relations(designConstraintRules, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [designConstraintRules.workspaceId],
    references: [workspaces.id],
  }),
}));

export const componentDefinitions = pgTable("component_definition", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  category: text("category").notNull(), // HERO, NAVBAR, PRICING, TESTIMONIAL, FOOTER
  defaultSemanticJson: text("defaultSemanticJson").notNull(),
  editablePropertiesSchema: text("editablePropertiesSchema").notNull(),
  previewImageUrl: text("previewImageUrl"),
  isActive: boolean("isActive").notNull().default(true),
});

export const componentDefinitionsRelations = relations(componentDefinitions, ({ many }) => ({
  treeNodes: many(componentTreeNodes),
}));

export const brandProfiles = pgTable("brand_profile", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  workspaceId: text("workspaceId")
    .references(() => workspaces.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  logoUrl: text("logoUrl"),
  primaryColor: text("primaryColor").notNull().default("#3B82F6"),
  secondaryColor: text("secondaryColor").notNull().default("#1E40AF"),
  accentColor: text("accentColor").notNull().default("#F59E0B"),
  headingFont: text("headingFont").notNull().default("Inter"),
  bodyFont: text("bodyFont").notNull().default("Inter"),
  toneOfVoice: text("toneOfVoice").notNull().default("Professional and modern"),
  customInstructions: text("customInstructions"),
  isDefault: boolean("isDefault").notNull().default(false),
});

export const brandProfilesRelations = relations(brandProfiles, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [brandProfiles.workspaceId],
    references: [workspaces.id],
  }),
  projects: many(projects),
}));

export const assetLibrary = pgTable("asset_library", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  workspaceId: text("workspaceId")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  assetType: text("assetType").notNull(), // IMAGE, ICON, LOGO, FONT
  url: text("url").notNull(),
  mimeType: text("mimeType").notNull(),
  fileSize: integer("fileSize").notNull(),
  width: integer("width"),
  height: integer("height"),
  tagsJson: text("tagsJson"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const assetLibraryRelations = relations(assetLibrary, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [assetLibrary.workspaceId],
    references: [workspaces.id],
  }),
  user: one(users, {
    fields: [assetLibrary.userId],
    references: [users.id],
  }),
}));

// ==========================================
// 8. MULTI-PAGE PROJECTS, SEMANTIC TREE & WORKFLOWS
// ==========================================
export const projects = pgTable("project", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, {
      onDelete: "cascade",
    }),
  workspaceId: text("workspaceId")
    .references(() => workspaces.id, { onDelete: "set null" }),
  brandProfileId: text("brandProfileId")
    .references(() => brandProfiles.id, { onDelete: "set null" }),
  categoryId: text("categoryId").references(() => designCategories.id),
  aiGenerationId: text("aiGenerationId").references(() => aiGenerations.id),
  activeVersionId: text("activeVersionId").references(() => generationVersions.id),
  json: text("json").notNull(),
  height: integer("height").notNull(),
  width: integer("width").notNull(),
  thumbnailUrl: text("thumbnailUrl"),
  isTemplate: boolean("isTemplate").default(false),
  isPro: boolean("isPro").default(false),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
}, (table) => ({
  projectUserIdx: index("project_user_idx").on(table.userId),
  projectWorkspaceIdx: index("project_workspace_idx").on(table.workspaceId),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  user: one(users, {
    fields: [projects.userId],
    references: [users.id],
  }),
  workspace: one(workspaces, {
    fields: [projects.workspaceId],
    references: [workspaces.id],
  }),
  brandProfile: one(brandProfiles, {
    fields: [projects.brandProfileId],
    references: [brandProfiles.id],
  }),
  category: one(designCategories, {
    fields: [projects.categoryId],
    references: [designCategories.id],
  }),
  aiGeneration: one(aiGenerations, {
    fields: [projects.aiGenerationId],
    references: [aiGenerations.id],
  }),
  activeVersion: one(generationVersions, {
    fields: [projects.activeVersionId],
    references: [generationVersions.id],
  }),
  pages: many(projectPages),
  treeNodes: many(componentTreeNodes),
  versions: many(projectVersions),
  comments: many(comments),
  orders: many(orders),
  costLedgerEntries: many(aiCostLedger),
  analyticsMetrics: many(aiAnalyticsMetrics),
  learningFeedback: many(aiLearningFeedback),
}));

export const projectPages = pgTable("project_page", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  projectId: text("projectId")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  sortOrder: integer("sortOrder").notNull().default(0),
  canvasWidth: integer("canvasWidth").notNull().default(1440),
  canvasHeight: integer("canvasHeight").notNull().default(1024),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
}, (table) => ({
  pageProjectIdx: index("page_project_idx").on(table.projectId),
}));

export const projectPagesRelations = relations(projectPages, ({ one, many }) => ({
  project: one(projects, {
    fields: [projectPages.projectId],
    references: [projects.id],
  }),
  treeNodes: many(componentTreeNodes),
  versions: many(projectVersions),
}));

export const componentTreeNodes = pgTable("component_tree_node", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  projectId: text("projectId")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  pageId: text("pageId")
    .notNull()
    .references(() => projectPages.id, { onDelete: "cascade" }),
  parentNodeId: text("parentNodeId"),
  componentDefinitionId: text("componentDefinitionId")
    .references(() => componentDefinitions.id, { onDelete: "set null" }),
  nodeType: text("nodeType").notNull(), // SECTION, CONTAINER, TEXT, IMAGE, BUTTON
  nodeName: text("nodeName").notNull(),
  semanticPropsJson: text("semanticPropsJson").notNull(),
  sortOrder: integer("sortOrder").notNull().default(0),
}, (table) => ({
  nodePageIdx: index("node_page_idx").on(table.pageId),
}));

export const componentTreeNodesRelations = relations(componentTreeNodes, ({ one }) => ({
  project: one(projects, {
    fields: [componentTreeNodes.projectId],
    references: [projects.id],
  }),
  page: one(projectPages, {
    fields: [componentTreeNodes.pageId],
    references: [projectPages.id],
  }),
  componentDefinition: one(componentDefinitions, {
    fields: [componentTreeNodes.componentDefinitionId],
    references: [componentDefinitions.id],
  }),
}));

export const workflowDefinitions = pgTable("workflow_definition", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  workflowType: text("workflowType").notNull(), // GENERATION, REGENERATION, EXPORT, DEPLOYMENT
  name: text("name").notNull(),
  statesJson: text("statesJson").notNull(),
  transitionsJson: text("transitionsJson").notNull(),
  isActive: boolean("isActive").notNull().default(true),
});

export const projectVersions = pgTable("project_version", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  projectId: text("projectId")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  pageId: text("pageId")
    .references(() => projectPages.id, { onDelete: "cascade" }),
  versionNumber: integer("versionNumber").notNull(),
  versionType: text("versionType").notNull(), // MANUAL, AUTOSAVE, AI_GENERATED, MILESTONE
  semanticLayoutJson: text("semanticLayoutJson").notNull(),
  fabricCanvasJson: text("fabricCanvasJson").notNull(),
  commitMessage: text("commitMessage"),
  createdByUserId: text("createdByUserId")
    .references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
}, (table) => ({
  versionProjectIdx: index("version_project_idx").on(table.projectId),
}));

export const projectVersionsRelations = relations(projectVersions, ({ one }) => ({
  project: one(projects, {
    fields: [projectVersions.projectId],
    references: [projects.id],
  }),
  page: one(projectPages, {
    fields: [projectVersions.pageId],
    references: [projectPages.id],
  }),
  creator: one(users, {
    fields: [projectVersions.createdByUserId],
    references: [users.id],
  }),
}));

// ==========================================
// 9. PROFESSIONAL DESIGNER ORDERS, ASSIGNMENTS, REVISIONS & COMMENTS
// ==========================================
export const orders = pgTable("order", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  orderNumber: text("orderNumber").notNull().unique(),
  customerId: text("customerId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  projectId: text("projectId")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  aiGenerationId: text("aiGenerationId").references(() => aiGenerations.id),
  status: text("status").$type<OrderStatus>().notNull().default("SUBMITTED"),
  creditsCharged: integer("creditsCharged").notNull(),
  customInstructions: text("customInstructions"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(users, {
    fields: [orders.customerId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [orders.projectId],
    references: [projects.id],
  }),
  aiGeneration: one(aiGenerations, {
    fields: [orders.aiGenerationId],
    references: [aiGenerations.id],
  }),
  assignments: many(designerAssignments),
  revisions: many(revisions),
  comments: many(comments),
}));

export const designerAssignments = pgTable("designer_assignment", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  orderId: text("orderId")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  designerId: text("designerId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  status: text("status").$type<AssignmentStatus>().notNull().default("CLAIMED"),
  assignedAt: timestamp("assignedAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
  deliveredAt: timestamp("deliveredAt", { mode: "date" }),
});

export const designerAssignmentsRelations = relations(designerAssignments, ({ one }) => ({
  order: one(orders, {
    fields: [designerAssignments.orderId],
    references: [orders.id],
  }),
  designer: one(users, {
    fields: [designerAssignments.designerId],
    references: [users.id],
  }),
}));

export const revisions = pgTable("revision", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  orderId: text("orderId")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  requestedBy: text("requestedBy")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  revisionNotes: text("revisionNotes").notNull(),
  status: text("status").$type<RevisionStatus>().notNull().default("OPEN"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const revisionsRelations = relations(revisions, ({ one }) => ({
  order: one(orders, {
    fields: [revisions.orderId],
    references: [orders.id],
  }),
  requester: one(users, {
    fields: [revisions.requestedBy],
    references: [users.id],
  }),
}));

export const comments = pgTable("comment", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  projectId: text("projectId").references(() => projects.id, { onDelete: "cascade" }),
  orderId: text("orderId").references(() => orders.id, { onDelete: "cascade" }),
  authorId: text("authorId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  canvasTarget: text("canvasTarget"), // JSON string: { x: number, y: number, objectId?: string }
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const commentsRelations = relations(comments, ({ one }) => ({
  project: one(projects, {
    fields: [comments.projectId],
    references: [projects.id],
  }),
  order: one(orders, {
    fields: [comments.orderId],
    references: [orders.id],
  }),
  author: one(users, {
    fields: [comments.authorId],
    references: [users.id],
  }),
}));

// ==========================================
// 10. BILLING, PLANS, ENTITLEMENTS, FEATURE FLAGS & AUDIT LOGS
// ==========================================
export const creditTransactions = pgTable("credit_transaction", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  amount: integer("amount").notNull(), // Positive for deposits, negative for deductions
  transactionType: text("transactionType").$type<TransactionType>().notNull(),
  referenceId: text("referenceId"), // ID of aiGeneration or order
  description: text("description").notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const creditTransactionsRelations = relations(creditTransactions, ({ one }) => ({
  user: one(users, {
    fields: [creditTransactions.userId],
    references: [users.id],
  }),
}));

export const subscriptions = pgTable("subscription", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId")
    .notNull()
    .references(() => users.id, {
      onDelete: "cascade",
    }),
  subscriptionId: text("subscriptionId").notNull(),
  customerId: text("customerId").notNull(),
  priceId: text("priceId").notNull(),
  status: text("status").notNull(),
  currentPeriodEnd: timestamp("currentPeriodEnd", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
});

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, {
    fields: [subscriptions.userId],
    references: [users.id],
  }),
}));

export const plans = pgTable("plan", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  creditsMonthly: integer("creditsMonthly").notNull(),
  priceUsd: real("priceUsd").notNull(),
  featuresJson: text("featuresJson").notNull(),
  isActive: boolean("isActive").notNull().default(true),
});

export const plansRelations = relations(plans, ({ many }) => ({
  entitlements: many(entitlements),
  workspaceSubscriptions: many(workspaceSubscriptions),
}));

export const entitlements = pgTable("entitlement", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  planId: text("planId")
    .notNull()
    .references(() => plans.id, { onDelete: "cascade" }),
  entitlementKey: text("entitlementKey").notNull(), // MAX_CONCURRENT_JOBS, ALLOWED_EXPORTS, CAN_USE_VISION
  entitlementValue: text("entitlementValue").notNull(),
});

export const entitlementsRelations = relations(entitlements, ({ one }) => ({
  plan: one(plans, {
    fields: [entitlements.planId],
    references: [plans.id],
  }),
}));

export const workspaceSubscriptions = pgTable("workspace_subscription", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  workspaceId: text("workspaceId")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  planId: text("planId")
    .notNull()
    .references(() => plans.id),
  status: text("status").notNull(),
  currentPeriodEnd: timestamp("currentPeriodEnd", { mode: "date" }),
});

export const workspaceSubscriptionsRelations = relations(workspaceSubscriptions, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [workspaceSubscriptions.workspaceId],
    references: [workspaces.id],
  }),
  plan: one(plans, {
    fields: [workspaceSubscriptions.planId],
    references: [plans.id],
  }),
}));

export const featureFlags = pgTable("feature_flag", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  flagKey: text("flagKey").notNull().unique(),
  description: text("description"),
  isEnabledByDefault: boolean("isEnabledByDefault").notNull().default(false),
  workspaceOverridesJson: text("workspaceOverridesJson"),
});

export const auditLogs = pgTable("audit_log", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  workspaceId: text("workspaceId").references(() => workspaces.id, { onDelete: "set null" }),
  userId: text("userId").references(() => users.id, { onDelete: "set null" }),
  actionCode: text("actionCode").notNull(), // PROJECT_CREATED, API_KEY_ADDED, ROLE_UPDATED
  entityType: text("entityType").notNull(),
  entityId: text("entityId").notNull(),
  oldValueJson: text("oldValueJson"),
  newValueJson: text("newValueJson"),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
}, (table) => ({
  auditWorkspaceIdx: index("audit_workspace_idx").on(table.workspaceId),
  auditUserIdx: index("audit_user_idx").on(table.userId),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [auditLogs.workspaceId],
    references: [workspaces.id],
  }),
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));

export const domainKnowledgePacks = pgTable("domain_knowledge_pack", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  industryCode: text("industryCode").notNull().unique(), // SAAS, HEALTHCARE, ECOMMERCE, FINTECH
  description: text("description"),
  templatesJson: text("templatesJson").notNull(),
  tokensJson: text("tokensJson").notNull(),
  rulesJson: text("rulesJson").notNull(),
  isActive: boolean("isActive").notNull().default(true),
});

// ==========================================
// 11. INSERT SCHEMAS (ZOD VALIDATION)
// ==========================================
export const usersInsertSchema = createInsertSchema(users);
export const workspacesInsertSchema = createInsertSchema(workspaces);
export const workspaceMembersInsertSchema = createInsertSchema(workspaceMembers);
export const rolesInsertSchema = createInsertSchema(roles);
export const permissionsInsertSchema = createInsertSchema(permissions);
export const rolePermissionsInsertSchema = createInsertSchema(rolePermissions);
export const apiKeysInsertSchema = createInsertSchema(apiKeys);
export const aiProvidersInsertSchema = createInsertSchema(aiProviders);
export const aiModelsInsertSchema = createInsertSchema(aiModels);
export const modelCapabilitiesInsertSchema = createInsertSchema(modelCapabilities);
export const aiTaskTypesInsertSchema = createInsertSchema(aiTaskTypes);
export const aiModelRoutesInsertSchema = createInsertSchema(aiModelRoutes);
export const providerHealthInsertSchema = createInsertSchema(providerHealth);
export const designCategoriesInsertSchema = createInsertSchema(designCategories);
export const wizardStepsInsertSchema = createInsertSchema(wizardSteps);
export const wizardQuestionsInsertSchema = createInsertSchema(wizardQuestions);
export const questionOptionsInsertSchema = createInsertSchema(questionOptions);
export const promptTemplatesInsertSchema = createInsertSchema(promptTemplates);
export const aiGenerationsInsertSchema = createInsertSchema(aiGenerations);
export const generationVersionsInsertSchema = createInsertSchema(generationVersions);
export const aiCostLedgerInsertSchema = createInsertSchema(aiCostLedger);
export const aiJobQueueInsertSchema = createInsertSchema(aiJobQueue);
export const aiAnalyticsMetricsInsertSchema = createInsertSchema(aiAnalyticsMetrics);
export const aiLearningFeedbackInsertSchema = createInsertSchema(aiLearningFeedback);
export const designTokensInsertSchema = createInsertSchema(designTokens);
export const designConstraintRulesInsertSchema = createInsertSchema(designConstraintRules);
export const componentDefinitionsInsertSchema = createInsertSchema(componentDefinitions);
export const brandProfilesInsertSchema = createInsertSchema(brandProfiles);
export const assetLibraryInsertSchema = createInsertSchema(assetLibrary);
export const projectsInsertSchema = createInsertSchema(projects);
export const projectPagesInsertSchema = createInsertSchema(projectPages);
export const componentTreeNodesInsertSchema = createInsertSchema(componentTreeNodes);
export const workflowDefinitionsInsertSchema = createInsertSchema(workflowDefinitions);
export const projectVersionsInsertSchema = createInsertSchema(projectVersions);
export const ordersInsertSchema = createInsertSchema(orders);
export const designerAssignmentsInsertSchema = createInsertSchema(designerAssignments);
export const revisionsInsertSchema = createInsertSchema(revisions);
export const commentsInsertSchema = createInsertSchema(comments);
export const creditTransactionsInsertSchema = createInsertSchema(creditTransactions);
export const subscriptionsInsertSchema = createInsertSchema(subscriptions);
export const plansInsertSchema = createInsertSchema(plans);
export const entitlementsInsertSchema = createInsertSchema(entitlements);
export const workspaceSubscriptionsInsertSchema = createInsertSchema(workspaceSubscriptions);
export const featureFlagsInsertSchema = createInsertSchema(featureFlags);
export const auditLogsInsertSchema = createInsertSchema(auditLogs);
export const domainKnowledgePacksInsertSchema = createInsertSchema(domainKnowledgePacks);

// ==========================================
// DESIGN BRIEFS — Wizard Context Persistence
// ==========================================
export const designBriefs = pgTable("design_brief", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  projectId: text("projectId")
    .references(() => projects.id, { onDelete: "set null" }),
  categoryId: text("categoryId")
    .notNull(),
  brandName: text("brandName").notNull(),
  valueProp: text("valueProp").notNull(),
  styleVibe: text("styleVibe").notNull().default("Clean Minimalist"),
  targetAudience: text("targetAudience"),
  ctaText: text("ctaText"),
  rawAnswersJson: text("rawAnswersJson").notNull().default("{}"),
  status: text("status").$type<"PENDING" | "GENERATING" | "COMPLETED" | "FAILED">().notNull().default("PENDING"),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow().$defaultFn(() => new Date()),
}, (table) => ({
  briefUserIdx: index("design_brief_user_idx").on(table.userId),
}));

export const designBriefsRelations = relations(designBriefs, ({ one }) => ({
  user: one(users, {
    fields: [designBriefs.userId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [designBriefs.projectId],
    references: [projects.id],
  }),
}));

export const designBriefsInsertSchema = createInsertSchema(designBriefs);

