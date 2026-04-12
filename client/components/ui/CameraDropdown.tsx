import { useRef, useState, useEffect } from "react";
import { Camera } from "lucide-react";

// Добавлен проп onFileSelected для передачи выбранного файла наверх
export function CameraDropdown({ onFileSelected, onAiScan }: { onFileSelected?: (file: File) => void; onAiScan?: (file: File) => void }) {
  const [isCameraMenuOpen, setIsCameraMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isCameraMenuOpen) return;
    const onDocumentClick = (event: MouseEvent) => {
      const menu = document.querySelector('.camera-dropdown-menu');
      if (menu && !menu.contains(event.target as Node)) {
        setIsCameraMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onDocumentClick);
    return () => window.removeEventListener('mousedown', onDocumentClick);
  }, [isCameraMenuOpen]);

  const handleCameraAction = (action: 'take-photo' | 'photo-library' | 'browse-files') => {
    setIsCameraMenuOpen(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (onAiScan) {
        onAiScan(file);
      } else if (onFileSelected) {
        onFileSelected(file);
      }
    }
  };

  return (
    <div className="relative camera-dropdown-menu">
      <button
        type="button"
        className="hover:text-slate-900 transition flex items-center"
        title="Camera actions"
        onClick={() => setIsCameraMenuOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={isCameraMenuOpen}
      >
        <Camera size={28} />
      </button>
      {isCameraMenuOpen && (
        <div className="absolute left-0 mt-3 w-44 rounded-xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(0,0,0,0.12)] py-2 z-50">
          <button
            type="button"
            className="w-full text-left px-4 py-2 text-[15px] text-slate-700 hover:bg-slate-50"
            onClick={() => handleCameraAction('take-photo')}
          >
            Take Photo
          </button>
          <button
            type="button"
            className="w-full text-left px-4 py-2 text-[15px] text-slate-700 hover:bg-slate-50"
            onClick={() => handleCameraAction('photo-library')}
          >
            Photo Library
          </button>
          <button
            type="button"
            className="w-full text-left px-4 py-2 text-[15px] text-slate-700 hover:bg-slate-50"
            onClick={() => handleCameraAction('browse-files')}
          >
            Browse Files
          </button>
        </div>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}

