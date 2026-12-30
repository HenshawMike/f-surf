import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, LogOut } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { BrandMark } from '../../components/ui/BrandMark';
import { DEPARTMENT_OPTIONS, STUDENT_LEVEL_OPTIONS } from '../../lib/constants';
import { profileSetupSchema, type ProfileSetupInput } from '../../lib/schemas';
import { signOutCurrentUser } from '../../services/auth.service';
import { createUserProfile, updateUserProfile } from '../../services/profile.service';

export function ProfileSetupPage() {
  const { user, profile, refreshUserState } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProfileSetupInput>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: {
      fullName: profile?.fullName ?? user?.displayName ?? '',
      accountType: profile?.accountType === 'lecturer' ? 'lecturer' : 'student',
      departmentId: profile?.departmentId ?? '',
      level: profile?.level ?? '',
      phoneNumber: profile?.phoneNumber ?? '',
    },
  });

  const selectedAccountType = watch('accountType');

  const onSubmit = async (values: ProfileSetupInput) => {
    if (!user) return;
    setServerError(null);
    try {
      if (profile) {
        await updateUserProfile(user.uid, profile.accountType, values);
      } else {
        await createUserProfile(user.uid, values);
      }
      await refreshUserState();
    } catch {
      setServerError('Could not save your profile right now. Please check your connection and try again.');
    }
  };

  return (
    <div className="page-shell">
      <header className="top-bar">
        <div className="top-bar-inner">
          <BrandMark to="/setup-profile" />
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: 38, padding: '0 12px', fontSize: '0.85rem' }}
            onClick={() => void signOutCurrentUser()}
          >
            <LogOut size={15} strokeWidth={2.5} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </header>

      <main className="auth-main">
        <div className="auth-container">
          <section className="brutal-card auth-card" aria-labelledby="setup-heading">
            <div>
              <span className="chip chip-lime">Step 1 of 1</span>
              <h1 id="setup-heading" style={{ fontSize: '1.8rem', marginTop: 10 }}>
                Complete your profile
              </h1>
              <p className="muted" style={{ marginTop: 8 }}>
                Tell us a little about yourself so you can enter the AJU food feed right away.
              </p>
            </div>

            {serverError ? (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            ) : null}

            <form className="form-stack" onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="field">
                <label className="field-label" htmlFor="setup-full-name">
                  Full name
                </label>
                <input
                  id="setup-full-name"
                  type="text"
                  autoComplete="name"
                  className="input"
                  placeholder="Enter your full name"
                  aria-invalid={Boolean(errors.fullName)}
                  {...register('fullName')}
                />
                {errors.fullName ? (
                  <span className="field-error" role="alert">
                    <AlertCircle size={14} strokeWidth={2.5} aria-hidden="true" />
                    {errors.fullName.message}
                  </span>
                ) : null}
              </div>

              {!profile ? (
                <div className="field">
                  <label className="field-label" htmlFor="setup-account-type">
                    I am a
                  </label>
                  <select
                    id="setup-account-type"
                    className="select"
                    aria-invalid={Boolean(errors.accountType)}
                    {...register('accountType')}
                  >
                    <option value="student">Student</option>
                    <option value="lecturer">Lecturer</option>
                  </select>
                  <span className="field-hint">
                    Canteen staff and admin roles are assigned separately by invitation.
                  </span>
                </div>
              ) : null}

              <div className="field">
                <label className="field-label" htmlFor="setup-department">
                  Department
                </label>
                <select
                  id="setup-department"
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
                {errors.departmentId ? (
                  <span className="field-error" role="alert">
                    <AlertCircle size={14} strokeWidth={2.5} aria-hidden="true" />
                    {errors.departmentId.message}
                  </span>
                ) : null}
              </div>

              {selectedAccountType === 'student' ? (
                <div className="field">
                  <label className="field-label" htmlFor="setup-level">
                    Level
                  </label>
                  <select
                    id="setup-level"
                    className="select"
                    aria-invalid={Boolean(errors.level)}
                    {...register('level')}
                  >
                    <option value="">Select level</option>
                    {STUDENT_LEVEL_OPTIONS.map((lvl) => (
                      <option key={lvl.id} value={lvl.id}>
                        {lvl.label}
                      </option>
                    ))}
                  </select>
                  {errors.level ? (
                    <span className="field-error" role="alert">
                      <AlertCircle size={14} strokeWidth={2.5} aria-hidden="true" />
                      {errors.level.message}
                    </span>
                  ) : null}
                </div>
              ) : null}

              <div className="field">
                <label className="field-label" htmlFor="setup-phone">
                  Phone number <span className="muted" style={{ fontWeight: 400 }}>(optional)</span>
                </label>
                <input
                  id="setup-phone"
                  type="tel"
                  autoComplete="tel"
                  className="input"
                  placeholder="+234..."
                  aria-invalid={Boolean(errors.phoneNumber)}
                  {...register('phoneNumber')}
                />
                <span className="field-hint">
                  Private to your account. Never shown on food cards or to canteen staff.
                </span>
                {errors.phoneNumber ? (
                  <span className="field-error" role="alert">
                    <AlertCircle size={14} strokeWidth={2.5} aria-hidden="true" />
                    {errors.phoneNumber.message}
                  </span>
                ) : null}
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={isSubmitting}>
                {isSubmitting ? 'Saving profile...' : 'Continue to f-surf'}
                <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
