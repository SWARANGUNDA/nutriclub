import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Info, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { formatPaiseToInr } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/FormControls';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/States';
import type { ProductItem } from '@/types/p1';

export function ProductsPage() {
  const { session } = useAuth();
  const [search, setSearch] = React.useState('');
  const [category, setCategory] = React.useState('all');
  const [selectedProduct, setSelectedProduct] = React.useState<ProductItem | null>(null);

  const clubId = session?.activeClubId ?? '';

  const productsQuery = useQuery({
    queryKey: ['p1-products', clubId],
    queryFn: () => p1Service.listProducts(clubId),
    enabled: Boolean(clubId),
  });

  const products = productsQuery.data ?? [];
  const categories = ['all', ...new Set(products.map((p) => p.category))];
  const filtered = products.filter((p) => {
    const matchesCat = category === 'all' || p.category === category;
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#CBE0D5] bg-gradient-to-r from-[#153F32] to-[#1F5C49] p-6 text-white shadow-card">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-[#AEE4C9]">
            <Sparkles className="h-3.5 w-3.5" />
            Authorised Club Nutrition Catalogue
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Verified Product Catalogue</h1>
          <p className="max-w-2xl text-sm text-white/80">
            Explore verified nutrition profiles, preparation instructions, and allergen disclosures for products served at
            your club.
          </p>
        </div>
        <Badge className="border-white/20 bg-white/10 text-white backdrop-blur-sm">
          <Info className="mr-1.5 h-3.5 w-3.5" />
          Online Checkout Disabled Pending Permission
        </Badge>
      </div>

      {/* Search & Category Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search className="absolute left-3 top-3 h-4 w-4 text-ink-subtle" />
          <Input
            className="pl-9"
            placeholder="Search Formula 1, Afresh, Protein..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter product category">
          {categories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-brand-primary bg-brand-primary text-white'
                    : 'border-line bg-surface text-ink-muted hover:border-brand-secondary/50 hover:text-ink'
                }`}
              >
                {cat === 'all' ? 'All Products' : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product Grid */}
      {productsQuery.isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-96 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No matching products" description="Adjust your search term or category filter." />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product, idx) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.05 }}
            >
              <Card className="group flex h-full flex-col justify-between overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-secondary/50 hover:shadow-elevated">
                <div>
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-line bg-canvas">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      <Badge className="border border-white/60 bg-white/90 text-ink backdrop-blur-sm">
                        {product.category}
                      </Badge>
                    </div>
                    {product.isVerified ? (
                      <div className="absolute right-3 top-3">
                        <Badge variant="success" className="gap-1 shadow-sm">
                          <ShieldCheck className="h-3 w-3" />
                          Verified
                        </Badge>
                      </div>
                    ) : null}
                  </div>

                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg leading-snug">{product.name}</CardTitle>
                    </div>
                    <CardDescription className="line-clamp-2">{product.description}</CardDescription>
                  </CardHeader>
                </div>

                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg bg-brand-tint/50 px-3.5 py-2.5">
                    <span className="text-xs font-medium text-ink-muted">Official MRP</span>
                    <span className="tabular-nums text-lg font-bold text-brand-primary">
                      {formatPaiseToInr(product.mrpPaise)}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(product.nutritionPerServing)
                      .slice(0, 2)
                      .map(([k, v]) => (
                        <span
                          key={k}
                          className="rounded-md border border-line bg-canvas px-2 py-1 text-[11px] text-ink-muted"
                        >
                          <strong className="capitalize text-ink">{k}:</strong> {v}
                        </span>
                      ))}
                  </div>

                  <p className="text-xs text-ink-muted">
                    <strong className="text-ink">Allergens:</strong> {product.allergensText}
                  </p>

                  <Button variant="primary" size="sm" className="w-full" onClick={() => setSelectedProduct(product)}>
                    View Verified Nutrition &amp; Usage
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Rich Two-Column Product Detail Modal */}
      {selectedProduct ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-2xl overflow-hidden shadow-elevated">
            <div className="grid md:grid-cols-5">
              <div className="relative bg-canvas md:col-span-2">
                <img
                  src={selectedProduct.imageUrl}
                  alt={selectedProduct.name}
                  className="h-56 w-full object-cover md:h-full"
                />
              </div>
              <div className="p-6 md:col-span-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="success" className="mb-2 gap-1">
                      <ShieldCheck className="h-3 w-3" />
                      Verified Label Info
                    </Badge>
                    <h2 className="text-lg font-semibold text-ink">{selectedProduct.name}</h2>
                    <p className="text-xs text-ink-muted">
                      SKU: {selectedProduct.sku} • MRP{' '}
                      <span className="tabular-nums font-semibold text-brand-primary">
                        {formatPaiseToInr(selectedProduct.mrpPaise)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close modal"
                    onClick={() => setSelectedProduct(null)}
                    className="rounded-md p-1.5 text-ink-muted hover:bg-canvas hover:text-ink"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-3 text-sm">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                      Ingredients Summary
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">{selectedProduct.ingredientsText}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                      Verified Serving Notes
                    </p>
                    <ul className="mt-1 space-y-1 text-xs text-ink">
                      {Object.entries(selectedProduct.nutritionPerServing).map(([k, v]) => (
                        <li key={k} className="flex justify-between rounded-md bg-canvas px-2.5 py-1.5">
                          <span className="capitalize text-ink-muted">{k}</span>
                          <span className="font-medium">{v}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                      Usage &amp; Allergen Advisory
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">{selectedProduct.usageInstructions}</p>
                    <p className="mt-1.5 rounded-md bg-brand-goldTint px-2.5 py-1.5 text-xs font-medium text-[#92400E]">
                      Allergen Notice: {selectedProduct.allergensText}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex justify-end">
                  <Button variant="outline" size="sm" onClick={() => setSelectedProduct(null)}>
                    Close
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
