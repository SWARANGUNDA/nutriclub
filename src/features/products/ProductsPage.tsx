import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Info, Search, ShieldCheck } from 'lucide-react';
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Verified Product Catalogue</h1>
          <p className="text-sm text-ink-muted">
            Authorised product details, ingredients, usage instructions, and allergen notices.
          </p>
        </div>
        <Badge variant="info" className="gap-1.5">
          <Info className="h-3.5 w-3.5" />
          Online Checkout Disabled Pending Distributor Permission
        </Badge>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-3 h-4 w-4 text-ink-subtle" />
          <Input
            className="pl-9"
            placeholder="Search verified products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter product category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 rounded-md border border-line bg-surface px-3 text-sm text-ink"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'all' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
      </div>

      {productsQuery.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matching products" description="Adjust your search term or category filter." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <Card key={product.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">{product.category}</Badge>
                  {product.isVerified ? (
                    <Badge variant="success" className="gap-1">
                      <ShieldCheck className="h-3 w-3" />
                      Verified Label
                    </Badge>
                  ) : null}
                </div>
                <CardTitle className="pt-2">{product.name}</CardTitle>
                <CardDescription>{product.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-muted">MRP</span>
                  <span className="font-semibold text-ink">{formatPaiseToInr(product.mrpPaise)}</span>
                </div>
                <p className="text-xs text-ink-muted">
                  <strong>Allergens:</strong> {product.allergensText}
                </p>
                <Button variant="outline" size="sm" className="w-full" onClick={() => setSelectedProduct(product)}>
                  View Verified Nutrition & Usage
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {selectedProduct ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle>{selectedProduct.name}</CardTitle>
              <CardDescription>
                SKU: {selectedProduct.sku} • MRP {formatPaiseToInr(selectedProduct.mrpPaise)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase text-ink-subtle">Ingredients Summary</p>
                <p className="mt-1 text-ink-muted">{selectedProduct.ingredientsText}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-ink-subtle">Verified Serving Notes</p>
                <ul className="mt-1 space-y-1 text-xs text-ink">
                  {Object.entries(selectedProduct.nutritionPerServing).map(([k, v]) => (
                    <li key={k} className="flex justify-between rounded bg-canvas px-2.5 py-1.5">
                      <span className="capitalize text-ink-muted">{k}</span>
                      <span className="font-medium">{v}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-ink-subtle">Usage & Allergens</p>
                <p className="mt-1 text-xs text-ink-muted">{selectedProduct.usageInstructions}</p>
                <p className="mt-1 text-xs font-medium text-semantic-warning">
                  Allergen Notice: {selectedProduct.allergensText}
                </p>
              </div>
              <div className="flex justify-end pt-2">
                <Button variant="outline" onClick={() => setSelectedProduct(null)}>
                  Close
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
