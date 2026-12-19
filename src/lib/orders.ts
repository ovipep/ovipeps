import { orderIncludesPeptides } from "@/lib/order-email-video";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { syncAvailableProducts } from "@/lib/catalog-sync";
import {
  attributeOrder,
  createCommission,
  resolveActiveAffiliate,
} from "@/lib/affiliate";
import { resolveActiveGiftCard } from "@/lib/gift-cards";
import {
  AFFILIATE_CUSTOMER_DISCOUNT_RATE,
  roundMoney,
} from "@/lib/affiliate-program";
import {
  applyCatalogVariantPolicy,
  getCatalogProductName,
} from "@/lib/catalog-status";
import { generateOrderNumber } from "@/lib/utils";
import { buildEmailTemplate, sendEmail } from "@/lib/emails";
import {
  getOrderConfirmationAttachments,
  isEpithalonOrderItem,
  isSs31OrderItem,
  isDsipOrderItem,
  isBpc157OrderItem,
  isKpvOrderItem,
  isTb500OrderItem,
  isTirzepatideOrderItem,
  isSemaxOrderItem,
  isSelankOrderItem,
  isCagrilintideOrderItem,
  isPinealonOrderItem,
  isTesamorelinOrderItem,
  isGhkcOrderItem,
  isCjcIpamorelinOrderItem,
  isNadPlusOrderItem,
  isMotscOrderItem,
  isRetatrutideOrderItem,
} from "@/lib/order-email-attachments";
import { deliverRestockEvent } from "@/lib/restock-notifications";
import { getBlackFridayOffer } from "@/lib/black-friday-sale";

export interface ShippingAddress {
  firstName: string;
  lastName: string;
  address1?: string;
  address2?: string;
  city?: string;
  province?: string;
  postalCode?: string;
  country: string;
  phone?: string;
}

export interface CreateOrderItem {
  productId: string;
  variantId: string;
  sku?: string;
  quantity: number;
}

export interface CreateOrderInput {
  email: string;
  deliveryMethod?: "SHIPPING" | "PICKUP";
  shippingAddress: ShippingAddress;
  billingAddress: ShippingAddress;
  items: CreateOrderItem[];
  discountCode?: string | null;
  affiliateCode?: string | null;
  giftCardCode?: string | null;
  referralCode?: string | null;
  userId: string;
}

const FLAT_SHIPPING_RATE = 25;
export const UNPAID_ORDER_EXPIRY_HOURS = 72;

function unpaidOrderCutoff(now = new Date()) {
  return new Date(
    now.getTime() - UNPAID_ORDER_EXPIRY_HOURS * 60 * 60 * 1000
  );
}

async function cancelExpiredOrder(orderId: string, now = new Date()) {
  const result = await db.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: {
        id: orderId,
        status: "AWAITING_PAYMENT",
        createdAt: { lte: unpaidOrderCutoff(now) },
      },
      include: { items: true },
    });

    if (!order) return { cancelled: false, eventIds: [] as string[] };

    const variants = await tx.productVariant.findMany({
      where: { id: { in: order.items.map((item) => item.variantId) } },
      select: { id: true, productId: true },
    });
    const productIds = [...new Set(variants.map((variant) => variant.productId))].sort();
    for (const productId of productIds) {
      await tx.$queryRaw`SELECT id FROM "Product" WHERE id = ${productId} FOR UPDATE`;
    }
    const before = new Map<string, number>();
    for (const productId of productIds) {
      const total = await tx.productVariant.aggregate({ where: { productId }, _sum: { stockQuantity: true } });
      before.set(productId, total._sum.stockQuantity ?? 0);
    }

    const cancelled = await tx.order.updateMany({
      where: {
        id: order.id,
        status: "AWAITING_PAYMENT",
        createdAt: { lte: unpaidOrderCutoff(now) },
      },
      data: { status: "CANCELLED", cancelledAt: now },
    });

    if (cancelled.count !== 1) return { cancelled: false, eventIds: [] as string[] };

    for (const item of order.items) {
      if ((item.reservedQuantity ?? item.quantity) <= 0) continue;
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: {
          stockQuantity: { increment: item.reservedQuantity ?? item.quantity },
          inStock: true,
        },
      });
    }

    if (order.discountCode) {
      await tx.discountCode.updateMany({
        where: { code: order.discountCode, usedCount: { gt: 0 } },
        data: { usedCount: { decrement: 1 } },
      });
    }

    const eventIds: string[] = [];
    for (const productId of productIds) {
      const total = await tx.productVariant.aggregate({ where: { productId }, _sum: { stockQuantity: true } });
      if ((before.get(productId) ?? 0) <= 0 && (total._sum.stockQuantity ?? 0) > 0) {
        const event = await tx.restockEvent.create({ data: { productId, occurredAt: now } });
        eventIds.push(event.id);
      }
    }

    return { cancelled: true, eventIds };
  });
  for (const eventId of result.eventIds) {
    try {
      await deliverRestockEvent(eventId);
    } catch (error) {
      console.error("Restock notification delivery failed after inventory release", error);
    }
  }
  return result.cancelled;
}

export async function expireUnpaidOrders(now = new Date()) {
  const expired = await db.order.findMany({
    where: {
      status: "AWAITING_PAYMENT",
      createdAt: { lte: unpaidOrderCutoff(now) },
    },
    select: { id: true },
  });

  let cancelledCount = 0;
  for (const order of expired) {
    if (await cancelExpiredOrder(order.id, now)) cancelledCount += 1;
  }

  return cancelledCount;
}

export async function deleteOrder(
  orderId: string,
  options: { deletedBy?: string } = {}
) {
  const result = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true, commission: true },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    const eventIds: string[] = [];

    // Checkout reserves inventory immediately. Only an order still awaiting
    // payment has stock that must be released when it is permanently deleted.
    if (order.status === "AWAITING_PAYMENT") {
      const variants = await tx.productVariant.findMany({
        where: { id: { in: order.items.map((item) => item.variantId) } },
        select: { id: true, productId: true },
      });
      const productIds = [
        ...new Set(variants.map((variant) => variant.productId)),
      ].sort();

      for (const productId of productIds) {
        await tx.$queryRaw`SELECT id FROM "Product" WHERE id = ${productId} FOR UPDATE`;
      }

      const before = new Map<string, number>();
      for (const productId of productIds) {
        const total = await tx.productVariant.aggregate({
          where: { productId },
          _sum: { stockQuantity: true },
        });
        before.set(productId, total._sum.stockQuantity ?? 0);
      }

      for (const item of order.items) {
        if ((item.reservedQuantity ?? item.quantity) <= 0) continue;
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: {
            stockQuantity: { increment: item.reservedQuantity ?? item.quantity },
            inStock: true,
          },
        });
      }

      if (order.discountCode) {
        await tx.discountCode.updateMany({
          where: { code: order.discountCode, usedCount: { gt: 0 } },
          data: { usedCount: { decrement: 1 } },
        });
      }

      for (const productId of productIds) {
        const total = await tx.productVariant.aggregate({
          where: { productId },
          _sum: { stockQuantity: true },
        });
        if ((before.get(productId) ?? 0) <= 0 && (total._sum.stockQuantity ?? 0) > 0) {
          const event = await tx.restockEvent.create({
            data: { productId, occurredAt: new Date() },
          });
          eventIds.push(event.id);
        }
      }
    }

    if (order.commission) {
      await tx.affiliatePayoutItem.updateMany({
        where: { commissionId: order.commission.id },
        data: { commissionId: null },
      });
      await tx.affiliateCommission.delete({
        where: { id: order.commission.id },
      });
    }

    await tx.bulkOrderRequest.updateMany({where:{orderId:order.id},data:{status:"OPTED_OUT",recapApprovedAt:null,orderId:null}});
    await tx.order.delete({ where: { id: order.id } });
    await tx.auditLog.create({
      data: {
        userId: options.deletedBy,
        action: "DELETE_ORDER",
        entity: "Order",
        entityId: order.id,
        details: JSON.stringify({
          orderNumber: order.orderNumber,
          email: order.email,
          status: order.status,
          total: order.total,
        }),
      },
    });

    return { orderNumber: order.orderNumber, eventIds };
  });

  for (const eventId of result.eventIds) {
    try {
      await deliverRestockEvent(eventId);
    } catch (error) {
      console.error("Restock notification delivery failed after order deletion", error);
    }
  }

  return { orderNumber: result.orderNumber };
}

type OrderForConfirmation = Prisma.OrderGetPayload<{
  include: { items: true };
}>;

function getOrderCustomerFirstName(order: OrderForConfirmation) {
  const address = order.shippingAddress;
  if (
    address &&
    typeof address === "object" &&
    !Array.isArray(address) &&
    typeof address.firstName === "string" &&
    address.firstName.trim()
  ) {
    return address.firstName.trim();
  }
  return "Research Customer";
}

async function sendOrderConfirmationEmail(
  order: OrderForConfirmation,
  options: { resend?: boolean; customerName?: string } = {}
) {
  const includesRetatrutide = order.items.some(isRetatrutideOrderItem);
  const includesCjcIpamorelin = order.items.some(isCjcIpamorelinOrderItem);
  const includesMotsc = order.items.some(isMotscOrderItem);
  const includesNadPlus = order.items.some(isNadPlusOrderItem);
  const includesBpc157 = order.items.some(isBpc157OrderItem);
  const includesKpv = order.items.some(isKpvOrderItem);
  const includesTb500 = order.items.some(isTb500OrderItem);
  const includesGhkc = order.items.some(isGhkcOrderItem);
  const includesEpithalon = order.items.some(isEpithalonOrderItem);
  const includesSs31 = order.items.some(isSs31OrderItem);
  const includesDsip = order.items.some(isDsipOrderItem);
  const includesTirzepatide = order.items.some(isTirzepatideOrderItem);
  const includesSemax = order.items.some(isSemaxOrderItem);
  const includesSelank = order.items.some(isSelankOrderItem);
  const includesCagrilintide = order.items.some(isCagrilintideOrderItem);
  const includesPinealon = order.items.some(isPinealonOrderItem);
  const includesTesamorelin = order.items.some(isTesamorelinOrderItem);
  const [eTransferSetting, purchasedProducts] = await Promise.all([
    db.siteSetting.findUnique({ where: { key: "etransfer_email" } }),
    db.product.findMany({
      where: { id: { in: [...new Set(order.items.map((item) => item.productId))] } },
      select: { category: true },
    }),
  ]);
  const includesPeptides = orderIncludesPeptides(purchasedProducts);
  const attachments = await getOrderConfirmationAttachments(
    includesRetatrutide,
    includesCjcIpamorelin,
    includesMotsc,
    includesNadPlus,
    includesBpc157,
    includesGhkc,
    includesEpithalon,
    includesSs31,
    includesDsip,
    includesKpv,
    includesTb500,
    includesTirzepatide,
    includesSemax,
    includesSelank,
    includesCagrilintide,
    includesPinealon,
    includesTesamorelin,
  );
  const resendWindow = Math.floor(Date.now() / (5 * 60 * 1000));
  const idempotencyKey = options.resend
    ? `order-confirmation-resend-${order.id}-${resendWindow}`
    : `order-confirmation-${order.id}`;
  const result = await sendEmail(
    order.email,
    await buildEmailTemplate("order_confirmation", {
      orderNumber: order.orderNumber,
      total: `$${order.total.toFixed(2)} CAD`,
      name: options.customerName ?? getOrderCustomerFirstName(order),
      etransferEmail: eTransferSetting?.value ?? "ovipeps@gmail.com",
      autodepositName: "Ivo Ziedins",
      items: order.items
        .map(
          (item) =>
            `${item.productName} — ${item.variantName} × ${item.quantity}: $${item.totalPrice.toFixed(2)} CAD`
        )
        .join("\n"),
    }, { includeReconstituteVideo: includesPeptides }),
    { attachments, idempotencyKey }
  );
  if (!result.success) {
    throw new Error(result.error);
  }
  console.info("Order confirmation email sent", {
    orderNumber: order.orderNumber,
    emailId: result.id,
    attachmentCount: attachments?.length ?? 0,
    includesRetatrutide,
    includesCjcIpamorelin,
    includesMotsc,
    includesGhkc,
    resend: options.resend ?? false,
  });
  return {
    id: result.id,
    attachmentCount: attachments?.length ?? 0,
    includesRetatrutide,
    includesCjcIpamorelin,
    includesMotsc,
    includesGhkc,
  };
}

export async function resendOrderConfirmation(orderId: string) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order) throw new Error("Order not found");
  const bulk = await db.bulkOrderRequest.findFirst({where:{orderId:order.id}});
  if (bulk?.decisionToken) {
    const { sendRecordedBulkConfirmation } = await import("@/lib/bulk-checkout");
    await sendRecordedBulkConfirmation(bulk.decisionToken);
    return { id: bulk.recapEmailId ?? undefined, attachmentCount: 0, includesRetatrutide: order.items.some(isRetatrutideOrderItem) };
  }
  return sendOrderConfirmationEmail(order, { resend: true });
}

async function calculateDiscount(
  code: string | null | undefined,
  subtotal: number
) {
  if (!code?.trim()) {
    return { discountAmount: 0, discountCode: null as string | null, isGiftCard: false };
  }

  const discount = await db.discountCode.findFirst({
    where: {
      code: code.trim().toUpperCase(),
      active: true,
    },
  });

  if (!discount) {
    throw new Error("Invalid discount code");
  }

  const now = new Date();
  if (discount.startsAt && discount.startsAt > now) {
    throw new Error("Discount code is not yet active");
  }
  if (discount.expiresAt && discount.expiresAt < now) {
    throw new Error("Discount code has expired");
  }
  if (discount.maxUses !== null && discount.usedCount >= discount.maxUses) {
    throw new Error("Discount code has reached its usage limit");
  }
  if (discount.minOrderAmount && subtotal < discount.minOrderAmount) {
    throw new Error(
      `Minimum order amount of $${discount.minOrderAmount.toFixed(2)} required for this code`
    );
  }

  let discountAmount = 0;
  if (discount.type === "PERCENTAGE") {
    discountAmount = Math.round(subtotal * (discount.value / 100) * 100) / 100;
  } else {
    discountAmount = Math.min(subtotal, discount.value);
  }

  return { discountAmount, discountCode: discount.code, isGiftCard: discount.isGiftCard };
}

export async function createOrder(
  input: CreateOrderInput,
  deferNotifications?: (task: () => Promise<void>) => void
) {
  if (!input.userId) {
    throw new Error("Sign in or create an account before placing an order.");
  }
  if (!input.items.length) {
    throw new Error("Cart is empty");
  }

  try {
    await syncAvailableProducts();
  } catch (error) {
    // Checkout uses the canonical SKU policy below, so a nonessential catalog
    // refresh must not block an otherwise valid order.
    console.error("Catalog refresh during checkout failed", error);
  }

  const variantIds = input.items.map((item) => item.variantId).filter(Boolean);
  const variantSkus = input.items
    .map((item) => item.sku?.trim().toUpperCase())
    .filter((sku): sku is string => Boolean(sku));
  const variants = await db.productVariant.findMany({
    where: {
      deletedAt: null,
      OR: [
        ...(variantIds.length ? [{ id: { in: variantIds } }] : []),
        ...(variantSkus.length ? [{ sku: { in: variantSkus } }] : []),
      ],
    },
    include: { product: true },
  });

  const variantsById = new Map(variants.map((variant) => [variant.id, variant]));
  const variantsBySku = new Map(variants.map((variant) => [variant.sku, variant]));

  let subtotal = 0;
  const orderItems = input.items.map((item) => {
    const variantById = variantsById.get(item.variantId);
    const normalizedSku = item.sku?.trim().toUpperCase();
    const variant =
      variantById ??
      (normalizedSku ? variantsBySku.get(normalizedSku) : undefined);
    if (!variant) {
      throw new Error(
        "One or more cart items are no longer available. Please refresh your cart."
      );
    }
    if (variantById && variant.productId !== item.productId) {
      throw new Error("Product and variant mismatch");
    }
    const catalogVariant = applyCatalogVariantPolicy(
      variant.sku,
      variant.price,
      variant.stockQuantity
    );
    if (!catalogVariant.inStock || catalogVariant.stockQuantity < item.quantity) {
      throw new Error(`${variant.product.name} — ${variant.name} is restocking`);
    }

    const unitPrice = catalogVariant.price;
    const totalPrice = Math.round(unitPrice * item.quantity * 100) / 100;
    subtotal += totalPrice;

    return {
      productId: variant.productId,
      variantId: variant.id,
      productName: getCatalogProductName(
        variant.product.slug,
        variant.product.name
      ),
      variantName: variant.name,
      sku: variant.sku,
      quantity: item.quantity,
      unitPrice,
      totalPrice,
    };
  });
  const submittedAffiliateCode =
    input.affiliateCode?.trim().toUpperCase() ||
    input.referralCode?.trim().toUpperCase() ||
    null;
  const submittedGiftCardCode = input.giftCardCode?.trim().toUpperCase() || null;
  if (submittedGiftCardCode && submittedAffiliateCode) {
    throw new Error("Gift cards cannot be combined with affiliate codes");
  }
  const giftCard = submittedGiftCardCode
    ? await resolveActiveGiftCard(submittedGiftCardCode)
    : null;
  if (submittedGiftCardCode && !giftCard) {
    throw new Error("Gift card is inactive or has already been redeemed");
  }
  const affiliate = submittedAffiliateCode
    ? await resolveActiveAffiliate(submittedAffiliateCode)
    : null;
  if (submittedAffiliateCode && !affiliate) {
    throw new Error("Affiliate code not found or inactive");
  }

  const saleItems = orderItems.filter((item) => {
    const product = variantsById.get(item.variantId)?.product;
    return product?.published && product.category === "RESEARCH_PEPTIDE";
  });
  const saleVialCount = saleItems.reduce((sum, item) => sum + item.quantity, 0);
  const saleEligibleSubtotal = roundMoney(
    saleItems.reduce((sum, item) => sum + item.totalPrice, 0)
  );
  const priorPaidOrders = await db.order.count({
    where: {
      OR: [
        { userId: input.userId },
        { email: input.email.trim().toLowerCase() },
      ],
      AND: [{
        OR: [
          { paidAt: { not: null } },
          { status: { in: ["PAYMENT_RECEIVED", "PROCESSING", "SHIPPED", "COMPLETED"] } },
        ],
      }],
    },
  });
  const saleOffer = getBlackFridayOffer(saleVialCount, priorPaidOrders === 0);
  const blackFridayDiscountAmount = saleOffer.discountRate
    ? roundMoney(saleEligibleSubtotal * (saleOffer.discountRate / 100))
    : 0;

  if (giftCard && input.discountCode?.trim()) {
    throw new Error("Gift cards cannot be combined with another discount code");
  }
  if (giftCard && (saleOffer.discountRate > 0 || saleOffer.freeShipping)) {
    throw new Error("Gift cards cannot be combined with other offers");
  }
  const promotion = await calculateDiscount(
    giftCard ? submittedGiftCardCode : input.discountCode,
    subtotal
  );
  if (promotion.isGiftCard && !giftCard) {
    throw new Error("Enter the gift card in the gift card field");
  }
  const affiliateDiscountAmount = affiliate
    ? roundMoney(subtotal * (AFFILIATE_CUSTOMER_DISCOUNT_RATE / 100))
    : 0;
  // Gift cards are the only discount on an order; all other offers are rejected.
  const discountAmount = giftCard
    ? promotion.discountAmount
    : Math.min(
        subtotal,
        roundMoney(
          promotion.discountAmount +
            affiliateDiscountAmount +
            blackFridayDiscountAmount
        )
      );
  const discountCode = promotion.discountCode;

  const shippingAmount =
    input.deliveryMethod === "PICKUP"
      ? 0
      : saleOffer.freeShipping
        ? 0
        : FLAT_SHIPPING_RATE;
  const taxAmount = 0;
  const total =
    Math.round((subtotal - discountAmount + shippingAmount + taxAmount) * 100) /
    100;

  const orderNumber = generateOrderNumber();
  const normalizedEmail = input.email.trim().toLowerCase();
  const transactionResult = await db.$transaction(async (tx) => {
    for (const item of orderItems) {
      const reserved = await tx.productVariant.updateMany({
        where: {
          id: item.variantId,
          deletedAt: null,
          stockQuantity: { gte: item.quantity },
        },
        data: { stockQuantity: { decrement: item.quantity } },
      });

      if (reserved.count !== 1) {
        throw new Error(`${item.productName} — ${item.variantName} is restocking`);
      }
    }

    // Keep the stored availability flag synchronized with the quantity that
    // powers both the admin inventory screen and the public shop. This runs in
    // the same transaction as the order, so a failed order cannot consume stock.
    const affectedVariantIds = [...new Set(orderItems.map((item) => item.variantId))];
    const affectedVariants = await tx.productVariant.findMany({
      where: { id: { in: affectedVariantIds } },
      select: { id: true, stockQuantity: true },
    });
    for (const variant of affectedVariants) {
      await tx.productVariant.update({
        where: { id: variant.id },
        data: { inStock: variant.stockQuantity > 0 },
      });
    }

    const customer = await tx.user.findUnique({ where: { id: input.userId } });
    if (!customer) {
      throw new Error("Sign in or create an account before placing an order.");
    }
    if (customer.email.trim().toLowerCase() !== normalizedEmail) {
      throw new Error("The signed-in account does not match this order.");
    }

    const created = await tx.order.create({
      data: {
        orderNumber,
        userId: customer.id,
        email: normalizedEmail,
        status: "AWAITING_PAYMENT",
        paymentMethod: "INTERAC_E_TRANSFER",
        subtotal,
        discountAmount,
        shippingAmount,
        taxAmount,
        total,
        discountCode: discountCode ?? undefined,
        notes: saleOffer.discountRate
          ? "Black Friday 2026: " + saleOffer.discountRate + "% on " + saleVialCount + " peptide vials"
          : undefined,
        affiliateCode: affiliate?.code,
        referralCode: input.referralCode?.trim() || undefined,
        shippingAddress: {
          ...input.shippingAddress,
          deliveryMethod: input.deliveryMethod ?? "SHIPPING",
        } as unknown as Prisma.InputJsonValue,
        billingAddress: {
          ...input.billingAddress,
        } as unknown as Prisma.InputJsonValue,
        items: {
          create: orderItems,
        },
      },
      include: {
        items: true,
        payments: true,
      },
    });

    if (input.deliveryMethod !== "PICKUP") {
      await tx.address.updateMany({
        where: { userId: customer.id, isDefault: true },
        data: { isDefault: false },
      });
      const savedAddress = await tx.address.findFirst({
        where: {
          userId: customer.id,
          firstName: input.shippingAddress.firstName,
          lastName: input.shippingAddress.lastName,
          address1: input.shippingAddress.address1!,
          address2: input.shippingAddress.address2 ?? null,
          city: input.shippingAddress.city!,
          province: input.shippingAddress.province!,
          postalCode: input.shippingAddress.postalCode!,
          country: input.shippingAddress.country,
        },
      });
      if (savedAddress) {
        await tx.address.update({ where: { id: savedAddress.id }, data: { phone: input.shippingAddress.phone ?? null, isDefault: true, label: "Shipping" } });
      } else {
        await tx.address.create({ data: {
          userId: customer.id,
          firstName: input.shippingAddress.firstName,
          lastName: input.shippingAddress.lastName,
          address1: input.shippingAddress.address1!,
          address2: input.shippingAddress.address2,
          city: input.shippingAddress.city!,
          province: input.shippingAddress.province!,
          postalCode: input.shippingAddress.postalCode!,
          country: input.shippingAddress.country,
          phone: input.shippingAddress.phone,
          label: "Shipping",
          isDefault: true,
        } });
      }
    }

    const savedBillingAddress = await tx.address.findFirst({
      where: { userId: customer.id, label: "Billing" },
    });
    const billingAddressData = {
      firstName: input.billingAddress.firstName,
      lastName: input.billingAddress.lastName,
      address1: input.billingAddress.address1!,
      address2: input.billingAddress.address2 ?? null,
      city: input.billingAddress.city!,
      province: input.billingAddress.province!,
      postalCode: input.billingAddress.postalCode!,
      country: input.billingAddress.country,
      phone: input.billingAddress.phone ?? null,
      label: "Billing",
      isDefault: false,
    };
    if (savedBillingAddress) {
      await tx.address.update({ where: { id: savedBillingAddress.id }, data: billingAddressData });
    } else {
      await tx.address.create({ data: { userId: customer.id, ...billingAddressData } });
    }

    if (discountCode && promotion.isGiftCard) {
      const consumed = await tx.discountCode.updateMany({
        where: {
          code: discountCode,
          isGiftCard: true,
          active: true,
          maxUses: 1,
          usedCount: 0,
        },
        data: { usedCount: { increment: 1 } },
      });
      if (consumed.count !== 1) {
        throw new Error("Gift card has already been redeemed");
      }
    } else if (discountCode) {
      await tx.discountCode.update({
        where: { code: discountCode },
        data: { usedCount: { increment: 1 } },
      });
    }

    return created;
  }, { maxWait: 10000, timeout: 20000 });
  const order = transactionResult;

  const finishNotifications = async () => {

    try {
      const { sendInventoryAlertsForVariants } = await import("@/lib/inventory");
      await sendInventoryAlertsForVariants(orderItems.map((item) => item.variantId));
    } catch (error) {
      console.error("Inventory alert email failed", error);
    }

    try {
      if (affiliate) {
        await attributeOrder(order.id, affiliate.code);
      }
    } catch (error) {
      // Attribution is secondary and must never turn a completed order into a
      // checkout failure for the customer.
      console.error("Order affiliate attribution failed", error);
    }

    try {
      await sendOrderConfirmationEmail(order, {
        customerName: input.shippingAddress.firstName,
      });
    } catch (error) {
      // The order is valid even when the email provider is temporarily unavailable.
      console.error("Order confirmation email failed", error);
    }
  };
  if (deferNotifications) {
    deferNotifications(finishNotifications);
  } else {
    await finishNotifications();
  }
  return order;
}

export async function getOrderByNumber(orderNumber: string) {
  const existing = await db.order.findUnique({
    where: { orderNumber },
    select: { id: true, status: true, createdAt: true },
  });

  if (
    existing?.status === "AWAITING_PAYMENT" &&
    existing.createdAt <= unpaidOrderCutoff()
  ) {
    await cancelExpiredOrder(existing.id);
  }

  return db.order.findUnique({
    where: { orderNumber },
    include: {
      items: true,
      payments: {
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function updatePaymentReference(
  orderNumber: string,
  paymentReference: string
) {
  const order = await db.order.findUnique({
    where: { orderNumber },
  });

  if (!order) return null;

  return db.order.update({
    where: { id: order.id },
    data: { paymentReference: paymentReference.trim() },
    include: {
      items: true,
      payments: {
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function confirmPayment(
  orderId: string,
  options: { confirmedBy?: string; paymentReference?: string } = {}
) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { payments: true },
  });

  if (!order) {
    throw new Error("Order not found");
  }

  if (order.status !== "AWAITING_PAYMENT") {
    throw new Error("Order is not awaiting payment");
  }

  if (order.createdAt <= unpaidOrderCutoff()) {
    await cancelExpiredOrder(order.id);
    throw new Error("Order was automatically cancelled because payment was not received within 72 hours");
  }

  const pendingPayment = order.payments.find(
    (payment) => payment.status === "PENDING"
  );

  const now = new Date();

  const updatedOrder = await db.$transaction(async (tx) => {
    const paymentData = {
      status: "CONFIRMED" as const,
      confirmedAt: now,
      confirmedBy: options.confirmedBy,
      reference: options.paymentReference ?? order.paymentReference ?? undefined,
    };

    if (pendingPayment) {
      await tx.payment.update({
        where: { id: pendingPayment.id },
        data: paymentData,
      });
    } else {
      await tx.payment.create({
        data: {
          orderId: order.id,
          amount: order.total,
          method: order.paymentMethod,
          ...paymentData,
        },
      });
    }

    const confirmed = await tx.order.updateMany({
      where: { id: orderId, status: "AWAITING_PAYMENT" },
      data: {
        status: "PAYMENT_RECEIVED",
        paidAt: now,
        paymentReference:
          options.paymentReference ?? order.paymentReference ?? undefined,
      },
    });

    if (confirmed.count !== 1) {
      throw new Error("Order is no longer awaiting payment");
    }

    return tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: true, payments: true },
    });
  });

  await createCommission(orderId);

  return updatedOrder;
}
