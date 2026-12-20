//* schema in drizzle
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

// enums

export const staffUserRolesEnum = pgEnum("staff_user_roles_enum", [
  "SHOP_ADMIN",
  "SUPERADMIN",
]);

export const orderTypeEnum = pgEnum("order_type_enum", ["SALE", "RENTAL"]);

export const depositStatusEnum = pgEnum("deposit_status_enum", [
  "PENDING",
  "HELD",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
  "FORFEITED",
]);

export const reviewSourceTypeEnum = pgEnum("review_source_type_enum", [
  "VERIFIED_PURCHASE",
  "VERIFIED_RENTAL",
  "INSTAGRAM_FEATURE",
]);

export const notificationTypeEnum = pgEnum("notification_type_enum", [
  "NEW_SALE_ORDER",
  "UTR_SUBMITTED",
  "NEW_RENTAL_QUOTE",
  "RENTAL_DUE_TODAY",
  "LOW_STOCK",
]);

export const mediaTypeEnum = pgEnum("media_type_enum", ["VIDEO", "IMAGE"]);

export const orderStatusTypeEnum = pgEnum("order_status_type_enum", [
  "AWAITING_PAYMENT",
  "UTR_SUBMITTED",
  "PAYMENT_REJECTED",
  "VERIFIED_PAID",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "QUOTE_CONFIRMED",
  "QUOTE_REJECTED",
  "DISPATCHED_OR_PICKED_UP",
  "ACTIVE_RENTAL",
  "RETURNED_PENDING_INSPECTION",
  "RETURN_COMPLETED",
  "CANCELLED",
  "QUOTE_REQUESTED",
]);

// tables

export const staffUserTable = pgTable("staff_users", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  fullName: text("full_name").notNull(),
  email: text("email").unique(),
  phone: varchar("phone", { length: 10 }).unique().notNull(),
  hashedPassword: text("hashed_password").notNull(),
  role: staffUserRolesEnum("role").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
});

export const storeSettingsTable = pgTable(
  "store_settings",
  {
    id: integer("id").primaryKey().default(1),
    shopName: text("shop_name").notNull(),
    inquiryPhone: varchar("inquiry_phone", { length: 10 }).notNull(),
    whatsappNumber: varchar("whatsapp_number", { length: 10 }).notNull(),
    shopTiming: text("shop_timing"),
    shopLat: doublePrecision("shop_lat").notNull(),
    shopLng: doublePrecision("shop_lng").notNull(),
    maxRentalRadiusKm: numeric("max_rental_radius_km", {
      precision: 10,
      scale: 2,
    }).default("5.00"),
    shopPincode: varchar("shop_pincode", { length: 6 }).notNull(),
    puneShippingFee: integer("pune_shipping_fee"),
    outsidePuneShippingFee: integer("outside_pune_shipping_fee"),
    shopUpiId: text("shop_upi_id").notNull(),
    upiPayeeName: text("upi_payee_name").notNull(),
    fallbackStaticUpiQrKey: text("fallback_static_upi_qr_key"),
    fallbackStaticUpiQrFileId: text("fallback_static_upi_qr_file_id"),
    ordersPaused: boolean("orders_paused").default(false).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [check("singleton_id_check", sql`${table.id} = 1`)],
);

export const settingsAuditLogsTable = pgTable("settings_audit_logs", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  staffUser: integer("staff_user")
    .notNull()
    .references(() => staffUserTable.id, {
      onUpdate: "no action",
      onDelete: "restrict",
    }),
  settingFieldName: text("setting_field_name").notNull(),
  oldValue: text("old_value"),
  newValue: text("new_value").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const categoriesTable = pgTable("categories", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  slug: text("slug").unique().notNull(),
  displayName: text("display_name").notNull(),
  sortOrder: smallint("sort_order"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const productsTable = pgTable(
  "products",
  {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categoriesTable.id, {
        onUpdate: "no action",
        onDelete: "restrict",
      }),
    slug: text("slug").unique().notNull(),
    title: text("title").notNull(),
    description: text("description"),
    salePrice: integer("sale_price").notNull(),
    stockQuantity: smallint("stock_quantity").notNull(),
    isRentable: boolean("is_rentable").notNull(),
    isActive: boolean("is_active").notNull(),
    isFeatured: boolean("is_featured").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    check("stock_quantity_check", sql`${table.stockQuantity} >= 0`),
    index("products_category_id_is_active_index").on(
      table.categoryId,
      table.isActive,
    ),
  ],
);

export const productImagesTable = pgTable("product_images", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  productId: integer("product_id")
    .notNull()
    .references(() => productsTable.id, {
      onUpdate: "no action",
      onDelete: "cascade",
    }),
  publicObjectKey: text("public_object_key"),
  publicObjectFileId: text("public_object_file_id"),
  altText: text("alt_text"),
  sortOrder: smallint("sort_order"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const heroSectionReelsTable = pgTable("hero_section_reels", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  productId: integer("product_id").references(() => productsTable.id, {
    onUpdate: "no action",
    onDelete: "set null",
  }),
  caption: text("caption"),
  publicVideoObjectKey: text("public_video_object_key"),
  publicVideoFileId: text("public_video_file_id"),
  sortOrder: smallint("sort_order").notNull(),
  activeFlag: boolean("active_flag").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  mediaType: mediaTypeEnum("media_type").notNull(),
});

export const customersTable = pgTable("customers", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  phone: varchar("phone", { length: 10 }).unique().notNull(),
  fullName: text("full_name").notNull(),
  latestAddress: text("latest_address").notNull(),
  latestPincode: varchar("latest_pincode", { length: 6 }).notNull(),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const ordersTable = pgTable(
  "orders",
  {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    humanReadableOrderNumber: text("human_readable_order_number")
      .unique()
      .notNull(),
    trackingToken: text("tracking_token").unique().notNull(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customersTable.id, {
        onUpdate: "no action",
        onDelete: "restrict",
      }),
    orderType: orderTypeEnum("order_type").notNull(),
    orderStatus: orderStatusTypeEnum("order_status").notNull(),
    subtotal: integer("subtotal").notNull(),
    shippingFee: integer("shipping_fee").notNull(),
    totalPayable: integer("total_payable").notNull(),
    upiUtr: varchar("upi_utr", { length: 12 }).unique(),
    privateScreenshotKey: text("private_screenshot_key"),
    paymentVerifiedAt: timestamp("payment_verified_at", { withTimezone: true }),
    parcelTrackingUrl: text("parcel_tracking_url"),
    adminNote: text("admin_note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    customerNameSnapshot: text("customer_name_snapshot").notNull(),
    customerPhoneSnapshot: varchar("customer_phone_snapshot", {
      length: 10,
    }).notNull(),
    customerAddressSnapshot: text("customer_address_snapshot").notNull(),
    customerPincodeSnapshot: varchar("customer_pincode_snapshot", {
      length: 6,
    }).notNull(),
  },
  (table) => [
    index("orders_customer_id_created_at_index").on(
      table.customerId,
      table.createdAt,
    ),
    index("orders_order_status_index").on(table.orderStatus),
  ],
);

export const orderItemsTable = pgTable(
  "order_items",
  {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    orderId: integer("order_id")
      .notNull()
      .references(() => ordersTable.id, {
        onUpdate: "no action",
        onDelete: "cascade",
      }),
    productId: integer("product_id")
      .notNull()
      .references(() => productsTable.id, {
        onUpdate: "no action",
        onDelete: "restrict",
      }),
    quantity: smallint("quantity").notNull(),
    productNameSnapshot: text("product_name_snapshot").notNull(),
    productUnitPrice: integer("product_unit_price").notNull(),
  },
  (table) => [check("order_item_quantity_check", sql`${table.quantity} >= 1`)],
);

export const rentalBookingsTable = pgTable(
  "rental_bookings",
  {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    orderId: integer("order_id")
      .unique()
      .notNull()
      .references(() => ordersTable.id, {
        onUpdate: "no action",
        onDelete: "cascade",
      }),
    productId: integer("product_id")
      .notNull()
      .references(() => productsTable.id, {
        onUpdate: "no action",
        onDelete: "restrict",
      }),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    customerLat: doublePrecision("customer_lat"),
    customerLng: doublePrecision("customer_lng"),
    calculatedDistanceKm: numeric("calculated_distance_km", {
      precision: 10,
      scale: 2,
    }),
    negotiatedRentalFee: integer("negotiated_rental_fee"),
    securityDeposit: integer("security_deposit"),
    depositStatus: depositStatusEnum("deposit_status").notNull(),
    lateFee: integer("late_fee").notNull().default(0),
    damageFee: integer("damage_fee").notNull().default(0),
    depositRefunded: integer("deposit_refunded"),
    returnInspectionNote: text("return_inspection_note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    check(
      "rental_end_date_start_date_check",
      sql`${table.endDate} >= ${table.startDate}`,
    ),
    index("rental_bookings_product_id_start_date_end_date_index").on(
      table.productId,
      table.startDate,
      table.endDate,
    ),
  ],
);

export const reviewsTable = pgTable(
  "reviews",
  {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    productId: integer("product_id").references(() => productsTable.id, {
      onUpdate: "no action",
      onDelete: "cascade",
    }),
    orderItemId: integer("order_item_id")
      .unique()
      .references(() => orderItemsTable.id, {
        onUpdate: "no action",
        onDelete: "set null",
      }),
    sourceType: reviewSourceTypeEnum("source_type").notNull(),
    reviewerDisplayName: text("reviewer_display_name").notNull(),
    starRating: smallint("star_rating").notNull(),
    reviewCommentText: text("review_comment_text"),
    reviewPhotoKey: text("review_photo_key"),
    reviewPhotoFileId: text("review_photo_file_id"),
    adminReply: text("admin_reply"),
    isVisible: boolean("is_visible").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    check("reviews_star_rating", sql`${table.starRating} BETWEEN 1 AND 5`),
    index("reviews_product_id_is_visible_index").on(
      table.productId,
      table.isVisible,
    ),
  ],
);

export const adminNotificationsTable = pgTable(
  "admin_notifications",
  {
    id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
    orderId: integer("order_id").references(() => ordersTable.id, {
      onUpdate: "no action",
      onDelete: "set null",
    }),
    productId: integer("product_id").references(() => productsTable.id, {
      onUpdate: "no action",
      onDelete: "set null",
    }),
    notificationType: notificationTypeEnum("notification_type").notNull(),
    title: text("title").notNull(),
    message: text("message"),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("admin_notifications_index").on(table.isRead, table.createdAt),
  ],
);
