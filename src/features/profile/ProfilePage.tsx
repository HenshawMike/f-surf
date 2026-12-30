import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowLeft, CheckCircle2, LogOut, Save } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../app/AuthContext';
import { BrandMark } from '../../components/ui/BrandMark';
import { DEPARTMENT_OPTIONS, STUDENT_LEVEL_OPTIONS } from '../../lib/constants';
import { profileUpdateSchema, type ProfileUpdateInput } from '../../lib/schemas';
import { signOutCurrentUser } from '../../services/auth.service';
import { updateUserProfile } from '../../services/profile.service';

export function ProfilePage() {
  const { user, profile, role, refreshUserState } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      fullName: profile?.fullName ?? '',
      departmentId: profile?.departmentId ?? '',
      level: profile?.level ?? '',
      phoneNumber: profile?.phoneNumber ?? '',
    },
  });

  const onSubmit = async (values: ProfileUpdateInput) => {
    if (!user || !profile) return;
    setServerError(null);
    setSavedMessage(null);
    try {
      await updateUserProfile(user.uid, profile.accountType, values);
      await refreshUserState();
      setSavedMessage('Profile updated.');
    } catch {
      setServerError('Could not update your profile. Please try again.');
    }
  };

  return (
    <div className="page-shell">
      <header className="top-bar">
        <div className="top-bar-inner">
          <BrandMark to="/feed" />
          <Link to="/feed" className="btn btn-secondary" style={{ minHeight: 38, padding: '0 12px', fontSize: '0.85rem' }}>
            <ArrowLeft size={15} strokeWidth={2.5} aria-hidden="true" />
            Feed
          </Link>
        </div>
      </header>

      <main className="feed-main">
        <section className="brutal-card auth-card" aria-labelledby="profile-heading">
          <div className="row-between">
            <h1 id="profile-heading" style={{ fontSize: '1.6rem' }}>
              Your profile
            </h1>
            <span className="chip chip-sage">{role.replace('_', ' ')}</span>
          </div>

          <p className="muted">
            Signed in as <strong>{user?.email}</strong>
          </p>

          {serverError ? (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
              <span>{serverError}</span>
            </div>
          ) : null}

          {savedMessage ? (
            <div className="alert alert-success" role="status">
              <CheckCircle2 size={18} strokeWidth={2.5} aria-hidden="true" />
              <span>{savedMessage}</span>
            </div>
          ) : null}

          <form className="form-stack" onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="field">
              <label className="field-label" htmlFor="profile-full-name">
                Full name
              </label>
              <input
                id="profile-full-name"
                type="text"
                className="input"
                aria-invalid={Boolean(errors.fullName)}
                {...register('fullName')}
              />
              {errors.fullName ? <span className="field-error">{errors.fullName.message}</span> : null}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="profile-department">
                Department
              </label>
              <select
                id="profile-department"
                className="select"
                aria-invalid={Boolean(errors.departmentId)}
                {...register('departmentId')}
              >
                <option value="">Select department</option>
                {DEPARTMENT_OPTIONS.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.label}
                  </option>
                ))}
              </select>
            </div>

            {profile?.accountType === 'student' ? (
              <div className="field">
                <label className="field-label" htmlFor="profile-level">
                  Level
                </label>
                <select id="profile-level" className="select" {...register('level')}>
                  <option value="">Select level</option>
                  {STUDENT_LEVEL_OPTIONS.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="field">
              <label className="field-label" htmlFor="profile-phone">
                Phone number <span className="muted" style={{ fontWeight: 400 }}>(optional, private)</span>
              </label>
              <input id="profile-phone" type="tel" className="input" {...register('phoneNumber')} />
              {errors.phoneNumber ? <span className="field-error">{errors.phoneNumber.message}</span> : null}
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={isSubmitting}>
              <Save size={18} strokeWidth={2.5} aria-hidden="true" />
              {isSubmitting ? 'Saving...' : 'Save changes'}
            </button>
          </form>

          <hr style={{ border: 0, borderTop: '2px solid rgba(20,20,20,0.15)', margin: '4px 0' }} />

          {(role === 'canteen_staff' || role === 'admin') ? (
            <div className="form-stack">
              <Link to="/staff" className="btn btn-dark btn-full">
                Open staff workspace
              </Link>
              {role === 'admin' ? (
                <Link to="/admin" className="btn btn-secondary btn-full">
                  Open admin console
                </Link>
              ) : null}
            </div>
          ) : null}

          <button type="button" className="btn btn-danger btn-full" onClick={() => void signOutCurrentUser()}>
            <LogOut size={18} strokeWidth={2.5} aria-hidden="true" />
            Sign out
          </button>
        </section>
      </main>
    </div>
  );
}
