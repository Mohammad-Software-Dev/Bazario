import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { AdminAvatar } from '@/features/admin/components/admin-avatar'
import { adminSelectClassName, StatusPill } from '@/features/admin/components/admin-filters'
import { AdminPageHeader } from '@/features/admin/components/admin-page-header'
import { AdminQueryState } from '@/features/admin/components/admin-query-state'
import {
  useAdminCategoriesQuery,
  useDeleteCategoryMutation,
  useSaveCategoryMutation,
} from '@/features/admin/hooks/use-admin-operations'
import type { AdminCategory, CategoryFormValues } from '@/features/admin/types/admin.types'
import { getApiErrorMessage, getApiFieldErrors } from '@/lib/api/api-error'

const categoryTypes = ['product', 'service', 'ad', 'listing'] as const

function toFormValues(category: AdminCategory | null): CategoryFormValues {
  return {
    nameEn: category?.name_translations?.en ?? '',
    nameAr: category?.name_translations?.ar ?? '',
    type: category?.type ?? 'product',
    parentId: category?.parent_id ?? null,
    description: category?.description ?? '',
    image: null,
  }
}

interface CategoryDialogProps {
  // undefined: closed, null: create, a category: edit.
  category: AdminCategory | null | undefined
  categories: AdminCategory[]
  onClose: () => void
}

function CategoryDialog({ category, categories, onClose }: CategoryDialogProps) {
  const { t } = useTranslation()
  const saveMutation = useSaveCategoryMutation()
  const [values, setValues] = useState<CategoryFormValues>(() => toFormValues(category ?? null))
  const fieldErrors = getApiFieldErrors(saveMutation.error)
  // A category cannot become its own parent.
  const parentOptions = categories.filter((option) => option.id !== category?.id)

  function update<K extends keyof CategoryFormValues>(key: K, value: CategoryFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      await saveMutation.mutateAsync({ categoryId: category?.id ?? null, values })
      onClose()
    } catch {
      // Errors are rendered next to the fields below.
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saveMutation.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? t('admin.categories.editTitle') : t('admin.categories.createTitle')}</DialogTitle>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="category-name-en">{t('admin.categories.nameEn')}</Label>
              <Input id="category-name-en" required value={values.nameEn} onChange={(e) => update('nameEn', e.target.value)} />
              {fieldErrors?.['name.en'] ? <p className="text-sm text-destructive">{fieldErrors['name.en'][0]}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="category-name-ar">{t('admin.categories.nameAr')}</Label>
              <Input
                id="category-name-ar"
                dir="rtl"
                required
                value={values.nameAr}
                onChange={(e) => update('nameAr', e.target.value)}
              />
              {fieldErrors?.['name.ar'] ? <p className="text-sm text-destructive">{fieldErrors['name.ar'][0]}</p> : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="category-type">{t('admin.categories.type')}</Label>
              <select
                id="category-type"
                value={values.type}
                onChange={(e) => update('type', e.target.value)}
                className={`${adminSelectClassName} w-full`}
              >
                {categoryTypes.map((type) => (
                  <option key={type} value={type}>
                    {t(`admin.categories.types.${type}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="category-parent">{t('admin.categories.parent')}</Label>
              <select
                id="category-parent"
                value={values.parentId ?? ''}
                onChange={(e) => update('parentId', e.target.value ? Number(e.target.value) : null)}
                className={`${adminSelectClassName} w-full`}
              >
                <option value="">{t('admin.categories.noParent')}</option>
                {parentOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="category-description">{t('admin.categories.descriptionLabel')}</Label>
            <Textarea
              id="category-description"
              value={values.description}
              onChange={(e) => update('description', e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category-image">{t('admin.categories.image')}</Label>
            <Input
              id="category-image"
              type="file"
              accept="image/*"
              onChange={(e) => update('image', e.target.files?.[0] ?? null)}
            />
            {fieldErrors?.image ? <p className="text-sm text-destructive">{fieldErrors.image[0]}</p> : null}
          </div>

          {saveMutation.isError && !fieldErrors ? (
            <p className="text-sm text-destructive">
              {getApiErrorMessage(saveMutation.error, t('admin.categories.saveError'))}
            </p>
          ) : null}

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose} disabled={saveMutation.isPending}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? t('common.saving') : t('common.save')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AdminCategoriesPage() {
  const { t } = useTranslation()
  const categoriesQuery = useAdminCategoriesQuery()
  const deleteMutation = useDeleteCategoryMutation()
  const [editing, setEditing] = useState<AdminCategory | null | undefined>(undefined)
  const [categoryToDelete, setCategoryToDelete] = useState<AdminCategory | null>(null)
  const categories = categoriesQuery.data ?? []
  const namesById = new Map(categories.map((category) => [category.id, category.name]))

  async function handleDelete() {
    if (!categoryToDelete) return

    try {
      await deleteMutation.mutateAsync(categoryToDelete.id)
      setCategoryToDelete(null)
    } catch {
      // The error is rendered inside the dialog.
    }
  }

  return (
    <div>
      <AdminPageHeader
        title={t('admin.categories.title')}
        description={t('admin.categories.description')}
        actions={<Button onClick={() => setEditing(null)}>{t('admin.categories.create')}</Button>}
      />

      <AdminQueryState
        isLoading={categoriesQuery.isLoading}
        error={categoriesQuery.error}
        isEmpty={categories.length === 0}
        emptyText={t('admin.categories.empty')}
      />

      {categories.length ? (
        <div className="space-y-3">
          {categories.map((category) => (
            <Card key={category.id} className="rounded-2xl border-border/70 shadow-sm">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <AdminAvatar name={category.name ?? '?'} logoUrl={category.image_url} className="size-10 rounded-xl" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold text-foreground">{category.name}</p>
                    {category.type ? <StatusPill tone="neutral">{t(`admin.categories.types.${category.type}`)}</StatusPill> : null}
                  </div>
                  <p className="truncate text-sm text-muted-foreground">
                    {[category.name_translations?.en, category.name_translations?.ar].filter(Boolean).join(' · ')}
                    {category.parent_id
                      ? ` · ${t('admin.categories.parentOf', { name: namesById.get(category.parent_id) ?? '–' })}`
                      : ''}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => setEditing(category)}>
                    {t('common.edit')}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    onClick={() => {
                      deleteMutation.reset()
                      setCategoryToDelete(category)
                    }}
                  >
                    {t('common.delete')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {editing !== undefined ? (
        <CategoryDialog
          key={editing?.id ?? 'new'}
          category={editing}
          categories={categories}
          onClose={() => setEditing(undefined)}
        />
      ) : null}

      <ConfirmDialog
        open={categoryToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setCategoryToDelete(null)
        }}
        title={t('admin.categories.deleteTitle')}
        description={
          deleteMutation.isError
            ? getApiErrorMessage(deleteMutation.error, t('admin.categories.deleteError'))
            : t('admin.categories.deleteDescription', { name: categoryToDelete?.name ?? '' })
        }
        confirmLabel={t('common.delete')}
        onConfirm={handleDelete}
        isPending={deleteMutation.isPending}
        variant="destructive"
      />
    </div>
  )
}
