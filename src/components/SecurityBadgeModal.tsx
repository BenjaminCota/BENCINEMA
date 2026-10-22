import React from 'react';
import { X, Film, Key, Globe, CheckCircle2 } from 'lucide-react';

interface SecurityBadgeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecurityBadgeModal: React.FC<SecurityBadgeModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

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

        {/* Modal Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-[#242c34] border border-[#3b4754] flex items-center justify-center text-[#00e054]">
            <Film className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-black text-[#ffffff]">
            API de Películas
          </h2>
          <p className="text-xs text-[#8a9aa8] mt-1">
            Información del servicio web y API externa utilizada para obtener las películas
          </p>
        </div>

        {/* Dedicated Movie API details only */}
        <div className="space-y-4 text-xs">
          {/* API Identity */}
          <div className="p-4 rounded-lg bg-[#14181c] border border-[#26303a] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[#8a9aa8] font-semibold">API Proveedora:</span>
              <span className="text-xs font-bold text-[#ffffff] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#00e054]" />
                <span>The Movie Database (TMDB) & Open Cinema API</span>
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#222b34]">
              <span className="text-[#8a9aa8] font-semibold">Endpoint de Consulta:</span>
              <code className="text-[#00e054] font-mono text-[11px] bg-[#1b2228] px-2 py-0.5 rounded">
                GET /api/movies
              </code>
            </div>
          </div>

          {/* Key and Environment Protection */}
          <div className="p-4 rounded-lg bg-[#14181c] border border-[#26303a] space-y-2">
            <div className="flex items-center gap-2 text-[#40bcf4] font-bold">
              <Key className="w-4 h-4" />
              <span>Clave de Acceso en .env</span>
            </div>
            <p className="text-[#8a9aa8] leading-relaxed">
              La clave de autenticación (<code className="text-[#ffffff]">MOVIE_API_KEY</code>) se encuentra resguardada en el archivo <code className="text-[#00e054]">.env</code> en el servidor y nunca se expone en el código cliente ni en repositorios.
            </p>
            <div className="p-2 bg-[#1b2228] rounded border border-[#2b3540] text-[11px] text-[#00e054] flex items-center gap-1.5 font-mono">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Estado: Clave configurada y activa</span>
            </div>
          </div>

          {/* Formato de datos */}
          <div className="p-4 rounded-lg bg-[#14181c] border border-[#26303a] flex items-center justify-between">
            <span className="text-[#8a9aa8]">Datos provistos por la API:</span>
            <span className="text-[#ffffff] font-semibold">Títulos, Póstes, Sinopsis, Años, Directores</span>
          </div>
        </div>

        <div className="mt-6 text-center">
          <button
            onClick={onClose}
            className="w-full py-2.5 text-xs font-bold text-[#14181c] bg-[#00e054] hover:bg-[#00c549] rounded-md transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
