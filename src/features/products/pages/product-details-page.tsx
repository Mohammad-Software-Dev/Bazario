import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ContactUserButton } from "@/features/chat/components/contact-user-button";
import { FavoriteButton } from "@/features/engagement/components/favorite-button";
import { RatingBadge } from "@/features/engagement/components/rating-stars";
import { ReportButton } from "@/features/engagement/components/report-button";
import { ReviewsSection } from "@/features/engagement/components/reviews-section";
import { ProductPurchaseCard } from "@/features/products/components/product-purchase-card";
import { useProductQuery } from "@/features/products/hooks/use-product-query";
import { resolveMediaUrl } from "@/lib/api/asset-url";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { useAuth } from "@/lib/auth/use-auth";
import { formatMoney } from "@/lib/i18n/format";
import { getLocalizedValue } from "@/lib/localized-value";

function parseProductId(value: string | undefined) {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return null;
  }

  return parsed;
}

export function ProductDetailsPage() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const { productId: productIdParam } = useParams();
  const productId = parseProductId(productIdParam);
  const productQuery = useProductQuery(productId ?? 0, Boolean(productId));

  if (!productId) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 md:py-12">
        <Card>
          <CardContent className="py-6 text-sm text-destructive">
            {t("details.invalidProductId")}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (productQuery.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 md:py-12">
        <Card className="self-start overflow-hidden pt-0">
          <div className="aspect-[16/9] animate-pulse bg-muted" />
          <CardHeader className="space-y-2">
            <div className="h-6 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="h-4 w-full animate-pulse rounded bg-muted" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
            <div className="h-4 w-4/6 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (productQuery.isError) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 md:py-12">
        <Card>
          <CardContent className="py-6 text-sm text-destructive">
            {getApiErrorMessage(
              productQuery.error,
              t("details.loadProductError"),
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  const product = productQuery.data?.result;

  if (!product) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 md:py-12">
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            {t("details.productNotFound")}
          </CardContent>
        </Card>
      </div>
    );
  }

  const productName =
    getLocalizedValue(product.name) || t("common.untitledProduct");
  const productDescription =
    getLocalizedValue(product.description) || t("common.noDescriptionYet");
  const categoryName =
    getLocalizedValue(product.category?.name) || t("common.uncategorized");
  const storeName =
    product.seller?.store_name ?? t("catalog.independentSeller");
  const sellerName =
    product.seller?.user?.name ?? t("catalog.sellerProfilePending");
  const contactUserId = product.seller?.user?.id ?? null;
  const isOwner = session?.user.id === contactUserId;
  const images = product.images
    .map((image) => resolveMediaUrl(image.image_url, image.image))
    .filter(Boolean) as string[];
  const primaryImage = images[0] ?? null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 md:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">
            {t("details.productDetails")}
          </p>
          <h1 className="font-heading text-3xl font-semibold text-foreground md:text-4xl">
            {productName}
          </h1>
          <RatingBadge average={product.rating_average} count={product.rating_count} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FavoriteButton type="product" id={product.id} className="border border-border/70" />
          <ReportButton type="product" id={product.id} />
          <Button asChild variant="outline">
            <Link to="/products">{t("common.backToProducts")}</Link>
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <Card className="overflow-hidden py-0">
          <div className="aspect-16/10 bg-muted">
            {primaryImage ? (
              <img
                src={primaryImage}
                alt={productName}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="block h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-linear-to-br from-muted to-accent text-sm text-muted-foreground">
                {t("common.noImage")}
              </div>
            )}
          </div>

          {images.length > 1 ? (
            <CardContent className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-3">
              {images.slice(1).map((image, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-lg border bg-muted"
                >
                  <img
                    src={image}
                    alt={`${productName} ${index + 2}`}
                    loading="lazy"
                    decoding="async"
                    className="block aspect-4/3 h-full w-full object-cover"
                  />
                </div>
              ))}
            </CardContent>
          ) : null}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("details.overview")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">
                  {t("details.price")}
                </span>
                <span className="font-semibold text-foreground">
                  {formatMoney(product.price)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">
                  {t("details.category")}
                </span>
                <span className="text-foreground">{categoryName}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">
                  {t("details.seller")}
                </span>
                <span className="text-foreground">{storeName}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">
                  {t("details.contact")}
                </span>
                <span className="text-foreground">{sellerName}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("chat.contactSellerTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ContactUserButton
                userId={contactUserId}
                isOwner={Boolean(isOwner)}
                label={t("chat.contactSeller")}
              />
            </CardContent>
          </Card>

          <ProductPurchaseCard product={product} />

          <Card>
            <CardHeader>
              <CardTitle>{t("details.description")}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-muted-foreground">
                {productDescription}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <ReviewsSection type="product" id={product.id} />
    </div>
  );
}
