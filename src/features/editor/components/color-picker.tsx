import { colors } from "@/features/editor/types";

interface ColorPickerProps {
  value: string;
  onChange: (value: string) => void;
  idPrefix?: string;
}

export const ColorPicker = ({ value, onChange, idPrefix = "color" }: ColorPickerProps) => {
  const swatchId = `${idPrefix}-picker-swatch`;
  const hexId = `${idPrefix}-picker-hex`;

  return (
    <div className="w-full space-y-4 p-2 bg-slate-900/60 rounded-xl border border-slate-800">
      {/* Primary Color Picker Input & Hex Input */}
      <div className="flex items-center gap-x-3">
        <div className="relative size-9 rounded-lg overflow-hidden border border-slate-700 shadow-inner">
          <input
            id={swatchId}
            name={swatchId}
            aria-label="Color picker swatch"
            type="color"
            value={value && value.startsWith("#") ? value : "#0f172a"}
            onChange={(e) => onChange(e.target.value)}
            className="absolute -inset-2 size-14 cursor-pointer p-0 bg-transparent border-0"
          />
        </div>
        <input
          id={hexId}
          name={hexId}
          aria-label="Color HEX code"
          type="text"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-200 font-mono focus:outline-none focus:border-blue-500 transition-colors"
          placeholder="#ffffff"
        />
      </div>

      {/* Preset Color Swatches */}
      <div className="grid grid-cols-7 gap-1.5 pt-1">
        {colors.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => onChange(color)}
            className="size-7 rounded-full border border-white/10 transition-transform hover:scale-110 active:scale-95 flex items-center justify-center shadow-sm"
            style={{ backgroundColor: color }}
            title={color}
          >
            {value?.toLowerCase() === color.toLowerCase() && (
              <span className="size-2 rounded-full bg-white shadow-md" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
