import { getSupabaseClient } from '@/lib/supabase';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import { rupeesToPaise } from '@/services/p1/p1Math';
import { assertClubAdmin } from '@/services/p1/p1Shared';
import type { AppRole } from '@/types/domain';
import type { ProductBatch, ProductItem } from '@/types/p1';

export const p1Inventory = {
  // ---- Products & Batch Inventory ----
  async listProducts(clubId: string): Promise<ProductItem[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('club_id', clubId)
        .order('name', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((p) => {
        const lowerName = String(p.name ?? '').toLowerCase();
        const fallbackImg = lowerName.includes('afresh')
          ? '/images/product-afresh.jpg'
          : lowerName.includes('protein')
            ? '/images/product-protein.jpg'
            : '/images/product-formula1.jpg';
        return {
          id: p.id as string,
          clubId: p.club_id as string,
          sku: p.sku as string,
          category: p.category as string,
          name: p.name as string,
          description: p.description as string,
          imageUrl: fallbackImg,
          mrpPaise: Number(p.mrp_paise),
          ingredientsText: p.ingredients_text as string,
          nutritionPerServing: (p.nutrition_json as Record<string, string>) ?? {},
          usageInstructions: p.usage_instructions as string,
          allergensText: p.allergens_text as string,
          isVerified: Boolean(p.is_verified),
          isAvailable: Boolean(p.is_available),
        };
      });
    }
    return getP1Store().products.filter((p) => p.clubId === clubId);
  },

  async createProduct(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: {
      sku: string;
      category: string;
      name: string;
      description: string;
      mrpRupees: number;
      ingredientsText: string;
      usageInstructions: string;
      allergensText: string;
    },
  ): Promise<ProductItem> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('products')
        .insert({
          club_id: clubId,
          sku: input.sku.trim(),
          category: input.category.trim(),
          name: input.name.trim(),
          description: input.description.trim(),
          mrp_paise: rupeesToPaise(input.mrpRupees),
          ingredients_text: input.ingredientsText.trim(),
          nutrition_json: { serving: 'Refer to physical pack label' },
          usage_instructions: input.usageInstructions.trim(),
          allergens_text: input.allergensText.trim(),
          is_verified: true,
          is_available: true,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to create product');
      return {
        id: data.id as string,
        clubId,
        sku: data.sku as string,
        category: data.category as string,
        name: data.name as string,
        description: data.description as string,
        imageUrl: '/images/product-formula1.jpg',
        mrpPaise: Number(data.mrp_paise),
        ingredientsText: data.ingredients_text as string,
        nutritionPerServing: (data.nutrition_json as Record<string, string>) ?? {},
        usageInstructions: data.usage_instructions as string,
        allergensText: data.allergens_text as string,
        isVerified: Boolean(data.is_verified),
        isAvailable: Boolean(data.is_available),
      };
    }
    const product: ProductItem = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      sku: input.sku.trim(),
      category: input.category.trim(),
      name: input.name.trim(),
      description: input.description.trim(),
      imageUrl: '/images/product-formula1.jpg',
      mrpPaise: rupeesToPaise(input.mrpRupees),
      ingredientsText: input.ingredientsText.trim(),
      nutritionPerServing: { serving: 'Refer to physical pack label' },
      usageInstructions: input.usageInstructions.trim(),
      allergensText: input.allergensText.trim(),
      isVerified: true,
      isAvailable: true,
    };
    getP1Store().products.unshift(product);
    return product;
  },

  async toggleProductAvailability(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    productId: string,
  ): Promise<ProductItem> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: curr, error: getErr } = await supabase
        .from('products')
        .select('*')
        .eq('id', productId)
        .eq('club_id', clubId)
        .single();
      if (getErr || !curr) throw new Error(getErr?.message ?? 'Product not found');
      const { data, error } = await supabase
        .from('products')
        .update({ is_available: !curr.is_available })
        .eq('id', productId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update product');
      return {
        id: data.id as string,
        clubId,
        sku: data.sku as string,
        category: data.category as string,
        name: data.name as string,
        description: data.description as string,
        imageUrl: '/images/product-formula1.jpg',
        mrpPaise: Number(data.mrp_paise),
        ingredientsText: data.ingredients_text as string,
        nutritionPerServing: (data.nutrition_json as Record<string, string>) ?? {},
        usageInstructions: data.usage_instructions as string,
        allergensText: data.allergens_text as string,
        isVerified: Boolean(data.is_verified),
        isAvailable: Boolean(data.is_available),
      };
    }
    const product = getP1Store().products.find((p) => p.id === productId && p.clubId === clubId);
    if (!product) throw new Error('Product not found');
    product.isAvailable = !product.isAvailable;
    return { ...product };
  },

  async createBatch(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: {
      productId: string;
      batchCode: string;
      expiryDate: string;
      quantityOnHand: number;
      lowStockThreshold: number;
      unitCostRupees: number;
    },
  ): Promise<ProductBatch> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('product_batches')
        .insert({
          club_id: clubId,
          product_id: input.productId,
          batch_code: input.batchCode.trim(),
          expiry_date: input.expiryDate,
          quantity_on_hand: Math.max(0, Math.trunc(input.quantityOnHand)),
          low_stock_threshold: Math.max(0, Math.trunc(input.lowStockThreshold)),
          unit_cost_paise: rupeesToPaise(input.unitCostRupees),
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to create batch');
      return {
        id: data.id as string,
        clubId,
        productId: data.product_id as string,
        batchCode: data.batch_code as string,
        expiryDate: data.expiry_date as string,
        quantityOnHand: Number(data.quantity_on_hand),
        lowStockThreshold: Number(data.low_stock_threshold),
        unitCostPaise: Number(data.unit_cost_paise),
      };
    }
    const batch: ProductBatch = {
      id: `batch-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      productId: input.productId,
      batchCode: input.batchCode.trim(),
      expiryDate: input.expiryDate,
      quantityOnHand: Math.max(0, Math.trunc(input.quantityOnHand)),
      lowStockThreshold: Math.max(0, Math.trunc(input.lowStockThreshold)),
      unitCostPaise: rupeesToPaise(input.unitCostRupees),
    };
    getP1Store().batches.unshift(batch);
    return batch;
  },

  async listInventoryBatches(clubId: string, role: Exclude<AppRole, 'public'>): Promise<ProductBatch[]> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('product_batches')
        .select('*')
        .eq('club_id', clubId)
        .order('expiry_date', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((b) => ({
        id: b.id as string,
        clubId: b.club_id as string,
        productId: b.product_id as string,
        batchCode: b.batch_code as string,
        expiryDate: b.expiry_date as string,
        quantityOnHand: Number(b.quantity_on_hand),
        lowStockThreshold: Number(b.low_stock_threshold),
        unitCostPaise: Number(b.unit_cost_paise),
      }));
    }
    return getP1Store().batches.filter((b) => b.clubId === clubId);
  },

  async adjustBatchStock(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    batchId: string,
    delta: number,
    reason: string,
  ): Promise<ProductBatch> {
    assertClubAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: curr, error: getErr } = await supabase
        .from('product_batches')
        .select('*')
        .eq('id', batchId)
        .eq('club_id', clubId)
        .single();
      if (getErr || !curr) throw new Error(getErr?.message ?? 'Batch not found');
      const nextQty = Number(curr.quantity_on_hand) + delta;
      if (nextQty < 0) throw new Error('Stock quantity cannot become negative.');
      const { data: userData } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('product_batches')
        .update({ quantity_on_hand: nextQty })
        .eq('id', batchId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to adjust batch');
      if (userData.user) {
        await supabase.from('inventory_transactions').insert({
          club_id: clubId,
          product_id: curr.product_id as string,
          batch_id: batchId,
          tx_type: delta >= 0 ? 'addition' : 'deduction',
          quantity_delta: delta,
          reason,
          actor_user_id: userData.user.id,
        });
      }
      return {
        id: data.id as string,
        clubId,
        productId: data.product_id as string,
        batchCode: data.batch_code as string,
        expiryDate: data.expiry_date as string,
        quantityOnHand: Number(data.quantity_on_hand),
        lowStockThreshold: Number(data.low_stock_threshold),
        unitCostPaise: Number(data.unit_cost_paise),
      };
    }

    const store = getP1Store();
    const batch = store.batches.find((b) => b.id === batchId && b.clubId === clubId);
    if (!batch) throw new Error('Batch not found');
    const nextQty = batch.quantityOnHand + delta;
    if (nextQty < 0) throw new Error('Stock quantity cannot become negative.');

    batch.quantityOnHand = nextQty;
    store.inventoryTx.unshift({
      id: `itx-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      productId: batch.productId,
      batchId: batch.id,
      txType: delta >= 0 ? 'addition' : 'deduction',
      quantityDelta: delta,
      reason,
      createdAt: new Date().toISOString(),
    });
    return { ...batch };
  },
};
