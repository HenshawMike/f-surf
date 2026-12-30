import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
  ImagePlus,
  LogOut,
  Moon,
  ShieldCheck,
  Store,
  Sun,
  UserCheck,
  Utensils,
} from 'lucide-react';
import { auth, cloudName, db, functions } from './lib/firebase';

type PortalRole = 'admin' | 'canteen_staff' | 'unauthorized';

interface CanteenDoc {
  id: string;
  name: string;
  locationText: string;
  status: string;
}

interface CategoryDoc {
  id: string;
  name: string;
}

interface MenuItemDoc {
  id: string;
  name: string;
  canteenId: string;
  priceKobo: number;
  status: 'draft' | 'published' | 'archived';
  availability: 'available' | 'sold_out' | 'temporarily_unavailable';
}

interface ReportDoc {
  id: string;
  itemId: string;
  canteenId: string;
  reason: string;
  note?: string;
  status: string;
}

export function App() {
  const [dark, setDark] = useState(() => localStorage.getItem('f-surf-portal-theme') === 'dark');
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<PortalRole | null>(null);
  const [canteenIds, setCanteenIds] = useState<string[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState<'menu' | 'canteens' | 'staff' | 'reports'>('menu');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [canteens, setCanteens] = useState<CanteenDoc[]>([]);
  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemDoc[]>([]);
  const [reports, setReports] = useState<ReportDoc[]>([]);
  const [selectedCanteen, setSelectedCanteen] = useState('');
  const [reportFilter, setReportFilter] = useState<'escalated' | 'open' | 'under_review' | 'resolved' | 'dismissed'>('escalated');

  // Menu form
  const [mealName, setMealName] = useState('');
  const [mealPrice, setMealPrice] = useState('');
  const [mealCategory, setMealCategory] = useState('');
  const [mealStatus, setMealStatus] = useState<'draft' | 'published' | 'archived'>('published');
  const [mealAvailability, setMealAvailability] = useState<'available' | 'sold_out' | 'temporarily_unavailable'>('available');
  const [mealDesc, setMealDesc] = useState('');
  const [imgPublicId, setImgPublicId] = useState<string | undefined>();
  const [imgUrl, setImgUrl] = useState<string | undefined>();
  const [uploading, setUploading] = useState(false);

  // Admin canteen form
  const [newCanteenName, setNewCanteenName] = useState('');
  const [newCanteenLoc, setNewCanteenLoc] = useState('');
  const [newCanteenDesc, setNewCanteenDesc] = useState('');

  // Admin staff form
  const [staffUid, setStaffUid] = useState('');
  const [staffCanteen, setStaffCanteen] = useState('');
  const [staffActive, setStaffActive] = useState(true);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    localStorage.setItem('f-surf-portal-theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    return onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (!fbUser) {
        setRole(null);
        setCanteenIds([]);
        setLoadingAuth(false);
        return;
      }
      const token = await fbUser.getIdTokenResult(true);
      const claimedRole = token.claims.role;
      const claimedCanteens = Array.isArray(token.claims.canteenIds)
        ? token.claims.canteenIds.filter((x): x is string => typeof x === 'string')
        : [];
      if (token.claims.disabled === true) {
        setRole('unauthorized');
      } else if (claimedRole === 'admin' || claimedRole === 'canteen_staff') {
        setRole(claimedRole);
        setCanteenIds(claimedCanteens);
      } else {
        setRole('unauthorized');
      }
      setLoadingAuth(false);
    });
  }, []);

  const loadBaseData = useCallback(async () => {
    const [cSnap, catSnap] = await Promise.all([
      getDocs(query(collection(db, 'canteens'), where('status', '==', 'active'), orderBy('sortOrder', 'asc'))),
      getDocs(query(collection(db, 'categories'), where('active', '==', true), orderBy('sortOrder', 'asc'))),
    ]);
    const cList = cSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CanteenDoc, 'id'>) }));
    const catList = catSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryDoc, 'id'>) }));
    setCanteens(cList);
    setCategories(catList);
    if (!selectedCanteen && cList[0]) {
      setSelectedCanteen(cList[0].id);
    }
    if (!mealCategory && catList[0]) {
      setMealCategory(catList[0].id);
    }
  }, [mealCategory, selectedCanteen]);

  const loadMenuItems = useCallback(async (canteenId: string) => {
    if (!canteenId) return;
    const snap = await getDocs(
      query(collection(db, 'menuItems'), where('canteenId', '==', canteenId), orderBy('updatedAt', 'desc'), limit(50)),
    );
    setMenuItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MenuItemDoc, 'id'>) })));
  }, []);

  const loadReports = useCallback(async () => {
    if (role !== 'admin') return;
    const snap = await getDocs(
      query(collection(db, 'listingReports'), where('status', '==', reportFilter), orderBy('createdAt', 'desc'), limit(30)),
    );
    setReports(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReportDoc, 'id'>) })));
  }, [reportFilter, role]);

  useEffect(() => {
    if (role === 'admin' || role === 'canteen_staff') {
      void loadBaseData();
    }
  }, [loadBaseData, role]);

  useEffect(() => {
    if ((role === 'admin' || role === 'canteen_staff') && selectedCanteen) {
      void loadMenuItems(selectedCanteen);
    }
  }, [loadMenuItems, role, selectedCanteen]);

  useEffect(() => {
    if (role === 'admin' && tab === 'reports') {
      void loadReports();
    }
  }, [loadReports, role, tab]);

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setAuthError('Invalid email or password, or Email/Password auth is not enabled yet.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedCanteen) return;
    if (!['image/webp', 'image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setErrorMsg('Only WebP, JPEG, or PNG images under 5 MB are allowed.');
      return;
    }
    setErrorMsg(null);
    setUploading(true);
    try {
      const getSig = httpsCallable<
        { canteenId: string; itemId: string },
        { apiKey: string; timestamp: number; folder: string; allowedFormats: string; signature: string }
      >(functions, 'getCloudinaryUploadSignature');
      const sig = (await getSig({ canteenId: selectedCanteen, itemId: `draft-${Date.now()}` })).data;
      const fd = new FormData();
      fd.append('file', file);
      fd.append('api_key', sig.apiKey);
      fd.append('timestamp', String(sig.timestamp));
      fd.append('folder', sig.folder);
      fd.append('allowed_formats', sig.allowedFormats);
      fd.append('signature', sig.signature);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error('Upload failed');
      const data = (await res.json()) as { public_id: string; secure_url: string };
      setImgPublicId(data.public_id);
      setImgUrl(data.secure_url);
      setNotice('Image uploaded via Cloudinary.');
    } catch {
      setErrorMsg('Could not upload image. Ensure Cloud Functions and Cloudinary secrets are deployed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMenuItem = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorMsg(null);
    try {
      const save = httpsCallable(functions, 'staffCreateOrUpdateMenuItem');
      await save({
        canteenId: selectedCanteen,
        name: mealName.trim(),
        description: mealDesc.trim() || undefined,
        categoryId: mealCategory,
        priceKobo: Math.round(Number(mealPrice) * 100),
        status: mealStatus,
        availability: mealAvailability,
        imagePublicId: imgPublicId,
        imageUrl: imgUrl,
        thumbnailUrl: imgUrl,
      });
      setMealName('');
      setMealPrice('');
      setMealDesc('');
      setImgPublicId(undefined);
      setImgUrl(undefined);
      setNotice('Menu item saved.');
      await loadMenuItems(selectedCanteen);
    } catch {
      setErrorMsg('Could not save menu item. Make sure Cloud Functions are deployed.');
    }
  };

  const handleQuickAvailability = async (itemId: string, availability: MenuItemDoc['availability']) => {
    setNotice(null);
    setErrorMsg(null);
    try {
      await httpsCallable(functions, 'staffUpdateAvailability')({ itemId, availability });
      setNotice(`Updated availability to ${availability.replace('_', ' ')}.`);
      await loadMenuItems(selectedCanteen);
    } catch {
      setErrorMsg('Could not update availability.');
    }
  };

  const handleSaveCanteen = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorMsg(null);
    try {
      await httpsCallable(functions, 'adminUpsertCanteen')({
        name: newCanteenName.trim(),
        locationText: newCanteenLoc.trim(),
        description: newCanteenDesc.trim() || undefined,
        status: 'active',
        sortOrder: canteens.length + 1,
      });
      setNewCanteenName('');
      setNewCanteenLoc('');
      setNewCanteenDesc('');
      setNotice('Canteen saved.');
      await loadBaseData();
    } catch {
      setErrorMsg('Could not save canteen.');
    }
  };

  const handleAssignStaff = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorMsg(null);
    try {
      await httpsCallable(functions, 'adminAssignCanteenStaff')({
        targetUid: staffUid.trim(),
        canteenId: staffCanteen,
        active: staffActive,
      });
      setStaffUid('');
      setNotice(`Staff access ${staffActive ? 'granted' : 'revoked'}.`);
    } catch {
      setErrorMsg('Could not update staff assignment.');
    }
  };

  const handleResolveReport = async (reportId: string, status: string) => {
    setNotice(null);
    setErrorMsg(null);
    try {
      await httpsCallable(functions, 'adminResolveReport')({ reportId, status });
      setNotice(`Report marked ${status.replace('_', ' ')}.`);
      await loadReports();
    } catch {
      setErrorMsg('Could not update report.');
    }
  };

  if (loadingAuth) {
    return (
      <div className="auth-wrap">
        <div className="card auth-card">Checking portal access...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="auth-wrap">
        <section className="card auth-card">
          <div className="row">
            <span className="brand">
              <span className="brand-badge"><ShieldCheck size={16} strokeWidth={2.5} /></span>
              f-surf Portal
            </span>
            <button type="button" className="btn btn-secondary" onClick={() => setDark((d) => !d)} aria-label="Toggle theme">
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
          <p className="muted">Private email &amp; password sign-in for authorized f-surf admins and canteen staff only.</p>
          {authError ? <div className="alert alert-error">{authError}</div> : null}
          <form className="stack" onSubmit={handleSignIn}>
            <div className="field">
              <label className="label" htmlFor="p-email">Admin / Staff Email</label>
              <input id="p-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label className="label" htmlFor="p-pass">Password</label>
              <input id="p-pass" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" disabled={signingIn}>
              {signingIn ? 'Signing in...' : 'Sign in to portal'}
            </button>
          </form>
        </section>
      </div>
    );
  }

  if (role === 'unauthorized') {
    return (
      <div className="auth-wrap">
        <section className="card auth-card">
          <div className="alert alert-error">
            This account does not have admin or canteen staff access.
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => void signOut(auth)}>
            <LogOut size={16} /> Sign out
          </button>
        </section>
      </div>
    );
  }

  const allowedCanteens = role === 'admin' ? canteens : canteens.filter((c) => canteenIds.includes(c.id));

  return (
    <div>
      <header className="topbar">
        <div className="topbar-inner">
          <span className="brand">
            <span className="brand-badge"><ShieldCheck size={16} strokeWidth={2.5} /></span>
            f-surf Admin Portal
          </span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="chip chip-lime">{role === 'admin' ? 'Admin' : 'Staff'}</span>
            <button type="button" className="btn btn-secondary" onClick={() => setDark((d) => !d)} aria-label="Toggle theme">
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button type="button" className="btn btn-danger" onClick={() => void signOut(auth)}>
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        {notice ? <div className="alert alert-success">{notice}</div> : null}
        {errorMsg ? <div className="alert alert-error">{errorMsg}</div> : null}

        <div className="tabs">
          <button type="button" className={`btn ${tab === 'menu' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('menu')}>
            <Utensils size={15} /> Menu items
          </button>
          {role === 'admin' ? (
            <>
              <button type="button" className={`btn ${tab === 'canteens' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('canteens')}>
                <Store size={15} /> Canteens
              </button>
              <button type="button" className={`btn ${tab === 'staff' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('staff')}>
                <UserCheck size={15} /> Staff access
              </button>
              <button type="button" className={`btn ${tab === 'reports' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('reports')}>
                Reports
              </button>
            </>
          ) : null}
        </div>

        {tab === 'menu' ? (
          <div className="grid-2">
            <section className="card">
              <h2>Add menu item</h2>
              <form className="stack" onSubmit={handleSaveMenuItem}>
                <div className="field">
                  <label className="label" htmlFor="m-canteen">Canteen</label>
                  <select id="m-canteen" className="select" value={selectedCanteen} onChange={(e) => setSelectedCanteen(e.target.value)} required>
                    {allowedCanteens.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label className="label" htmlFor="m-name">Meal name</label>
                  <input id="m-name" className="input" value={mealName} onChange={(e) => setMealName(e.target.value)} required />
                </div>
                <div className="field">
                  <label className="label" htmlFor="m-price">Price (₦)</label>
                  <input id="m-price" type="number" min="0" className="input" value={mealPrice} onChange={(e) => setMealPrice(e.target.value)} required />
                </div>
                <div className="field">
                  <label className="label" htmlFor="m-cat">Category</label>
                  <select id="m-cat" className="select" value={mealCategory} onChange={(e) => setMealCategory(e.target.value)} required>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label className="label" htmlFor="m-status">Status</label>
                  <select id="m-status" className="select" value={mealStatus} onChange={(e) => setMealStatus(e.target.value as MenuItemDoc['status'])}>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label" htmlFor="m-avail">Availability</label>
                  <select id="m-avail" className="select" value={mealAvailability} onChange={(e) => setMealAvailability(e.target.value as MenuItemDoc['availability'])}>
                    <option value="available">Available</option>
                    <option value="sold_out">Sold out</option>
                    <option value="temporarily_unavailable">Temporarily unavailable</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label" htmlFor="m-desc">Description</label>
                  <textarea id="m-desc" className="input" rows={2} value={mealDesc} onChange={(e) => setMealDesc(e.target.value)} />
                </div>
                <label className="btn btn-secondary">
                  <ImagePlus size={16} />
                  {uploading ? 'Uploading...' : imgUrl ? 'Image attached' : 'Upload food photo (Cloudinary)'}
                  <input type="file" accept="image/webp,image/jpeg,image/png" className="sr-only" onChange={(e) => void handleImageUpload(e)} disabled={uploading} />
                </label>
                <button type="submit" className="btn btn-primary" disabled={uploading}>Save menu item</button>
              </form>
            </section>

            <section className="card">
              <h2>Current menu ({menuItems.length})</h2>
              <div className="stack">
                {menuItems.length === 0 ? <p className="muted">No items yet for this canteen.</p> : menuItems.map((item) => (
                  <div key={item.id} className="item-box">
                    <div className="row">
                      <strong>{item.name}</strong>
                      <span className="chip chip-dark">₦{Math.round(item.priceKobo / 100).toLocaleString()}</span>
                    </div>
                    <div className="row">
                      <span className="chip chip-lime">{item.availability.replace('_', ' ')}</span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-secondary" onClick={() => void handleQuickAvailability(item.id, 'available')}>Available</button>
                        <button type="button" className="btn btn-danger" onClick={() => void handleQuickAvailability(item.id, 'sold_out')}>Sold out</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : null}

        {tab === 'canteens' && role === 'admin' ? (
          <section className="card">
            <h2>Add campus canteen</h2>
            <form className="stack" onSubmit={handleSaveCanteen}>
              <div className="field">
                <label className="label" htmlFor="c-name">Canteen name</label>
                <input id="c-name" className="input" value={newCanteenName} onChange={(e) => setNewCanteenName(e.target.value)} required />
              </div>
              <div className="field">
                <label className="label" htmlFor="c-loc">Campus location cue</label>
                <input id="c-loc" className="input" value={newCanteenLoc} onChange={(e) => setNewCanteenLoc(e.target.value)} required />
              </div>
              <div className="field">
                <label className="label" htmlFor="c-desc">Description</label>
                <input id="c-desc" className="input" value={newCanteenDesc} onChange={(e) => setNewCanteenDesc(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary">Save canteen</button>
            </form>
          </section>
        ) : null}

        {tab === 'staff' && role === 'admin' ? (
          <section className="card">
            <h2>Assign or revoke canteen staff</h2>
            <form className="stack" onSubmit={handleAssignStaff}>
              <div className="field">
                <label className="label" htmlFor="s-uid">User UID</label>
                <input id="s-uid" className="input" value={staffUid} onChange={(e) => setStaffUid(e.target.value)} required />
              </div>
              <div className="field">
                <label className="label" htmlFor="s-can">Canteen</label>
                <select id="s-can" className="select" value={staffCanteen} onChange={(e) => setStaffCanteen(e.target.value)} required>
                  <option value="">Select canteen</option>
                  {canteens.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="s-act">Action</label>
                <select id="s-act" className="select" value={staffActive ? 'grant' : 'revoke'} onChange={(e) => setStaffActive(e.target.value === 'grant')}>
                  <option value="grant">Grant staff access</option>
                  <option value="revoke">Revoke staff access</option>
                </select>
              </div>
              <button type="submit" className="btn btn-dark">Update assignment</button>
            </form>
          </section>
        ) : null}

        {tab === 'reports' && role === 'admin' ? (
          <section className="card">
            <div className="row">
              <h2>Listing reports</h2>
              <select className="select" style={{ width: 'auto' }} value={reportFilter} onChange={(e) => setReportFilter(e.target.value as typeof reportFilter)}>
                <option value="escalated">Escalated</option>
                <option value="open">Open</option>
                <option value="under_review">Under review</option>
                <option value="resolved">Resolved</option>
                <option value="dismissed">Dismissed</option>
              </select>
            </div>
            <div className="stack">
              {reports.length === 0 ? <p className="muted">No reports in this queue.</p> : reports.map((r) => (
                <div key={r.id} className="item-box">
                  <div className="row">
                    <span className="chip chip-chilli">{r.reason.replace('_', ' ')}</span>
                    <span className="chip chip-dark">{r.status}</span>
                  </div>
                  <p className="muted">Item: {r.itemId} · Canteen: {r.canteenId}</p>
                  {r.note ? <p>{r.note}</p> : null}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => void handleResolveReport(r.id, 'under_review')}>Under review</button>
                    <button type="button" className="btn btn-primary" onClick={() => void handleResolveReport(r.id, 'resolved')}>Resolve</button>
                    <button type="button" className="btn btn-danger" onClick={() => void handleResolveReport(r.id, 'dismissed')}>Dismiss</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
