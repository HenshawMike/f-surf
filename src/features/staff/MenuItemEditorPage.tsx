import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, CheckCircle2, ImagePlus, Save } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../app/AuthContext';
import { TopBar } from '../../components/ui/TopBar';
import { fetchActiveCanteens, fetchActiveCategories } from '../../services/canteen.service';
import { getMenuItemById } from '../../services/menu.service';
import { saveMenuItem, uploadMenuImageToCloudinary } from '../../services/staff.service';
import type { MenuItem } from '../../types/domain';

export function MenuItemEditorPage() {
  const { itemId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { role, canteenIds } = useAuth();
  const isEditing = Boolean(itemId);

  const [canteenId, setCanteenId] = useState(searchParams.get('canteen') ?? canteenIds[0] ?? '');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priceNaira, setPriceNaira] = useState('');
  const [status, setStatus] = useState<MenuItem['status']>('draft');
  const [availability, setAvailability] = useState<MenuItem['availability']>('available');
  const [imagePublicId, setImagePublicId] = useState<string | undefined>();
  const [imageUrl, setImageUrl] = useState<string | undefined>();
  const [thumbnailUrl, setThumbnailUrl] = useState<string | undefined>();

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const canteensQuery = useQuery({ queryKey: ['canteens', 'active'], queryFn: fetchActiveCanteens });
  const categoriesQuery = useQuery({ queryKey: ['categories', 'active'], queryFn: fetchActiveCategories });
  const existingQuery = useQuery({
    queryKey: ['menuItems', 'detail', itemId],
    queryFn: () => getMenuItemById(itemId!),
    enabled: isEditing,
  });

  useEffect(() => {
    const item = existingQuery.data;
    if (!item) return;
    setCanteenId(item.canteenId);
    setName(item.name);
    setDescription(item.description ?? '');
    setCategoryId(item.categoryId);
    setPriceNaira(String(Math.round(item.priceKobo / 100)));
    setStatus(item.status);
    setAvailability(item.availability);
    setImagePublicId(item.imagePublicId);
    setImageUrl(item.imageUrl);
    setThumbnailUrl(item.thumbnailUrl);
  }, [existingQuery.data]);

  const allowedCanteens =
    role === 'admin'
      ? canteensQuery.data ?? []
      : (canteensQuery.data ?? []).filter((c) => canteenIds.includes(c.id));

  const handleImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!canteenId) {
      setErrorMsg('Select a canteen before uploading an image.');
      return;
    }
    setErrorMsg(null);
    setUploading(true);
    try {
      const targetItemId = itemId ?? `draft-${Date.now()}`;
      const uploaded = await uploadMenuImageToCloudinary(file, canteenId, targetItemId);
      setImagePublicId(uploaded.imagePublicId);
      setImageUrl(uploaded.imageUrl);
      setThumbnailUrl(uploaded.thumbnailUrl);
      setSuccessMsg('Image uploaded via Cloudinary.');
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsedNaira = Number(priceNaira);
    if (!canteenId || !name.trim() || !categoryId || !Number.isFinite(parsedNaira) || parsedNaira < 0) {
      setErrorMsg('Fill in canteen, name, category, and a valid price.');
      return;
    }

    setSaving(true);
    try {
      await saveMenuItem({
        itemId,
        canteenId,
        name: name.trim(),
        description: description.trim() || undefined,
        categoryId,
        priceKobo: Math.round(parsedNaira * 100),
        status,
        availability,
        imagePublicId,
        imageUrl,
        thumbnailUrl,
      });
      setSuccessMsg(isEditing ? 'Menu item updated.' : 'Menu item created.');
      navigate('/staff');
    } catch {
      setErrorMsg('Could not save menu item. Ensure you are assigned to this canteen.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-shell">
      <TopBar />

      <main className="feed-main">
        <div>
          <Link to="/staff" className="btn btn-secondary" style={{ minHeight: 38, padding: '0 12px', fontSize: '0.85rem' }}>
            <ArrowLeft size={15} strokeWidth={2.5} aria-hidden="true" />
            Staff workspace
          </Link>
        </div>

        <section className="brutal-card auth-card">
          <h1 style={{ fontSize: '1.55rem' }}>{isEditing ? 'Edit menu item' : 'Add menu item'}</h1>

          {errorMsg ? (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {successMsg ? (
            <div className="alert alert-success" role="status">
              <CheckCircle2 size={18} strokeWidth={2.5} aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          ) : null}

          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="field">
              <label className="field-label" htmlFor="item-canteen">
                Canteen
              </label>
              <select
                id="item-canteen"
                className="select"
                value={canteenId}
                disabled={isEditing && role !== 'admin'}
                onChange={(e) => setCanteenId(e.target.value)}
                required
              >
                <option value="">Select canteen</option>
                {allowedCanteens.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="item-name">
                Meal name
              </label>
              <input
                id="item-name"
                type="text"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="price-grid">
              <div className="field">
                <label className="field-label" htmlFor="item-price">
                  Price (₦)
                </label>
                <input
                  id="item-price"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  className="input"
                  value={priceNaira}
                  onChange={(e) => setPriceNaira(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="item-category">
                  Category
                </label>
                <select
                  id="item-category"
                  className="select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                >
                  <option value="">Select category</option>
                  {(categoriesQuery.data ?? []).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="price-grid">
              <div className="field">
                <label className="field-label" htmlFor="item-status">
                  Publication status
                </label>
                <select
                  id="item-status"
                  className="select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as MenuItem['status'])}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="item-availability">
                  Availability
                </label>
                <select
                  id="item-availability"
                  className="select"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as MenuItem['availability'])}
                >
                  <option value="available">Available</option>
                  <option value="sold_out">Sold out</option>
                  <option value="temporarily_unavailable">Temporarily unavailable</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="item-description">
                Description <span className="muted" style={{ fontWeight: 400 }}>(optional)</span>
              </label>
              <textarea
                id="item-description"
                className="input"
                rows={3}
                style={{ padding: 12, resize: 'vertical' }}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="item-image">
                Food photo (Cloudinary signed upload)
              </label>
              {thumbnailUrl || imageUrl ? (
                <img
                  src={thumbnailUrl ?? imageUrl}
                  alt={name || 'Meal preview'}
                  style={{
                    width: '100%',
                    maxHeight: 220,
                    objectFit: 'cover',
                    borderRadius: 8,
                    border: '2.5px solid var(--color-noir)',
                  }}
                />
              ) : null}
              <label className="btn btn-secondary" style={{ cursor: uploading ? 'wait' : 'pointer' }}>
                <ImagePlus size={16} strokeWidth={2.5} aria-hidden="true" />
                {uploading ? 'Uploading...' : 'Choose image (WebP/JPEG/PNG, max 5 MB)'}
                <input
                  id="item-image"
                  type="file"
                  accept="image/webp,image/jpeg,image/png"
                  onChange={(e) => void handleImageChange(e)}
                  disabled={uploading}
                  className="sr-only"
                />
              </label>
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={saving || uploading}>
              <Save size={18} strokeWidth={2.5} aria-hidden="true" />
              {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Create menu item'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
