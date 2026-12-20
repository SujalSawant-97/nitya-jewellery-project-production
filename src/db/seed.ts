//* for seeding data script
import { config } from "dotenv";
config({ path: ".env.local" });

const { db } = await import("./index");
import {
  adminNotificationsTable,
  categoriesTable,
  customersTable,
  heroSectionReelsTable,
  orderItemsTable,
  ordersTable,
  productImagesTable,
  productsTable,
  rentalBookingsTable,
  reviewsTable,
  staffUserTable,
  storeSettingsTable,
} from "./schema";

await db
  .insert(storeSettingsTable)
  .values({
    id: 1,
    shopName: "Nitya Jewellery",
    inquiryPhone: "9800001122",
    whatsappNumber: "0000000000",
    shopTiming: "10:30 AM - 8:30 PM (Mon - Sun)",
    shopLat: 18.7186,
    shopLng: 73.7676,
    maxRentalRadiusKm: "5.00",
    shopPincode: "412109",
    puneShippingFee: 50,
    outsidePuneShippingFee: 150,
    shopUpiId: "nityajewellery@upi",
    upiPayeeName: "Nitya Jewellery",
    fallbackStaticUpiQrKey: null,
    fallbackStaticUpiQrFileId: null,
    ordersPaused: false,
  })
  .onConflictDoNothing();

await db
  .insert(staffUserTable)
  .values([
    {
      fullName: "Developer Admin",
      email: "superadmin@nityajewellery.in",
      phone: "9800001122",
      hashedPassword: "PLACEHOLDER_HASH",
      role: "SUPERADMIN",
      isActive: true,
    },
    {
      fullName: "Shop Owner",
      email: "owner@nityajewellery.in",
      phone: "9800003332",
      hashedPassword: "PLACEHOLDER_HASH",
      role: "SHOP_ADMIN",
      isActive: true,
    },
  ])
  .onConflictDoNothing();

await db
  .insert(categoriesTable)
  .values([
    {
      sortOrder: 1,
      slug: "bridal-sets",
      displayName: "Bridal Sets",
      isActive: true,
    },
    {
      sortOrder: 2,
      slug: "maharashtrian-thushi",
      displayName: "Maharashtrian Thushi",
      isActive: true,
    },
    {
      sortOrder: 3,
      slug: "kolhapuri-saaj",
      displayName: "Kolhapuri Saaj",
      isActive: true,
    },
    {
      sortOrder: 4,
      slug: "necklaces",
      displayName: "Necklaces",
      isActive: true,
    },
    {
      sortOrder: 5,
      slug: "bangles",
      displayName: "Bangles",
      isActive: true,
    },
    {
      sortOrder: 6,
      slug: "earrings",
      displayName: "Earrings",
      isActive: true,
    },
    {
      sortOrder: 7,
      slug: "mangalsutra",
      displayName: "Mangalsutra",
      isActive: true,
    },
    {
      sortOrder: 8,
      slug: "hair-accessories",
      displayName: "Hair Accessories",
      isActive: true,
    },
  ])
  .onConflictDoNothing();

await db
  .insert(productsTable)
  .values([
    {
      categoryId: 1,
      slug: "royal-kemp-bridal-set",
      title: "Royal Kemp Bridal Set",
      description:
        "Matte gold finish with matching long haram, choker, and jhumkas.",
      salePrice: 4500,
      stockQuantity: 2,
      isRentable: true,
      isActive: true,
      isFeatured: true,
    },
    {
      categoryId: 3,
      slug: "traditional-kolhapuri-saaj",
      title: "Traditional Kolhapuri Saaj",
      description: "Handcrafted 21-pan traditional Maharashtrian saaj.",
      salePrice: 1800,
      stockQuantity: 4,
      isRentable: true,
      isActive: true,
      isFeatured: true,
    },
    {
      categoryId: 2,
      slug: "moti-peshwai-thushi",
      title: "Moti Peshwai Thushi",
      description: "Pearl-studded adjustable choker with golden ghat.",
      salePrice: 1250,
      stockQuantity: 5,
      isRentable: false,
      isActive: true,
      isFeatured: true,
    },
    {
      categoryId: 5,
      slug: "antique-temple-bangles",
      title: "Antique Temple Bangles",
      description: "Adjustable screw-lock Lakshmi motif bangles, size 2.4–2.6.",
      salePrice: 850,
      stockQuantity: 6,
      isRentable: false,
      isActive: true,
      isFeatured: false,
    },
    {
      categoryId: 6,
      slug: "peacock-jhumka-earrings",
      title: "Peacock Jhumka Earrings",
      description: "Lightweight oxidized gold-tone jhumkas with pearl drops.",
      salePrice: 450,
      stockQuantity: 1,
      isRentable: false,
      isActive: true,
      isFeatured: true,
    },
    {
      categoryId: 7,
      slug: "short-daily-mangalsutra",
      title: "Short Daily Mangalsutra",
      description: "18-inch delicate black-bead chain with AD pendant.",
      salePrice: 350,
      stockQuantity: 10,
      isRentable: false,
      isActive: true,
      isFeatured: false,
    },
  ])
  .onConflictDoNothing();

await db
  .insert(productImagesTable)
  .values([
    {
      productId: 1,
      publicObjectKey: "seed/royal-kemp-bridal-set-1.webp",
      publicObjectFileId: null,
      altText: "Royal Kemp Bridal Set front view",
      sortOrder: 1,
    },
    {
      productId: 2,
      publicObjectKey: "traditional-kolhapuri-saaj",
      publicObjectFileId: null,
      altText: "Traditional Kolhapuri Saaj closeup",
      sortOrder: 1,
    },
  ])
  .onConflictDoNothing();

await db
  .insert(heroSectionReelsTable)
  .values({
    productId: 1,
    caption: "Bridal Season Collection — Rent or Buy in Dehugaon",
    publicVideoObjectKey: null,
    publicVideoFileId: null,
    sortOrder: 1,
    activeFlag: true,
    mediaType: "IMAGE",
  })
  .onConflictDoNothing();

await db
  .insert(customersTable)
  .values([
    {
      phone: "9823012345",
      fullName: "Priya Sharma",
      latestAddress: "Flat 204, Sai Residency, Dehugaon, Pune",
      latestPincode: "412109",
      password: null,
    },
    {
      phone: "9822054321",
      fullName: "Sneha Patil",
      latestAddress: "Near Main Chowk, Alandi Road, Pune",
      latestPincode: "412105",
      password: null,
    },
  ])
  .onConflictDoNothing();

await db
  .insert(ordersTable)
  .values([
    {
      humanReadableOrderNumber: "NJ-2026-0001",
      trackingToken: "demo-track-sale-0001",
      customerId: 1,
      orderType: "SALE",
      orderStatus: "DELIVERED",
      subtotal: 1250,
      shippingFee: 50,
      totalPayable: 1300,
      upiUtr: "434289104512",
      customerNameSnapshot: "Priya Sharma",
      customerPhoneSnapshot: "9823012345",
      customerAddressSnapshot: "Flat 204, Sai Residency, Dehugaon, Pune",
      customerPincodeSnapshot: "412109",
    },
    {
      humanReadableOrderNumber: "NJ-2026-0002",
      trackingToken: "demo-track-sale-0002",
      customerId: 2,
      orderType: "RENTAL",
      orderStatus: "QUOTE_REQUESTED",
      subtotal: 0,
      shippingFee: 0,
      totalPayable: 0,
      upiUtr: null,
      customerNameSnapshot: "Sneha Patil",
      customerPhoneSnapshot: "9822054321",
      customerAddressSnapshot: "Near Main Chowk, Alandi Road, Pune",
      customerPincodeSnapshot: "412105",
    },
  ])
  .onConflictDoNothing();

await db
  .insert(orderItemsTable)
  .values([
    {
      orderId: 1,
      productId: 3,
      quantity: 1,
      productNameSnapshot: "Moti Peshwai Thushi",
      productUnitPrice: 1250,
    },
    {
      orderId: 2,
      productId: 1,
      quantity: 1,
      productNameSnapshot: "Royal Kemp Bridal Set",
      productUnitPrice: 4500,
    },
  ])
  .onConflictDoNothing();

await db
  .insert(rentalBookingsTable)
  .values({
    orderId: 2,
    productId: 1,
    startDate: "2026-12-20",
    endDate: "2026-12-23",
    customerLat: 18.732,
    customerLng: 73.781,
    calculatedDistanceKm: "2.08",
    negotiatedRentalFee: null,
    securityDeposit: null,
    depositStatus: "PENDING",
    lateFee: 0,
    damageFee: 0,
    depositRefunded: null,
  })
  .onConflictDoNothing();

await db
  .insert(reviewsTable)
  .values({
    productId: 3,
    sourceType: "VERIFIED_PURCHASE",
    reviewerDisplayName: "Priya S.",
    starRating: 5,
    reviewCommentText: "Beautiful pearl finish and quick delivery in Dehugaon!",
    reviewPhotoKey: null,
    reviewPhotoFileId: null,
    adminReply: "Thank you so much, Priya!",
    isVisible: true,
  })
  .onConflictDoNothing();

await db
  .insert(adminNotificationsTable)
  .values({
    orderId: 2,
    productId: 1,
    notificationType: "NEW_RENTAL_QUOTE",
    title: "New Bridal Rental Quote",
    message: "Sneha Patil requested Royal Kemp Bridal Set (20–23 Dec).",
    isRead: false,
  })
  .onConflictDoNothing();

console.log("Seed Complete");
