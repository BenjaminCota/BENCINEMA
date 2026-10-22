import React, { useState, useMemo } from 'react';
import { X, Lock, Mail, User as UserIcon, Shield, Check, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { User } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User, token: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  onNotify,
}) => {
  const [isRegisterMode, setIsRegisterMode] = useState(true);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [favoriteGenre, setFavoriteGenre] = useState('Cine Negro');
  const [termsAccepted, setTermsAccepted] = useState(false);

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState('');

  // Password rules validation
  const passwordRules = useMemo(() => {
    return {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      symbol: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
    };
  }, [password]);

  const passwordStrengthScore = useMemo(() => {
    return Object.values(passwordRules).filter(Boolean).length;
  }, [passwordRules]);

  if (!isOpen) return null;

  const validateRegistration = (): boolean => {
    const errors: Record<string, string> = {};

    if (!name.trim() || name.trim().length < 3) {
      errors.name = 'El nombre completo debe tener al menos 3 caracteres.';
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      errors.email = 'Ingresa un correo electrónico válido.';
    }

    if (!password) {
      errors.password = 'La contraseña es requerida.';
    } else if (passwordStrengthScore < 4) {
      errors.password = 'La contraseña debe cumplir con los requisitos mínimos de seguridad.';
    }

    if (password !== confirmPassword) {
      errors.confirmPassword = 'Las contraseñas no coinciden.';
    }

    if (!termsAccepted) {
      errors.termsAccepted = 'Debes aceptar las pautas de la comunidad de BENCINEMA.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError('');
    setFieldErrors({});

    if (isRegisterMode) {
      if (!validateRegistration()) return;

      setIsSubmitting(true);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,
            confirmPassword,
            favoriteGenre,
            termsAccepted,
          }),
        });

        const data = await res.json();
        setIsSubmitting(false);

        if (!data.success) {
          if (data.errors) {
            setFieldErrors(data.errors);
          } else {
            setGeneralError(data.error || data.message || 'Error al procesar el registro.');
          }
          return;
        }

        // Success
        localStorage.setItem('cine_token', data.token);
        onLoginSuccess(data.user, data.token);
        onNotify('success', '¡Cuenta Creada!', `Bienvenido a BENCINEMA, ${data.user.name}.`);
        onClose();
      } catch {
        setIsSubmitting(false);
        setGeneralError('Error en la comunicación con el servicio de autenticación.');
      }
    } else {
      // Login mode
      if (!email || !password) {
        setGeneralError('Por favor completa tu correo y contraseña.');
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });

        const data = await res.json();
        setIsSubmitting(false);

        if (!data.success) {
          setGeneralError(data.error || 'Credenciales incorrectas.');
          return;
        }

        // Success
        localStorage.setItem('cine_token', data.token);
        onLoginSuccess(data.user, data.token);
        onNotify('success', 'Sesión Iniciada', `¡Hola de nuevo, ${data.user.name}!`);
        onClose();
      } catch {
        setIsSubmitting(false);
        setGeneralError('Error en el servicio de autenticación.');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#181e24] border border-[#2b3540] rounded-xl shadow-2xl p-6 sm:p-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#8a9aa8] hover:text-[#ffffff] p-1"
          aria-label="Cerrar modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header with BENCINEMA branding */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-[#242c34] border border-[#3b4754] flex items-center justify-center overflow-hidden">
            <img
              src="/src/assets/images/bencinema_logo_1792204632814.jpg"
              alt="Logo BENCINEMA"
              className="w-full h-full object-cover"
            />
          </div>
          <h2 className="font-display text-2xl font-black text-[#ffffff]">
            {isRegisterMode ? 'Crear Cuenta en BENCINEMA' : 'Iniciar Sesión'}
          </h2>
          <p className="text-xs text-[#8a9aa8] mt-1">
            {isRegisterMode
              ? 'Únete para calificar películas, llevar tu diario y crear tu watchlist'
              : 'Accede a tu perfil de cinéfilo en BENCINEMA'}
          </p>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#242c34] mb-6">
          <button
            type="button"
            onClick={() => {
              setIsRegisterMode(true);
              setGeneralError('');
              setFieldErrors({});
            }}
            className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
              isRegisterMode
                ? 'text-[#00e054] border-b-2 border-[#00e054]'
                : 'text-[#788a99] hover:text-[#cad4df]'
            }`}
          >
            Registro
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegisterMode(false);
              setGeneralError('');
              setFieldErrors({});
            }}
            className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
              !isRegisterMode
                ? 'text-[#00e054] border-b-2 border-[#00e054]'
                : 'text-[#788a99] hover:text-[#cad4df]'
            }`}
          >
            Iniciar Sesión
          </button>
        </div>

        {/* Error Alert */}
        {generalError && (
          <div className="mb-4 p-3 bg-[#ef4444]/15 border border-[#ef4444]/40 rounded text-xs text-[#fca5a5] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{generalError}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Name */}
          {isRegisterMode && (
            <div>
              <label className="block text-[#8a9aa8] font-semibold mb-1">Nombre Completo:</label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[#788a99] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tu nombre o apodo cinéfilo"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full pl-9 pr-3 py-2.5 bg-[#14181c] border ${
                    fieldErrors.name ? 'border-[#ef4444]' : 'border-[#26303a]'
                  } rounded text-[#ffffff] focus:outline-none focus:border-[#00e054] transition-colors`}
                />
              </div>
              {fieldErrors.name && (
                <span className="text-[11px] text-[#ef4444] mt-1 block">{fieldErrors.name}</span>
              )}
            </div>
          )}

          {/* Email */}
          <div>
            <label className="block text-[#8a9aa8] font-semibold mb-1">Correo Electrónico:</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#788a99] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                placeholder="usuario@bencinema.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full pl-9 pr-3 py-2.5 bg-[#14181c] border ${
                  fieldErrors.email ? 'border-[#ef4444]' : 'border-[#26303a]'
                } rounded text-[#ffffff] focus:outline-none focus:border-[#00e054] transition-colors`}
              />
            </div>
            {fieldErrors.email && (
              <span className="text-[11px] text-[#ef4444] mt-1 block">{fieldErrors.email}</span>
            )}
          </div>

          {/* Password */}
          <div>
            <label className="block text-[#8a9aa8] font-semibold mb-1">Contraseña:</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#788a99] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full pl-9 pr-10 py-2.5 bg-[#14181c] border ${
                  fieldErrors.password ? 'border-[#ef4444]' : 'border-[#26303a]'
                } rounded text-[#ffffff] focus:outline-none focus:border-[#00e054] transition-colors`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#788a99] hover:text-[#ffffff]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="text-[11px] text-[#ef4444] mt-1 block">{fieldErrors.password}</span>
            )}

            {/* Password Strength Checklist */}
            {isRegisterMode && password.length > 0 && (
              <div className="mt-3 p-3 bg-[#14181c] rounded border border-[#26303a] space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#788a99]">Robustez:</span>
                  <span
                    className={`font-semibold ${
                      passwordStrengthScore <= 2
                        ? 'text-[#ef4444]'
                        : passwordStrengthScore <= 4
                        ? 'text-[#eab308]'
                        : 'text-[#00e054]'
                    }`}
                  >
                    {passwordStrengthScore <= 2
                      ? 'Débil'
                      : passwordStrengthScore <= 4
                      ? 'Moderada'
                      : 'Muy Segura'}
                  </span>
                </div>

                <div className="w-full h-1 bg-[#242c34] rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      passwordStrengthScore <= 2
                        ? 'w-1/4 bg-[#ef4444]'
                        : passwordStrengthScore <= 4
                        ? 'w-3/4 bg-[#eab308]'
                        : 'w-full bg-[#00e054]'
                    }`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[10px] pt-1">
                  <div className={`flex items-center gap-1 ${passwordRules.length ? 'text-[#00e054]' : 'text-[#556677]'}`}>
                    <Check className="w-3 h-3" />
                    <span>8+ caracteres</span>
                  </div>
                  <div className={`flex items-center gap-1 ${passwordRules.uppercase ? 'text-[#00e054]' : 'text-[#556677]'}`}>
                    <Check className="w-3 h-3" />
                    <span>Mayúscula</span>
                  </div>
                  <div className={`flex items-center gap-1 ${passwordRules.lowercase ? 'text-[#00e054]' : 'text-[#556677]'}`}>
                    <Check className="w-3 h-3" />
                    <span>Minúscula</span>
                  </div>
                  <div className={`flex items-center gap-1 ${passwordRules.number ? 'text-[#00e054]' : 'text-[#556677]'}`}>
                    <Check className="w-3 h-3" />
                    <span>Número</span>
                  </div>
                  <div className={`flex items-center gap-1 col-span-2 ${passwordRules.symbol ? 'text-[#00e054]' : 'text-[#556677]'}`}>
                    <Check className="w-3 h-3" />
                    <span>Símbolo especial (!@#$...)</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          {isRegisterMode && (
            <div>
              <label className="block text-[#8a9aa8] font-semibold mb-1">Confirmar Contraseña:</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#788a99] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Repite la contraseña"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full pl-9 pr-3 py-2.5 bg-[#14181c] border ${
                    fieldErrors.confirmPassword ? 'border-[#ef4444]' : 'border-[#26303a]'
                  } rounded text-[#ffffff] focus:outline-none focus:border-[#00e054] transition-colors`}
                />
              </div>
              {fieldErrors.confirmPassword && (
                <span className="text-[11px] text-[#ef4444] mt-1 block">{fieldErrors.confirmPassword}</span>
              )}
            </div>
          )}

          {/* Terms */}
          {isRegisterMode && (
            <div className="pt-1">
              <label className="flex items-start gap-2 cursor-pointer text-[#8a9aa8]">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 rounded border-[#26303a] text-[#00e054] focus:ring-[#00e054]"
                />
                <span className="text-[11px] leading-tight">
                  Acepto las normas comunitarias de BENCINEMA para compartir reseñas y listas de películas con respeto.
                </span>
              </label>
              {fieldErrors.termsAccepted && (
                <span className="text-[11px] text-[#ef4444] mt-1 block">{fieldErrors.termsAccepted}</span>
              )}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 text-xs font-bold uppercase tracking-wider text-[#14181c] bg-[#00e054] hover:bg-[#00c549] rounded-md transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50 mt-4"
          >
            <Shield className="w-4 h-4 text-[#14181c]" />
            <span>
              {isSubmitting
                ? 'Validando...'
                : isRegisterMode
                ? 'Registrarse en BENCINEMA'
                : 'Iniciar Sesión'}
            </span>
          </button>
        </form>

      </div>
    </div>
  );
};
